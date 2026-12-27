const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

function openDatabase(filename = path.join(__dirname, '..', 'data', 'novels', 'library.sqlite')) {
  if (filename !== ':memory:') fs.mkdirSync(path.dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL, author TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS chapters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      title TEXT NOT NULL, content TEXT NOT NULL DEFAULT '',
      position INTEGER NOT NULL, source TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS chapter_order ON chapters(project_id, position, id);
    CREATE TABLE IF NOT EXISTS logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      action TEXT NOT NULL, detail TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS web_inbox (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url TEXT NOT NULL, title TEXT NOT NULL DEFAULT '',
      html TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      kind TEXT NOT NULL DEFAULT 'page', cover_data BLOB, cover_mime TEXT,
      author TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS reading_progress (
      project_id INTEGER PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
      chapter_id INTEGER NOT NULL,
      position REAL NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const projectColumns = new Set(db.prepare('PRAGMA table_info(projects)').all().map(c => c.name));
  if (!projectColumns.has('activity_at')) {
    db.exec('ALTER TABLE projects ADD COLUMN activity_at TEXT');
    db.exec(`UPDATE projects SET activity_at = MAX(updated_at, COALESCE((SELECT updated_at FROM reading_progress WHERE project_id = projects.id), updated_at))`);
  }
  if (!projectColumns.has('cover_data')) db.exec('ALTER TABLE projects ADD COLUMN cover_data BLOB');
  if (!projectColumns.has('cover_mime')) db.exec('ALTER TABLE projects ADD COLUMN cover_mime TEXT');
  if (!projectColumns.has('cover_version')) db.exec('ALTER TABLE projects ADD COLUMN cover_version INTEGER NOT NULL DEFAULT 0');
  if (!projectColumns.has('cover_url')) db.exec('ALTER TABLE projects ADD COLUMN cover_url TEXT');
  if (!projectColumns.has('content_updated_at')) {
    db.exec('ALTER TABLE projects ADD COLUMN content_updated_at TEXT');
    db.exec('UPDATE projects SET content_updated_at = COALESCE((SELECT MAX(updated_at) FROM chapters WHERE project_id = projects.id), created_at)');
  }
  const inboxColumns = new Set(db.prepare('PRAGMA table_info(web_inbox)').all().map(c => c.name));
  if (!inboxColumns.has('kind')) db.exec("ALTER TABLE web_inbox ADD COLUMN kind TEXT NOT NULL DEFAULT 'page'");
  if (!inboxColumns.has('cover_data')) db.exec('ALTER TABLE web_inbox ADD COLUMN cover_data BLOB');
  if (!inboxColumns.has('cover_mime')) db.exec('ALTER TABLE web_inbox ADD COLUMN cover_mime TEXT');
  if (!inboxColumns.has('author')) db.exec("ALTER TABLE web_inbox ADD COLUMN author TEXT NOT NULL DEFAULT ''");
  if (!inboxColumns.has('description')) db.exec("ALTER TABLE web_inbox ADD COLUMN description TEXT NOT NULL DEFAULT ''");
  return db;
}

function createStore(db) {
  const project = id => db.prepare(`SELECT id, title, author, description, created_at, updated_at, content_updated_at,
    (cover_mime IS NOT NULL OR cover_url IS NOT NULL) AS has_cover, (cover_mime IS NOT NULL) AS has_local_cover, cover_version, cover_url FROM projects WHERE id = ?`).get(id);
  const chapters = id => db.prepare('SELECT * FROM chapters WHERE project_id = ? ORDER BY position, id').all(id);
  const chapter = (projectId, id) => db.prepare('SELECT * FROM chapters WHERE project_id = ? AND id = ?').get(projectId, id);
  function touch(id) {
    db.prepare('UPDATE projects SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(id);
    touchActivity(id);
  }
  function touchActivity(id) {
    db.prepare("UPDATE projects SET activity_at = strftime('%Y-%m-%d %H:%M:%f','now') WHERE id = ?").run(id);
  }
  function touchContent(id) {
    db.prepare('UPDATE projects SET content_updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(id);
  }
  function log(id, action, detail) {
    db.prepare('INSERT INTO logs (project_id, action, detail) VALUES (?, ?, ?)').run(id, action, detail);
    touch(id);
  }
  function transaction(fn) {
    db.exec('BEGIN');
    try { const result = fn(); db.exec('COMMIT'); return result; }
    catch (error) { db.exec('ROLLBACK'); throw error; }
  }
  function placeChapter(id, chapterId, position) {
    const ids = db.prepare('SELECT id FROM chapters WHERE project_id = ? ORDER BY position, id').all(id).map(r => r.id).filter(cid => cid !== chapterId);
    ids.splice(Math.min(Math.max(position - 1, 0), ids.length), 0, chapterId);
    const update = db.prepare('UPDATE chapters SET position = ? WHERE project_id = ? AND id = ?');
    ids.forEach((cid, i) => update.run(i + 1, id, cid));
  }
  function addChapters(id, items, action = '导入章节', insertAt = null) {
    return transaction(() => {
      let next = db.prepare('SELECT COALESCE(MAX(position), 0) AS n FROM chapters WHERE project_id = ?').get(id).n;
      const insert = db.prepare('INSERT INTO chapters (project_id, title, content, position, source) VALUES (?, ?, ?, ?, ?)');
      const ids = items.map(item => Number(insert.run(id, item.title, item.content, ++next, item.source || '').lastInsertRowid));
      if (insertAt !== null && ids.length === 1) placeChapter(id, ids[0], insertAt);
      touchContent(id);
      log(id, action, `新增 ${ids.length} 章`);
      return ids;
    });
  }
  return { db, project, chapters, chapter, touch, touchActivity, touchContent, log, transaction, addChapters, placeChapter };
}

module.exports = { openDatabase, createStore };
