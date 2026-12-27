const express = require('express');
const fs = require('node:fs/promises');
const path = require('node:path');

// SQLite stores multiple projects in one file. Measure each project's text and
// blobs separately, and count the actual files for the local storage total.
function projectDataSizes(db) {
  const bytes = column => `COALESCE(length(CAST(${column} AS BLOB)), 0)`;
  const sum = columns => columns.map(bytes).join(' + ');
  return db.prepare(`
    SELECT p.id, p.title,
      (${sum(['p.title', 'p.author', 'p.description', 'p.cover_data', 'p.cover_mime', 'p.cover_url', 'p.created_at', 'p.updated_at', 'p.content_updated_at', 'p.activity_at'])})
      + COALESCE((SELECT SUM(${sum(['c.title', 'c.content', 'c.source', 'c.updated_at'])}) FROM chapters c WHERE c.project_id = p.id), 0)
      + COALESCE((SELECT SUM(${sum(['l.action', 'l.detail', 'l.created_at'])}) FROM logs l WHERE l.project_id = p.id), 0)
      + COALESCE((SELECT ${bytes('r.updated_at')} FROM reading_progress r WHERE r.project_id = p.id), 0) AS data_bytes
    FROM projects p ORDER BY data_bytes DESC, p.id DESC
  `).all();
}

module.exports = function storageRoutes(store, { dataDir, exportDir }) {
  const router = express.Router();
  router.get('/', async (_req, res) => {
    res.set('Cache-Control', 'no-store');
    const projects = projectDataSizes(store.db).map(p => ({ ...p, export_bytes: 0 }));
    const byId = new Map(projects.map(p => [p.id, p]));
    const databaseFile = store.db.prepare('PRAGMA database_list').all().find(row => row.name === 'main')?.file;
    const files = new Map();
    async function collect(target) {
      if (!target) return;
      const absolute = path.resolve(target);
      if (files.has(absolute)) return;
      let info;
      try { info = await fs.lstat(absolute); }
      catch (error) { if (error.code === 'ENOENT') return; throw error; }
      if (info.isDirectory()) {
        for (const entry of await fs.readdir(absolute)) await collect(path.join(absolute, entry));
      } else if (info.isFile()) {
        files.set(absolute, info.size);
      }
    }
    await collect(dataDir);
    await collect(exportDir);
    if (databaseFile) {
      for (const suffix of ['', '-wal', '-shm', '-journal']) await collect(databaseFile + suffix);
    }
    const exportRoot = path.resolve(exportDir);
    for (const [filename, size] of files) {
      if (path.dirname(filename) !== exportRoot) continue;
      const match = /^novel-(\d+)-\d+\.(?:txt|epub)$/i.exec(path.basename(filename));
      const project = match && byId.get(Number(match[1]));
      if (project) project.export_bytes += size;
    }
    res.json({
      total_bytes: [...files.values()].reduce((total, size) => total + size, 0),
      database_bytes: databaseFile ? ['', '-wal', '-shm', '-journal'].reduce((n, suffix) => n + (files.get(path.resolve(databaseFile + suffix)) || 0), 0) : 0,
      projects: projects.map(p => ({ ...p, total_bytes: p.data_bytes + p.export_bytes })).sort((a, b) => b.total_bytes - a.total_bytes)
    });
  });
  return router;
};
