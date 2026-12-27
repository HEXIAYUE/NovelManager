const express = require('express');
const { requireProject, HttpError, selectedChapters } = require('./helpers');
const { buildText, buildEpub } = require('../services/exporter');

module.exports = function exportRoutes(store) {
  const router = express.Router();
  const epubCache = new Map();
  const safeName = title => (String(title || '').replace(/[\\/:*?"<>|]/g, '_').trim() || 'book');
  function sendBuffer(req, res, buffer, type, ext, name) {
    const total = buffer.length;
    const ua = String(req.headers['user-agent'] || '-').slice(0, 120);
    const range = req.headers.range;
    let start = 0, end = total - 1, status = 200;
    const m = typeof range === 'string' && /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (m && (m[1] || m[2])) {
      if (m[1]) { start = Number(m[1]); end = m[2] ? Math.min(Number(m[2]), total - 1) : total - 1; }
      else { start = Math.max(0, total - Number(m[2])); end = total - 1; }
      if (start > end || start >= total) {
        res.status(416).set('Content-Range', `bytes */${total}`).end();
        return;
      }
      status = 206;
      res.set('Content-Range', `bytes ${start}-${end}/${total}`);
    }
    const body = status === 206 ? buffer.subarray(start, end + 1) : buffer;
    res.status(status);
    res.set('Accept-Ranges', 'bytes');
    res.set('Cache-Control', 'no-store');
    res.type(type);
    res.set('Content-Disposition', `attachment; filename="book.${ext}"; filename*=UTF-8''${encodeURIComponent(name)}.${ext}`);
    res.set('Content-Length', String(body.length));
    let finished = false;
    res.on('finish', () => {
      finished = true;
      console.log(`[export] ${req.method} ${decodeURIComponent(req.originalUrl)} range=${range || '-'} ua="${ua}" -> ${res.statusCode} ${body.length}/${total} bytes`);
    });
    res.on('close', () => {
      if (!finished) console.log(`[export] ${req.method} ${decodeURIComponent(req.originalUrl)} range=${range || '-'} ua="${ua}" -> ABORTED before finish (planned ${body.length}/${total} bytes)`);
    });
    res.end(body);
  }
  function sendTxt(req, res) {
    const project = requireProject(store, req.params.id);
    const chapters = store.chapters(req.params.id);
    if (!chapters.length) throw new HttpError(400, '请先添加章节');
    const text = '\uFEFF' + buildText(project, chapters);
    store.log(project.id, '导出 TXT', `导出 ${chapters.length} 章`);
    sendBuffer(req, res, Buffer.from(text, 'utf8'), 'text/plain; charset=utf-8', 'txt', safeName(project.title));
  }
  async function sendEpub(req, res) {
    const project = requireProject(store, req.params.id);
    const chapters = store.chapters(req.params.id);
    if (!chapters.length) throw new HttpError(400, '请先添加章节');
    const key = `${project.id}:${project.activity_at || ''}:${chapters.length}:${project.cover_version || 0}`;
    let buffer = epubCache.get(key);
    if (!buffer) {
      const cover = store.db.prepare('SELECT cover_data, cover_mime FROM projects WHERE id = ?').get(req.params.id);
      buffer = await buildEpub(project, chapters, cover);
      if (epubCache.size >= 4) epubCache.clear();
      epubCache.set(key, buffer);
    }
    store.log(project.id, '导出 EPUB', `导出 ${chapters.length} 章`);
    sendBuffer(req, res, buffer, 'application/epub+zip', 'epub', safeName(project.title));
  }
  router.get('/:id', sendTxt);
  router.get('/:id/epub', sendEpub);
  router.get('/:id/:filename', (req, res, next) => {
    if (/\.txt$/i.test(req.params.filename)) return sendTxt(req, res);
    if (/\.epub$/i.test(req.params.filename)) return sendEpub(req, res);
    next();
  });
  router.post('/:id/selected', (req, res) => {
    const project = requireProject(store, req.params.id);
    const chapters = selectedChapters(store, req.params.id, req.body.ids);
    if (!chapters.length) throw new HttpError(400, '请先添加章节');
    const text = '\uFEFF' + buildText(project, chapters);
    store.log(project.id, '导出 TXT', `导出 ${chapters.length} 章`);
    sendBuffer(req, res, Buffer.from(text, 'utf8'), 'text/plain; charset=utf-8', 'txt', safeName(project.title));
  });
  return router;
};
