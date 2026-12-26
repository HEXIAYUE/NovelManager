const express = require('express');
const { field, HttpError } = require('./helpers');

const LIMIT = 20;

module.exports = function inboxRoutes(store) {
  const router = express.Router();
  const { db } = store;
  router.use((req, res, next) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    res.set('Access-Control-Allow-Private-Network', 'true');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
  router.get('/', (_req, res) => {
    res.json(db.prepare('SELECT id, url, title, length(html) AS size, created_at FROM web_inbox ORDER BY id DESC').all());
  });
  router.post('/', (req, res) => {
    const url = field(req.body.url, '网页地址', 2048, true).trim();
    let address;
    try { address = new URL(url); } catch { throw new HttpError(400, '网页地址无效'); }
    if (!['http:', 'https:'].includes(address.protocol)) throw new HttpError(400, '仅支持 HTTP 或 HTTPS 网页地址');
    const title = field(req.body.title, '网页标题', 300).trim();
    const html = field(req.body.html, '网页内容', 10000000, true);
    const id = store.transaction(() => {
      db.prepare('DELETE FROM web_inbox WHERE url = ?').run(address.href);
      const id = Number(db.prepare('INSERT INTO web_inbox (url, title, html) VALUES (?, ?, ?)').run(address.href, title, html).lastInsertRowid);
      db.prepare('DELETE FROM web_inbox WHERE id NOT IN (SELECT id FROM web_inbox ORDER BY id DESC LIMIT ?)').run(LIMIT);
      return id;
    });
    res.status(201).json({ id, url: address.href, title, size: html.length });
  });
  router.delete('/:id', (req, res) => {
    const result = db.prepare('DELETE FROM web_inbox WHERE id = ?').run(Number(req.params.id) || 0);
    if (!result.changes) throw new HttpError(404, '待导入网页不存在');
    res.sendStatus(204);
  });
  return router;
};
