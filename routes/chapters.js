const express = require('express');
const { HttpError, requireProject, requireChapter, field, selectedChapters } = require('./helpers');
const { splitText, importHtml, importHtmlPages } = require('../services/local-import');
const { importWebPage } = require('../services/web-import');
const { cleanText } = require('../services/cleaner');

function parsePosition(value, max) {
  if (value === undefined || value === null || value === '') return max;
  const position = Number(value);
  if (!Number.isSafeInteger(position) || position < 1 || position > max) throw new HttpError(400, `序号需为 1 到 ${max} 之间的整数`);
  return position;
}

module.exports = function chapterRoutes(store) {
  const router = express.Router({ mergeParams: true });
  const { db } = store;
  router.use((req, _res, next) => { requireProject(store, req.params.projectId); next(); });
  router.get('/', (req, res) => res.json(store.chapters(req.params.projectId)));
  router.post('/', (req, res) => {
    const title = field(req.body.title, '章节标题', 200, true).trim();
    const content = field(req.body.content, '正文', 5000000);
    const count = store.chapters(req.params.projectId).length;
    const position = parsePosition(req.body.position, count + 1);
    const [id] = store.addChapters(req.params.projectId, [{ title, content }], '新增章节', position);
    res.status(201).json(store.chapter(req.params.projectId, id));
  });
  router.post('/import', (req, res) => {
    const text = field(req.body.text, '导入文本', 10000000, true);
    const items = splitText(text, '正文');
    if (!items.length || items.length > 10000) throw new HttpError(400, '章节数量无效');
    if (items.some(c => c.title.length > 200 || c.content.length > 5000000)) throw new HttpError(400, '章节超出长度限制');
    const ids = store.addChapters(req.params.projectId, items);
    res.status(201).json({ count: ids.length });
  });
  router.post('/import-html-pages', (req, res) => {
    const pages = req.body.pages;
    if (!Array.isArray(pages) || !pages.length || pages.length > 500) throw new HttpError(400, '请选择有效的 HTML 文件');
    const checked = pages.map(p => ({
      name: field(p.name, '文件名', 300, true),
      html: field(p.html, 'HTML 内容', 10000000, true)
    }));
    let items;
    try { items = importHtmlPages(checked); }
    catch (error) { throw new HttpError(400, error.message); }
    if (!items.length || items.length > 10000 || items.some(c => c.title.length > 200 || c.content.length > 5000000)) {
      throw new HttpError(400, '章节数量或长度无效');
    }
    const ids = store.addChapters(req.params.projectId, items, '合并导入 HTML');
    res.status(201).json({ count: ids.length });
  });
  router.post('/import-html', (req, res) => {
    const html = field(req.body.html, 'HTML 内容', 10000000, true);
    let items;
    try { items = importHtml(html); }
    catch (error) { throw new HttpError(400, error.message); }
    if (!items.length || items.length > 10000 || items.some(c => c.title.length > 200 || c.content.length > 5000000)) {
      throw new HttpError(400, '章节数量或长度无效');
    }
    const ids = store.addChapters(req.params.projectId, items, '导入本地 HTML');
    res.status(201).json({ count: ids.length });
  });
  router.post('/web-import', async (req, res) => {
    if (req.body.authorized !== true) throw new HttpError(400, '请确认已获准使用网页内容');
    const fromInbox = req.body.inboxId !== undefined;
    const pending = fromInbox ? db.prepare('SELECT id, url, title, html, kind, cover_data, cover_mime, author, description FROM web_inbox WHERE id = ?').get(Number(req.body.inboxId) || 0) : null;
    if (fromInbox && !pending) throw new HttpError(404, '待导入网页不存在或已导入');
    const url = fromInbox ? '' : field(req.body.url, '网页地址', 2048, true);
    let items;
    try {
      if (!fromInbox) items = await importWebPage(url);
      else if (pending.kind === 'book') {
        items = JSON.parse(pending.html);
        if (!Array.isArray(items) || !items.length) throw new Error('待导入内容已损坏');
        items = items.map(item => ({ title: String(item.title || '未命名章节'), content: String(item.content || ''), source: pending.url }));
      } else {
        items = importHtml(pending.html, pending.title || '网页章节').map(item => ({ ...item, source: pending.url }));
      }
    } catch (error) { throw new HttpError(400, `网页导入失败：${error.message}`); }
    if (!items.length || items.length > 10000 || items.some(c => c.title.length > 200 || c.content.length > 5000000)) {
      throw new HttpError(400, '章节数量或长度无效');
    }
    const ids = store.addChapters(req.params.projectId, items, '网页导入');
    if (fromInbox) {
      const local = db.prepare('SELECT author, description, cover_mime FROM projects WHERE id = ?').get(req.params.projectId);
      if (pending.cover_data && !local?.cover_mime) {
        db.prepare('UPDATE projects SET cover_data = ?, cover_mime = ?, cover_url = NULL, cover_version = cover_version + 1 WHERE id = ?').run(pending.cover_data, pending.cover_mime, req.params.projectId);
        store.log(req.params.projectId, '更新封面', '来自网页书签');
      }
      const filled = [];
      const author = String(local?.author || '').trim() ? local.author : String(pending.author || '').trim();
      if (author && author !== local.author) filled.push('作者');
      const description = String(local?.description || '').trim() ? local.description : String(pending.description || '').trim();
      if (description && description !== local.description) filled.push('简介');
      if (filled.length) {
        db.prepare('UPDATE projects SET author = ?, description = ? WHERE id = ?').run(author, description, req.params.projectId);
        store.log(req.params.projectId, '补全项目信息', filled.join('、'));
      }
      db.prepare('DELETE FROM web_inbox WHERE id = ?').run(pending.id);
    }
    res.status(201).json({ count: ids.length });
  });
  router.post('/reorder', (req, res) => {
    const ids = req.body.ids;
    const current = store.chapters(req.params.projectId).map(c => c.id);
    if (!Array.isArray(ids) || ids.length !== current.length || new Set(ids).size !== current.length || ids.some(id => !current.includes(id))) {
      throw new HttpError(400, '章节顺序列表无效');
    }
    store.transaction(() => {
      const update = db.prepare('UPDATE chapters SET position = ? WHERE project_id = ? AND id = ?');
      ids.forEach((id, i) => update.run(i + 1, req.params.projectId, id));
      store.touchContent(req.params.projectId);
      store.log(req.params.projectId, '调整顺序', `共 ${ids.length} 章`);
    });
    res.json({ ok: true });
  });
  router.post('/bulk-delete', (req, res) => {
    const items = selectedChapters(store, req.params.projectId, req.body.ids);
    store.transaction(() => {
      const remove = db.prepare('DELETE FROM chapters WHERE project_id = ? AND id = ?');
      items.forEach(c => remove.run(req.params.projectId, c.id));
      store.touchContent(req.params.projectId);
      store.log(req.params.projectId, '批量删除', `删除 ${items.length} 章`);
    });
    res.json({ count: items.length });
  });
  router.post('/clean', (req, res) => {
    const options = req.body.options || {};
    const adLines = field(options.adLines, '广告关键词', 10000);
    const items = req.body.ids === undefined ? store.chapters(req.params.projectId) : selectedChapters(store, req.params.projectId, req.body.ids);
    let changed = 0;
    store.transaction(() => {
      const update = db.prepare('UPDATE chapters SET content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
      for (const chapter of items) {
        const content = cleanText(chapter.content, { adLines, deduplicate: options.deduplicate === true, blankLines: options.blankLines !== false });
        if (content !== chapter.content) { update.run(content, chapter.id); changed++; }
      }
      if (changed) store.touchContent(req.params.projectId);
      store.log(req.params.projectId, '文本清理', `修改 ${changed} 章`);
    });
    res.json({ changed });
  });
  router.put('/:id', (req, res) => {
    requireChapter(store, req.params.projectId, req.params.id);
    const title = field(req.body.title, '章节标题', 200, true).trim();
    const content = field(req.body.content, '正文', 5000000);
    const count = store.chapters(req.params.projectId).length;
    const hasPosition = req.body.position !== undefined && req.body.position !== null && req.body.position !== '';
    const position = hasPosition ? parsePosition(req.body.position, count) : null;
    store.transaction(() => {
      db.prepare('UPDATE chapters SET title = ?, content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(title, content, req.params.id);
      if (position !== null) store.placeChapter(req.params.projectId, Number(req.params.id), position);
      store.touchContent(req.params.projectId);
      store.log(req.params.projectId, '编辑章节', title);
    });
    res.json(store.chapter(req.params.projectId, req.params.id));
  });
  router.delete('/:id', (req, res) => {
    const chapter = requireChapter(store, req.params.projectId, req.params.id);
    store.transaction(() => {
      db.prepare('DELETE FROM chapters WHERE id = ?').run(req.params.id);
      store.touchContent(req.params.projectId);
      store.log(req.params.projectId, '删除章节', chapter.title);
    });
    res.sendStatus(204);
  });
  return router;
};
