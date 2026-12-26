const express = require('express');
const { field, HttpError } = require('./helpers');
const { imageType, fetchCoverImage } = require('../services/exporter');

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
    res.json(db.prepare('SELECT id, url, title, length(html) AS size, kind, (cover_mime IS NOT NULL) AS has_cover, created_at FROM web_inbox ORDER BY id DESC').all());
  });
  router.post('/', async (req, res) => {
    const url = field(req.body.url, '网页地址', 2048, true).trim();
    let address;
    try { address = new URL(url); } catch { throw new HttpError(400, '网页地址无效'); }
    if (!['http:', 'https:'].includes(address.protocol)) throw new HttpError(400, '仅支持 HTTP 或 HTTPS 网页地址');
    const title = field(req.body.title, '网页标题', 300).trim();
    const kind = req.body.kind === 'image' ? 'image' : 'page';
    let cover = null;
    if (req.body.cover != null) {
      const data = req.body.cover.data;
      if (typeof data !== 'string' || data.length > 6990508 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) throw new HttpError(400, '封面图片数据无效');
      const bytes = Buffer.from(data, 'base64');
      const mime = imageType(bytes);
      if (!mime || bytes.length > 5 * 1024 * 1024) throw new HttpError(400, '封面须为 5 MB 以内的 JPG、PNG、WebP 或 GIF 图片');
      cover = { bytes, mime };
    }
    if (!cover && typeof req.body.coverUrl === 'string' && req.body.coverUrl.length <= 2048) {
      try {
        const address = new URL(req.body.coverUrl);
        if (['http:', 'https:'].includes(address.protocol)) {
          const fetched = await fetchCoverImage(address.href);
          if (fetched) cover = { bytes: fetched.data, mime: fetched.type };
        }
      } catch {}
    }
    const html = field(req.body.html, '网页内容', 10000000, kind !== 'image');
    if (kind === 'image' && !cover) throw new HttpError(400, '图片条目缺少图片数据');
    const id = store.transaction(() => {
      db.prepare('DELETE FROM web_inbox WHERE url = ?').run(address.href);
      const id = Number(db.prepare('INSERT INTO web_inbox (url, title, html, kind, cover_data, cover_mime) VALUES (?, ?, ?, ?, ?, ?)').run(address.href, title, html, kind, cover ? cover.bytes : null, cover ? cover.mime : null).lastInsertRowid);
      db.prepare('DELETE FROM web_inbox WHERE id NOT IN (SELECT id FROM web_inbox ORDER BY id DESC LIMIT ?)').run(LIMIT);
      return id;
    });
    res.status(201).json({ id, url: address.href, title, size: html.length, kind, has_cover: Boolean(cover) });
  });
  router.delete('/:id', (req, res) => {
    const result = db.prepare('DELETE FROM web_inbox WHERE id = ?').run(Number(req.params.id) || 0);
    if (!result.changes) throw new HttpError(404, '待导入网页不存在');
    res.sendStatus(204);
  });
  return router;
};
