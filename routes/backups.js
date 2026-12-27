const express = require('express');
const fs = require('node:fs/promises');
const path = require('node:path');
const { HttpError } = require('./helpers');
const { createBackup, saveBackup, importBackup, backupPattern, MAX_BACKUP_BYTES } = require('../services/library-backup');

module.exports = function backupRoutes(store, { backupDir, exportDir }) {
  const router = express.Router();
  const localPath = name => {
    if (!backupPattern.test(name)) throw new HttpError(400, '备份文件名无效');
    return path.join(backupDir, name);
  };
  async function readLocal(name) {
    try { return await fs.readFile(localPath(name)); }
    catch (error) { if (error.code === 'ENOENT') throw new HttpError(404, '备份文件不存在'); throw error; }
  }
  router.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  router.get('/', async (_req, res) => {
    let names;
    try { names = await fs.readdir(backupDir); }
    catch (error) { if (error.code !== 'ENOENT') throw error; names = []; }
    const items = [];
    for (const name of names.filter(name => backupPattern.test(name))) {
      const info = await fs.stat(path.join(backupDir, name));
      if (info.isFile()) items.push({ name, bytes: info.size, createdAt: info.mtime.toISOString() });
    }
    res.json(items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  });
  router.post('/local', async (_req, res) => {
    const buffer = await createBackup(store.db, exportDir);
    res.status(201).json({ name: saveBackup(buffer, backupDir), bytes: buffer.length });
  });
  router.get('/export', async (_req, res) => {
    const buffer = await createBackup(store.db, exportDir);
    res.type('application/zip').attachment('mozhan-library.zip').send(buffer);
  });
  router.post('/import', express.raw({ type: 'application/zip', limit: MAX_BACKUP_BYTES }), async (req, res) => {
    if (!Buffer.isBuffer(req.body) || !req.body.length) throw new HttpError(400, '请选择 ZIP 备份文件');
    res.json(await importBackup(req.body, store, exportDir));
  });
  router.get('/:name/download', async (req, res) => {
    res.type('application/zip').attachment(req.params.name).send(await readLocal(req.params.name));
  });
  router.post('/:name/import', async (req, res) => {
    res.json(await importBackup(await readLocal(req.params.name), store, exportDir));
  });
  return router;
};
