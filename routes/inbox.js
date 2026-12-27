const express = require('express');
const { gunzipSync } = require('node:zlib');
const { field, HttpError } = require('./helpers');
const { imageType, fetchCoverImage } = require('../services/exporter');
const { importHtml } = require('../services/local-import');

const LIMIT = 20;
const MAX_PACK = 60000000;

function parseCover(value) {
  const data = value?.data;
  if (typeof data !== 'string' || data.length > 6990508 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) throw new HttpError(400, '封面图片数据无效');
  const bytes = Buffer.from(data, 'base64');
  const mime = imageType(bytes);
  if (!mime || bytes.length > 5 * 1024 * 1024) throw new HttpError(400, '封面须为 5 MB 以内的 JPG、PNG、WebP 或 GIF 图片');
  return { bytes, mime };
}

async function resolveCover(body) {
  if (body.cover != null) return parseCover(body.cover);
  if (typeof body.coverUrl === 'string' && body.coverUrl.length <= 2048) {
    try {
      const address = new URL(body.coverUrl);
      if (['http:', 'https:'].includes(address.protocol)) {
        const fetched = await fetchCoverImage(address.href);
        if (fetched) return { bytes: fetched.data, mime: fetched.type };
      }
    } catch {}
  }
  return null;
}

function decodePack(code) {
  const dot = code.indexOf('.');
  if (dot < 0) throw new HttpError(400, '数据格式无效');
  const mode = code.slice(0, dot), text = code.slice(dot + 1);
  let bytes = Buffer.from(text.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
  try {
    if (mode === 'gz') bytes = gunzipSync(bytes, { maxOutputLength: 120 * 1024 * 1024 });
    else if (mode !== 'raw') throw new Error('mode');
  } catch { throw new HttpError(400, '数据解压失败'); }
  try { return JSON.parse(bytes.toString('utf8')); } catch { throw new HttpError(400, '数据解析失败'); }
}

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const isJunkChapter = content => {
  const t = String(content || '').replace(/\s+/g, '');
  if (!t) return true;
  return t.length < 120 && /(会员登陆|会员登录|用户登录|立即登录|登录后查看|请输入密码|用户名|验证码|访问过于频繁|请稍后再试)/.test(t);
};

function resultPage(ok, heading, message) {
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(heading)}</title>
<style>
  body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; font: 15px/1.7 "Microsoft YaHei", "PingFang SC", system-ui, sans-serif; background: #f4f6f4; color: #26302b; }
  .card { width: 100%; max-width: 420px; padding: 26px 24px; border-radius: 14px; background: #fff; border: 1px solid #dde5df; box-shadow: 0 12px 32px rgba(31, 61, 45, .1); text-align: center; }
  h1 { margin: 0 0 8px; font-size: 18px; color: ${ok ? '#236b56' : '#a13c36'}; }
  p { margin: 0; color: #5b6a62; font-size: 14px; }
  .actions { margin-top: 16px; display: flex; gap: 10px; justify-content: center; }
  button { padding: 7px 18px; border: 1px solid #cfdcd4; border-radius: 8px; background: #fff; color: inherit; font: inherit; cursor: pointer; }
  button.primary { background: #236b56; border-color: #236b56; color: #fff; }
</style></head>
<body><main class="card"><h1>${escapeHtml(heading)}</h1><p>${escapeHtml(message)}</p>
<div class="actions">${ok ? '<button type="button" class="primary" onclick="history.back()">返回小说页</button>' : ''}<button type="button" onclick="window.close()">关闭本页</button></div></main>
</body></html>`;
}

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
    res.json(db.prepare(`SELECT id, url, title, length(html) AS size, kind, (cover_mime IS NOT NULL) AS has_cover, created_at,
      CASE WHEN kind = 'book' THEN json_array_length(html) ELSE 0 END AS chapter_count FROM web_inbox ORDER BY id DESC`).all());
  });
  function saveInbox(address, title, html, kind, cover, info = {}) {
    return store.transaction(() => {
      db.prepare('DELETE FROM web_inbox WHERE url = ?').run(address.href);
      const id = Number(db.prepare('INSERT INTO web_inbox (url, title, html, kind, cover_data, cover_mime, author, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(address.href, title, html, kind, cover ? cover.bytes : null, cover ? cover.mime : null, info.author || '', info.description || '').lastInsertRowid);
      db.prepare('DELETE FROM web_inbox WHERE id NOT IN (SELECT id FROM web_inbox ORDER BY id DESC LIMIT ?)').run(LIMIT);
      return id;
    });
  }
  function parseAddress(value) {
    const url = field(value, '网页地址', 2048, true).trim();
    let address;
    try { address = new URL(url); } catch { throw new HttpError(400, '网页地址无效'); }
    if (!['http:', 'https:'].includes(address.protocol)) throw new HttpError(400, '仅支持 HTTP 或 HTTPS 网页地址');
    return address;
  }
  router.post('/', async (req, res) => {
    const address = parseAddress(req.body.url);
    const title = field(req.body.title, '网页标题', 300).trim();
    const kind = req.body.kind === 'image' ? 'image' : 'page';
    const cover = await resolveCover(req.body);
    const html = field(req.body.html, '网页内容', 10000000, kind !== 'image');
    if (kind === 'image' && !cover) throw new HttpError(400, '图片条目缺少图片数据');
    const author = field(req.body.author, '作者', 100).trim();
    const description = field(req.body.description, '简介', 5000).trim();
    const id = saveInbox(address, title, html, kind, cover, { author, description });
    res.status(201).json({ id, url: address.href, title, size: html.length, kind, has_cover: Boolean(cover) });
  });
  router.post('/book', express.urlencoded({ extended: false, limit: '60mb' }), async (req, res) => {
    try {
      const code = String(req.body?.data || '');
      if (!code || code.length > MAX_PACK) throw new HttpError(400, '发送的数据无效或过大');
      const payload = decodePack(code);
      const address = parseAddress(payload.url);
      const title = field(payload.title, '网页标题', 300).trim() || '网页小说';
      if (!Array.isArray(payload.pages) || !payload.pages.length || payload.pages.length > 5000) throw new HttpError(400, '未抓取到章节页面');
      const chapters = [];
      let junk = 0;
      for (const page of payload.pages) {
        if (!page || typeof page.html !== 'string' || page.html.length > 3000000) continue;
        try {
          for (const chapter of importHtml(page.html, String(page.title || title).slice(0, 200))) {
            if (isJunkChapter(chapter.content)) { junk++; continue; }
            chapters.push(chapter);
          }
        } catch {}
      }
      if (!chapters.length) throw new HttpError(400, '未能从网页中识别出正文（可能站点要求登录或限制了访问）');
      if (chapters.length > 10000 || chapters.some(c => c.title.length > 200 || c.content.length > 5000000)) throw new HttpError(400, '章节数量或长度无效');
      const cover = await resolveCover(payload);
      const author = field(payload.author, '作者', 100).trim();
      const description = field(payload.description, '简介', 5000).trim();
      saveInbox(address, title, JSON.stringify(chapters), 'book', cover, { author, description });
      const skipped = Math.max(0, Math.min(5000, Number(payload.skipped) || 0));
      const note = skipped + junk ? `（另有 ${skipped + junk} 页未抓取成功已跳过，可稍后重试）` : '';
      res.type('html').send(resultPage(true, `已发送到墨栈：${title}`, `共 ${chapters.length} 章${note}。回到墨栈窗口点「刷新列表」，再在列表里点「导入」即可导入整本。`));
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      if (status >= 500) console.error(error);
      res.status(status).type('html').send(resultPage(false, '发送失败', error instanceof HttpError ? error.message : '服务器处理失败，请稍后重试'));
    }
  });
  router.delete('/:id', (req, res) => {
    const result = db.prepare('DELETE FROM web_inbox WHERE id = ?').run(Number(req.params.id) || 0);
    if (!result.changes) throw new HttpError(404, '待导入网页不存在');
    res.sendStatus(204);
  });
  return router;
};
