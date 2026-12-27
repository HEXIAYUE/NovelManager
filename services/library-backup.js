const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const JSZip = require('jszip');
const { HttpError } = require('../routes/helpers');

const MAX_BACKUP_BYTES = 200 * 1024 * 1024;
const exportPattern = /^novel-(\d+)-(\d+)\.(txt|epub)$/i;
const backupPattern = /^library-[\d-]+-[a-f0-9-]+\.zip$/i;
const encodeBlob = row => ({ ...row, cover_data: row.cover_data ? Buffer.from(row.cover_data).toString('base64') : null });

async function createBackup(db, exportDir) {
  const zip = new JSZip();
  const projects = db.prepare('SELECT * FROM projects ORDER BY id').all().map(encodeBlob);
  const chapters = db.prepare('SELECT * FROM chapters ORDER BY project_id, position, id').all();
  const logs = db.prepare('SELECT * FROM logs ORDER BY id').all();
  const reading = db.prepare('SELECT * FROM reading_progress').all();
  const inbox = db.prepare('SELECT * FROM web_inbox ORDER BY id').all().map(encodeBlob);
  const ids = new Set(projects.map(p => p.id));
  const exports = [];
  let expandedBytes = 0;
  let entries = [];
  try { entries = await fs.promises.readdir(exportDir, { withFileTypes: true }); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  for (const entry of entries) {
    const match = exportPattern.exec(entry.name);
    if (!entry.isFile() || !match || !ids.has(Number(match[1]))) continue;
    const content = await fs.promises.readFile(path.join(exportDir, entry.name));
    expandedBytes += content.length;
    if (expandedBytes > MAX_BACKUP_BYTES) throw new HttpError(413, '备份内容超过 200 MB');
    zip.file('exports/' + entry.name, content);
    exports.push(entry.name);
  }
  const library = JSON.stringify({ format: 'mozhan-library', version: 1, createdAt: new Date().toISOString(), projects, chapters, logs, reading, inbox, exports });
  if (expandedBytes + Buffer.byteLength(library) > MAX_BACKUP_BYTES) throw new HttpError(413, '备份内容超过 200 MB');
  zip.file('library.json', library);
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

function saveBackup(buffer, backupDir) {
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[^0-9]/g, '');
  const name = `library-${stamp}-${randomUUID()}.zip`;
  fs.writeFileSync(path.join(backupDir, name), buffer, { flag: 'wx' });
  return name;
}

function invalid() { throw new HttpError(400, '备份格式无效或版本不受支持'); }
function blob(value) {
  if (value == null) return null;
  if (typeof value !== 'string' || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) invalid();
  return Buffer.from(value, 'base64');
}
function str(value, max = 5000000) {
  if (typeof value !== 'string' || value.length > max) invalid();
  return value;
}
function id(value) {
  if (!Number.isSafeInteger(value) || value < 1) invalid();
  return value;
}
function date(value) { return value == null ? null : str(value, 100); }

async function importBackup(buffer, store, exportDir) {
  let zip;
  try { zip = await JSZip.loadAsync(buffer); } catch { invalid(); }
  const entries = Object.values(zip.files);
  const expandedSize = entries.reduce((n, e) => n + (e._data?.uncompressedSize || 0), 0);
  if (expandedSize > MAX_BACKUP_BYTES || entries.length > 50000 || !zip.file('library.json')) invalid();
  let data;
  try { data = JSON.parse(await zip.file('library.json').async('string')); } catch { invalid(); }
  if (data?.format !== 'mozhan-library' || data.version !== 1 ||
      !['projects', 'chapters', 'logs', 'reading', 'inbox', 'exports'].every(k => Array.isArray(data[k]))) invalid();
  const exportFiles = [];
  const seenExports = new Set();
  for (const name of data.exports) {
    if (typeof name !== 'string' || !exportPattern.test(name) || seenExports.has(name) || !zip.file('exports/' + name)) invalid();
    seenExports.add(name);
    exportFiles.push({ match: exportPattern.exec(name), bytes: await zip.file('exports/' + name).async('nodebuffer') });
  }
  const { db } = store;
  const projectMap = new Map(), chapterMap = new Map(), written = [];
  let exportCount = 0, inboxCount = 0;
  try {
    store.transaction(() => {
      const insertProject = db.prepare(`INSERT INTO projects
        (title, author, description, created_at, updated_at, content_updated_at, activity_at, cover_data, cover_mime, cover_version, cover_url)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
      for (const p of data.projects) {
        const old = id(p.id);
        if (projectMap.has(old)) invalid();
        const created = date(p.created_at), updated = date(p.updated_at);
        if (!created || !updated) invalid();
        const result = insertProject.run(str(p.title, 200), str(p.author, 100), str(p.description, 5000), created, updated,
          date(p.content_updated_at), date(p.activity_at), blob(p.cover_data), p.cover_mime == null ? null : str(p.cover_mime, 100),
          Number.isSafeInteger(p.cover_version) ? p.cover_version : 0, p.cover_url == null ? null : str(p.cover_url, 2048));
        projectMap.set(old, Number(result.lastInsertRowid));
      }
      const insertChapter = db.prepare('INSERT INTO chapters (project_id, title, content, position, source, updated_at) VALUES (?, ?, ?, ?, ?, ?)');
      for (const c of data.chapters) {
        const old = id(c.id), project = projectMap.get(id(c.project_id));
        if (!project || chapterMap.has(old) || !Number.isSafeInteger(c.position) || !date(c.updated_at)) invalid();
        const result = insertChapter.run(project, str(c.title, 200), str(c.content), c.position, str(c.source || '', 2048), c.updated_at);
        chapterMap.set(old, { id: Number(result.lastInsertRowid), project });
      }
      const insertLog = db.prepare('INSERT INTO logs (project_id, action, detail, created_at) VALUES (?, ?, ?, ?)');
      for (const l of data.logs) {
        const project = projectMap.get(id(l.project_id));
        if (!project || !date(l.created_at)) invalid();
        insertLog.run(project, str(l.action, 200), str(l.detail), l.created_at);
      }
      const insertReading = db.prepare('INSERT INTO reading_progress (project_id, chapter_id, position, updated_at) VALUES (?, ?, ?, ?)');
      for (const r of data.reading) {
        const project = projectMap.get(id(r.project_id)), chapter = chapterMap.get(id(r.chapter_id));
        if (!project || chapter?.project !== project || !Number.isFinite(r.position) || r.position < 0 || r.position > 1 || !date(r.updated_at)) invalid();
        insertReading.run(project, chapter.id, r.position, r.updated_at);
      }
      const insertInbox = db.prepare('INSERT INTO web_inbox (url, title, html, created_at, kind, cover_data, cover_mime) VALUES (?, ?, ?, ?, ?, ?, ?)');
      const inboxExists = db.prepare('SELECT 1 FROM web_inbox WHERE url = ? LIMIT 1');
      for (const item of data.inbox) {
        const url = str(item.url, 2048);
        if (inboxExists.get(url)) continue;
        if (!date(item.created_at)) invalid();
        insertInbox.run(url, str(item.title, 300), str(item.html, MAX_BACKUP_BYTES), item.created_at,
          str(item.kind, 20), blob(item.cover_data), item.cover_mime == null ? null : str(item.cover_mime, 100));
        inboxCount++;
      }
      if (exportFiles.length) fs.mkdirSync(exportDir, { recursive: true });
      let stamp = Date.now();
      for (const file of exportFiles) {
        const project = projectMap.get(Number(file.match[1]));
        if (!project) invalid();
        let filename;
        for (;;) {
          filename = path.join(exportDir, `novel-${project}-${stamp++}.${file.match[3].toLowerCase()}`);
          try { fs.writeFileSync(filename, file.bytes, { flag: 'wx' }); break; }
          catch (error) { if (error.code !== 'EEXIST') throw error; }
        }
        written.push(filename);
        exportCount++;
      }
    });
  } catch (error) {
    for (const file of written) { try { fs.unlinkSync(file); } catch {} }
    throw error;
  }
  return { projects: projectMap.size, chapters: chapterMap.size, exports: exportCount, inbox: inboxCount };
}

module.exports = { createBackup, saveBackup, importBackup, backupPattern, MAX_BACKUP_BYTES };
