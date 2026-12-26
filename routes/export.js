const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const { requireProject, HttpError, selectedChapters } = require('./helpers');
const { buildText, buildEpub } = require('../services/exporter');

module.exports = function exportRoutes(store, exportDir) {
  const router = express.Router();
  const safeName = title => title.replace(/[\\/:*?"<>|]/g, '_');
  function sendExport(res, project, chapters) {
    if (!chapters.length) throw new HttpError(400, '请先添加章节');
    const text = '\uFEFF' + buildText(project, chapters);
    fs.mkdirSync(exportDir, { recursive: true });
    const filename = `novel-${project.id}-${Date.now()}.txt`;
    fs.writeFileSync(path.join(exportDir, filename), text, 'utf8');
    store.log(project.id, '导出 TXT', filename);
    res.type('text/plain; charset=utf-8');
    res.attachment(`${safeName(project.title)}.txt`);
    res.send(text);
  }
  router.get('/:id', (req, res) => {
    const project = requireProject(store, req.params.id);
    sendExport(res, project, store.chapters(req.params.id));
  });
  router.get('/:id/epub', async (req, res) => {
    const project = requireProject(store, req.params.id);
    const chapters = store.chapters(req.params.id);
    if (!chapters.length) throw new HttpError(400, '请先添加章节');
    const cover = store.db.prepare('SELECT cover_data, cover_mime FROM projects WHERE id = ?').get(req.params.id);
    const buffer = await buildEpub(project, chapters, cover);
    fs.mkdirSync(exportDir, { recursive: true });
    const filename = `novel-${project.id}-${Date.now()}.epub`;
    fs.writeFileSync(path.join(exportDir, filename), buffer);
    store.log(project.id, '导出 EPUB', filename);
    res.type('application/epub+zip');
    res.attachment(`${safeName(project.title)}.epub`);
    res.send(buffer);
  });
  router.post('/:id/selected', (req, res) => {
    const project = requireProject(store, req.params.id);
    sendExport(res, project, selectedChapters(store, req.params.id, req.body.ids));
  });
  return router;
};
