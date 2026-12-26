const express = require('express');
const { requireProject, field, HttpError } = require('./helpers');
const { imageType, fetchCoverImage } = require('../services/exporter');

module.exports = function projectRoutes(store) {
  const router = express.Router();
  const { db } = store;
  router.get('/', (_req, res) => {
    res.json(db.prepare(`SELECT p.id, p.title, p.author, p.description, p.created_at, p.updated_at, p.content_updated_at, p.activity_at,
      (p.cover_mime IS NOT NULL OR p.cover_url IS NOT NULL) AS has_cover, (p.cover_mime IS NOT NULL) AS has_local_cover, p.cover_version, p.cover_url, COUNT(c.id) AS chapter_count,
      COALESCE(SUM(length(c.content)), 0) AS word_count,
      rp.chapter_id AS read_chapter_id, rp.position AS read_position, rp.updated_at AS read_updated_at,
      rc.title AS read_chapter_title,
      (SELECT COUNT(*) FROM chapters c2 WHERE c2.project_id = p.id AND (c2.position < rc.position OR (c2.position = rc.position AND c2.id <= rc.id))) AS read_chapter_index
      FROM projects p LEFT JOIN chapters c ON c.project_id = p.id
      LEFT JOIN reading_progress rp ON rp.project_id = p.id
      LEFT JOIN chapters rc ON rc.id = rp.chapter_id AND rc.project_id = p.id
      GROUP BY p.id ORDER BY COALESCE(rp.updated_at, p.content_updated_at, p.updated_at) DESC, p.id DESC`).all());
  });
  router.post('/', (req, res) => {
    const title = field(req.body.title, '项目名称', 200, true).trim();
    const author = field(req.body.author, '作者', 100).trim();
    const description = field(req.body.description, '简介', 5000);
    const id = store.transaction(() => {
      const id = Number(db.prepare('INSERT INTO projects (title, author, description, content_updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)').run(title, author, description).lastInsertRowid);
      store.log(id, '创建项目', title);
      return id;
    });
    res.status(201).json(store.project(id));
  });
  router.post('/bulk-delete', (req, res) => {
    const ids = req.body.ids;
    if (!Array.isArray(ids) || !ids.length || ids.some(id => !Number.isSafeInteger(id)) || new Set(ids).size !== ids.length) {
      throw new HttpError(400, '请选择有效项目');
    }
    const found = db.prepare(`SELECT id FROM projects WHERE id IN (${ids.map(() => '?').join(',')})`).all(...ids);
    if (found.length !== ids.length) throw new HttpError(404, '部分项目不存在，请刷新后重试');
    store.transaction(() => {
      const remove = db.prepare('DELETE FROM projects WHERE id = ?');
      ids.forEach(id => remove.run(id));
    });
    res.json({ count: ids.length });
  });
  router.get('/:id', (req, res) => res.json(requireProject(store, req.params.id)));
  router.post('/:id/activity', (req, res) => {
    requireProject(store, req.params.id);
    store.touchActivity(req.params.id);
    res.sendStatus(204);
  });
  router.get('/:id/reading', (req, res) => {
    requireProject(store, req.params.id);
    const row = db.prepare('SELECT chapter_id, position, updated_at FROM reading_progress WHERE project_id = ?').get(req.params.id);
    res.json(row || null);
  });
  router.put('/:id/reading', (req, res) => {
    requireProject(store, req.params.id);
    const chapterId = Number(req.body.chapterId), position = Number(req.body.position);
    if (!Number.isSafeInteger(chapterId) || !store.chapter(req.params.id, chapterId)) throw new HttpError(400, '阅读章节不存在');
    if (!Number.isFinite(position) || position < 0 || position > 1) throw new HttpError(400, '阅读位置无效');
    db.prepare(`INSERT INTO reading_progress (project_id, chapter_id, position, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(project_id) DO UPDATE SET chapter_id = excluded.chapter_id, position = excluded.position, updated_at = CURRENT_TIMESTAMP`).run(req.params.id, chapterId, position);
    store.touchActivity(req.params.id);
    res.json({ chapter_id: chapterId, position });
  });
  router.get('/:id/cover', (req, res) => {
    requireProject(store, req.params.id);
    const cover = db.prepare('SELECT cover_data, cover_mime FROM projects WHERE id = ?').get(req.params.id);
    if (!cover.cover_data) throw new HttpError(404, '尚未设置封面');
    res.type(cover.cover_mime).send(Buffer.from(cover.cover_data));
  });
  function saveCover(id, bytes) {
    const mime = imageType(bytes);
    if (!mime || bytes.length > 5 * 1024 * 1024) throw new HttpError(400, '封面须为 5 MB 以内的 JPG、PNG、WebP 或 GIF 图片');
    store.transaction(() => {
      db.prepare('UPDATE projects SET cover_data = ?, cover_mime = ?, cover_url = NULL, cover_version = cover_version + 1 WHERE id = ?').run(bytes, mime, id);
      store.log(id, '更新封面', mime);
    });
    return store.project(id);
  }
  router.put('/:id/cover', (req, res) => {
    requireProject(store, req.params.id);
    const data = req.body.data;
    if (typeof data !== 'string' || data.length > 6990508 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
      throw new HttpError(400, '请选择不超过 5 MB 的图片');
    }
    const bytes = Buffer.from(data, 'base64');
    res.json(saveCover(req.params.id, bytes));
  });
  router.put('/:id/cover-url', async (req, res) => {
    requireProject(store, req.params.id);
    const url = field(req.body.url, '图片网址', 2048, true).trim();
    let address;
    try { address = new URL(url); } catch { throw new HttpError(400, '图片网址无效'); }
    if (!['http:', 'https:'].includes(address.protocol) || address.username || address.password) {
      throw new HttpError(400, '请输入 HTTP 或 HTTPS 图片直链');
    }
    let cached = null;
    try { cached = await fetchCoverImage(address.href); } catch {}
    if (cached) {
      store.transaction(() => {
        db.prepare('UPDATE projects SET cover_data = ?, cover_mime = ?, cover_url = NULL, cover_version = cover_version + 1 WHERE id = ?').run(cached.data, cached.type, req.params.id);
        store.log(req.params.id, '更新封面', '在线图片已缓存到本地');
      });
    } else {
      store.transaction(() => {
        db.prepare('UPDATE projects SET cover_data = NULL, cover_mime = NULL, cover_url = ?, cover_version = cover_version + 1 WHERE id = ?').run(address.href, req.params.id);
        store.log(req.params.id, '更新封面', '在线图片链接');
      });
    }
    res.json(store.project(req.params.id));
  });
  router.post('/:id/cover/from-inbox', (req, res) => {
    requireProject(store, req.params.id);
    const pending = db.prepare('SELECT id, cover_data, cover_mime FROM web_inbox WHERE id = ?').get(Number(req.body.inboxId) || 0);
    if (!pending) throw new HttpError(404, '待处理的图片不存在或已使用');
    if (!pending.cover_data) throw new HttpError(400, '该条目没有封面图片');
    const bytes = Buffer.from(pending.cover_data);
    const mime = imageType(bytes);
    if (!mime || bytes.length > 5 * 1024 * 1024) throw new HttpError(400, '封面须为 5 MB 以内的 JPG、PNG、WebP 或 GIF 图片');
    store.transaction(() => {
      db.prepare('UPDATE projects SET cover_data = ?, cover_mime = ?, cover_url = NULL, cover_version = cover_version + 1 WHERE id = ?').run(bytes, mime, req.params.id);
      db.prepare('DELETE FROM web_inbox WHERE id = ?').run(pending.id);
      store.log(req.params.id, '更新封面', '来自浏览器抓取');
    });
    res.json(store.project(req.params.id));
  });
  router.delete('/:id/cover', (req, res) => {
    requireProject(store, req.params.id);
    store.transaction(() => {
      db.prepare('UPDATE projects SET cover_data = NULL, cover_mime = NULL, cover_url = NULL, cover_version = cover_version + 1 WHERE id = ?').run(req.params.id);
      store.log(req.params.id, '移除封面', '封面已移除');
    });
    res.json(store.project(req.params.id));
  });
  router.put('/:id', (req, res) => {
    requireProject(store, req.params.id);
    const title = field(req.body.title, '项目名称', 200, true).trim();
    const author = field(req.body.author, '作者', 100).trim();
    const description = field(req.body.description, '简介', 5000);
    store.transaction(() => {
      db.prepare('UPDATE projects SET title = ?, author = ?, description = ? WHERE id = ?').run(title, author, description, req.params.id);
      store.log(req.params.id, '编辑项目', title);
    });
    res.json(store.project(req.params.id));
  });
  router.delete('/:id', (req, res) => {
    requireProject(store, req.params.id);
    db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
    res.sendStatus(204);
  });
  router.get('/:id/logs', (req, res) => {
    requireProject(store, req.params.id);
    res.json(db.prepare('SELECT * FROM logs WHERE project_id = ? ORDER BY id DESC LIMIT 200').all(req.params.id));
  });
  return router;
};
