const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createServer } = require('node:http');
const { openDatabase } = require('../database/db');
const { createApp } = require('../server');
const { splitText, importHtml, importHtmlPages } = require('../services/local-import');
const { importWebPage } = require('../services/web-import');
const { cleanText } = require('../services/cleaner');
const { gzipSync } = require('node:zlib');
const JSZip = require('jszip');

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve('http://127.0.0.1:' + server.address().port));
  });
}
function close(server) { return new Promise(resolve => server.close(resolve)); }

test('书库按最近阅读时间排序，未读项目按最近更新时间排序', async () => {
  const db = openDatabase(':memory:');
  const server = createServer(createApp({ database: db }));
  const base = await listen(server);
  const request = async (url, method = 'GET', body) => {
    const response = await fetch(base + '/api' + url, {
      method, headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    assert.ok(response.ok);
    return response.status === 204 ? null : response.json();
  };
  try {
    const first = await request('/projects', 'POST', { title: '甲' });
    const second = await request('/projects', 'POST', { title: '乙' });
    db.exec("UPDATE projects SET content_updated_at = '2026-01-01 00:00:00' WHERE id = " + first.id);
    db.exec("UPDATE projects SET content_updated_at = '2026-01-02 00:00:00' WHERE id = " + second.id);
    assert.deepEqual((await request('/projects')).map(p => p.id), [second.id, first.id]);
    const chapter = await request('/projects/' + first.id + '/chapters', 'POST', { title: '第一章', content: '正文' });
    db.exec("UPDATE projects SET content_updated_at = '2026-01-03 00:00:00' WHERE id = " + first.id);
    await request('/projects/' + first.id + '/reading', 'PUT', { chapterId: chapter.id, position: 0.5 });
    db.exec("UPDATE reading_progress SET updated_at = '2026-02-01 00:00:00' WHERE project_id = " + first.id);
    assert.deepEqual((await request('/projects')).map(p => p.id), [first.id, second.id]);
    const other = await request('/projects/' + second.id + '/chapters', 'POST', { title: '第一章', content: '正文' });
    await request('/projects/' + second.id + '/reading', 'PUT', { chapterId: other.id, position: 0.5 });
    db.exec("UPDATE reading_progress SET updated_at = '2026-02-02 00:00:00' WHERE project_id = " + second.id);
    assert.deepEqual((await request('/projects')).map(p => p.id), [second.id, first.id]);
    await request('/projects/' + first.id + '/activity', 'POST');
    assert.deepEqual((await request('/projects')).map(p => p.id), [second.id, first.id]);
  } finally {
    await close(server);
    db.close();
  }
});

test('章节识别与文本清理', () => {
  assert.deepEqual(splitText('第一章 开始\r\n正文一\r\n第 2 节 继续\n正文二'), [
    { title: '第一章 开始', content: '正文一' }, { title: '第 2 节 继续', content: '正文二' }
  ]);
  assert.equal(cleanText('正文\r\n广告链接\n正文\n\n\n结尾', { adLines: '广告', deduplicate: true }), '正文\n\n结尾');
});

test('本地 HTML 提取正文与拆章', () => {
  const chapters = importHtml('<h1>小说</h1><nav>导航</nav><div class="read_chapterDetail"><p>第一章 开始</p><p>开头</p><script>ignored()</script><p>第二章 继续</p><p>结尾</p></div>');
  assert.deepEqual(chapters, [
    { title: '第一章 开始', content: '开头' },
    { title: '第二章 继续', content: '结尾' }
  ]);
  assert.throws(() => importHtml('<html><script>nothing()</script></html>'), /正文/);
});

test('网页取页内容跳过书籍信息与空卷标题', () => {
  const chapters = importHtml('<h1>书名 第1章</h1><div class="read_chapterDetail"><p>书名 作者：测试</p><p>简介：</p><p>故事介绍</p><p>第一卷</p><p>第一章 开始</p><p>正文一</p><p>第二章 继续</p><p>正文二</p></div>');
  assert.deepEqual(chapters, [
    { title: '第一章 开始', content: '正文一' },
    { title: '第二章 继续', content: '正文二' }
  ]);
});

test('通用正文提取：识别 br 排版并过滤站点噪声', () => {
  const html = `<html><head><title>第九章 归来_某某小说网</title></head><body>
    <div class="header"><a href="/">首页</a><a href="/top">排行榜</a></div>
    <div id="content">一秒记住【某某小说网】www.example-novel.com，更新快，无弹窗！<br><br>第一段内容，讲述故事的开端。<br><br>第二段内容，继续推进情节。<br><br>上一章 目录 下一章</div>
    <div class="pager"><a href="/1.html">上一章</a><a href="/3.html">下一章</a><a href="/list">目录</a></div>
    <div class="footer">本站所有小说为转载作品。</div>
  </body></html>`;
  const chapters = importHtml(html);
  assert.deepEqual(chapters, [{ title: '第九章 归来', content: '第一段内容，讲述故事的开端。\n第二段内容，继续推进情节。' }]);
});

test('通用章节切分：特殊章节名与卷标题', () => {
  const chapters = importHtml('<div class="content"><p>斗破苍穹</p><p>作者：天蚕土豆</p><p>楔子 故事的开始</p><p>很久以前。</p><p>第一卷 初入江湖</p><p>第一章 少年</p><p>少年出场。</p><p>番外 后来</p><p>后来的事情。</p></div>');
  assert.deepEqual(chapters, [
    { title: '楔子 故事的开始', content: '很久以前。' },
    { title: '第一章 少年', content: '少年出场。' },
    { title: '番外 后来', content: '后来的事情。' }
  ]);
  assert.deepEqual(splitText('只有一段正文，没有章节标题。', '正文'), [{ title: '正文', content: '只有一段正文，没有章节标题。' }]);
});

test('多页 HTML 按顺序连接跨页章节并提示缺页', () => {
  const page = (n, body) => ({ name: `小说 第${n}章.html`, html: `<h1>小说 第${n}章</h1><article>${body}</article>` });
  const first = page(1, '<p>作者：测试</p><p>简介：</p><p>第一卷</p><p>第一章 开始</p><p>第一章正文</p><p>第二章 继续</p><p>前半段</p>');
  const second = page(2, '<p>后半段</p><p>第三章 结尾</p><p>第三章正文</p>');
  const result = importHtmlPages([second, first]);
  assert.deepEqual(result.map(c => c.title), ['第一章 开始', '第二章 继续', '第三章 结尾']);
  assert.match(result[1].content, /前半段\n+后半段/);
  assert.throws(() => importHtmlPages([first, page(3, '<p>正文</p>')]), /不连续/);
});

test('网页导入复用 HTML 解析并处理失败', async t => {
  const server = createServer((req, res) => {
    if (req.url === '/denied') { res.writeHead(403); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<h1>第一章</h1><article><p>正文</p></article>');
  });
  const base = await listen(server);
  t.after(() => close(server));
  const chapters = await importWebPage(base);
  assert.equal(chapters[0].title, '第一章');
  assert.equal(chapters[0].content, '正文');
  assert.equal(chapters[0].source, new URL(base).href);
  await assert.rejects(() => importWebPage(base + '/denied'), /403/);
  const db = openDatabase(':memory:');
  const app = createServer(createApp({ database: db }));
  const appBase = await listen(app);
  t.after(async () => { await close(app); db.close(); });
  const post = (url, body) => fetch(appBase + '/api' + url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const project = await (await post('/projects', { title: '网页测试' })).json();
  const imported = await post('/projects/' + project.id + '/chapters/web-import', { url: base, authorized: true });
  assert.equal(imported.status, 201);
  assert.equal((await imported.json()).count, 1);
});

test('浏览器取页经收件箱导入', async t => {
  const db = openDatabase(':memory:');
  const server = createServer(createApp({ database: db }));
  const base = await listen(server);
  t.after(async () => { await close(server); db.close(); });
  const request = (url, method = 'GET', body, headers = {}) => fetch(base + '/api' + url, {
    method, headers: body ? { 'Content-Type': 'application/json', ...headers } : headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const preflight = await request('/inbox', 'OPTIONS', undefined, {
    Origin: 'https://www.trxs.cc', 'Access-Control-Request-Method': 'POST',
    'Access-Control-Request-Headers': 'content-type', 'Access-Control-Request-Private-Network': 'true'
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), '*');
  assert.equal(preflight.headers.get('access-control-allow-private-network'), 'true');
  const html = '<h1>日在无限 第1章</h1><div class="read_chapterDetail"><p>作者：测试</p><p>第一卷</p><p>第一章 开始</p><p>正文一</p></div>';
  const captured = await request('/inbox', 'POST', { url: 'https://www.trxs.cc/tongren/12028/1.html', title: '日在无限 第1章', html }, { Origin: 'https://www.trxs.cc' });
  assert.equal(captured.status, 201);
  assert.equal(captured.headers.get('access-control-allow-origin'), '*');
  const inbox = await (await request('/inbox')).json();
  assert.equal(inbox.length, 1);
  assert.equal(inbox[0].title, '日在无限 第1章');
  assert.ok(inbox[0].size > 0);
  const project = await (await request('/projects', 'POST', { title: '取页测试' })).json();
  const chapterUrl = '/projects/' + project.id + '/chapters';
  const imported = await request(chapterUrl + '/web-import', 'POST', { inboxId: inbox[0].id, authorized: true });
  assert.equal(imported.status, 201);
  assert.equal((await imported.json()).count, 1);
  const chapters = await (await request(chapterUrl)).json();
  assert.equal(chapters[0].title, '第一章 开始');
  assert.equal(chapters[0].content, '正文一');
  assert.equal(chapters[0].source, 'https://www.trxs.cc/tongren/12028/1.html');
  assert.equal((await (await request('/inbox')).json()).length, 0);
  assert.equal((await request(chapterUrl + '/web-import', 'POST', { inboxId: inbox[0].id, authorized: true })).status, 404);
  const second = await (await request('/inbox', 'POST', { url: 'https://example.com/a', html: '<article><p>第一章 甲</p><p>内容</p></article>' })).json();
  assert.equal((await request('/inbox/' + second.id, 'DELETE')).status, 204);
  assert.equal((await request('/inbox/' + second.id, 'DELETE')).status, 404);
  assert.equal((await request('/inbox', 'POST', { url: 'ftp://example.com/a', html: '<p>内容</p>' })).status, 400);
});

test('网页导入整本小说：书签打包多页经收件箱导入', async t => {
  const db = openDatabase(':memory:');
  const server = createServer(createApp({ database: db }));
  const base = await listen(server);
  t.after(async () => { await close(server); db.close(); });
  const json = (url, method = 'GET', body) => fetch(base + '/api' + url, {
    method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined
  });
  const payload = {
    url: 'https://www.trxs.cc/tongren/12028.html',
    title: '整本测试',
    author: '测试作者',
    description: '一段测试简介内容。',
    pages: [
      { url: 'https://www.trxs.cc/tongren/12028/1.html', title: '第一章 开始', html: '<h1>第一章 开始</h1><div class="content"><p>正文一</p></div>' },
      { url: 'https://www.trxs.cc/tongren/12028/2.html', title: '第二章 继续', html: '<h1>第二章 继续</h1><div class="content"><p>正文二</p></div>' }
    ]
  };
  const code = 'gz.' + gzipSync(Buffer.from(JSON.stringify(payload))).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const sent = await fetch(base + '/api/inbox/book', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + code });
  assert.equal(sent.status, 200);
  assert.match(sent.headers.get('content-type'), /text\/html/);
  const sentHtml = await sent.text();
  assert.match(sentHtml, /已发送到墨栈/);
  assert.match(sentHtml, /共 2 章/);
  const inbox = await (await json('/inbox')).json();
  assert.equal(inbox[0].kind, 'book');
  assert.equal(inbox[0].title, '整本测试');
  assert.equal(inbox[0].chapter_count, 2);
  const project = await (await json('/projects', 'POST', { title: '整本导入' })).json();
  const imported = await json('/projects/' + project.id + '/chapters/web-import', 'POST', { inboxId: inbox[0].id, authorized: true });
  assert.equal(imported.status, 201);
  assert.equal((await imported.json()).count, 2);
  const chapters = await (await json('/projects/' + project.id + '/chapters')).json();
  assert.deepEqual(chapters.map(c => c.title), ['第一章 开始', '第二章 继续']);
  assert.equal(chapters[0].content, '正文一');
  assert.equal(chapters[1].content, '正文二');
  assert.equal(chapters[0].source, 'https://www.trxs.cc/tongren/12028.html');
  const after = await (await json('/projects/' + project.id)).json();
  assert.equal(after.author, '测试作者');
  assert.equal(after.description, '一段测试简介内容。');
  assert.equal((await (await json('/inbox')).json()).length, 0);
  const bad = await fetch(base + '/api/inbox/book', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=bad' });
  assert.equal(bad.status, 400);
  assert.match(await bad.text(), /发送失败/);
});

test('项目、章节、清理、导出和删除完整流程', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novel-manager-test-'));
  const db = openDatabase(':memory:');
  const server = createServer(createApp({ database: db, exportDir: dir }));
  const base = await listen(server);
  t.after(async () => { await close(server); db.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  async function request(url, method = 'GET', body) {
    const res = await fetch(base + '/api' + url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    return { status: res.status, body: res.status === 204 ? null : await res.json() };
  }
  const created = await request('/projects', 'POST', { title: '测试小说', author: '作者' });
  assert.equal(created.status, 201);
  const id = created.body.id, chapters = '/projects/' + id + '/chapters';
  assert.equal((await request(chapters + '/import-html', 'POST', { html: '<h1>网页章节</h1><article><p>本地正文</p></article>' })).body.count, 1);
  const imported = (await request(chapters)).body[0];
  assert.equal(imported.content, '本地正文');
  await request(chapters + '/' + imported.id, 'DELETE');
  assert.equal((await request(chapters + '/web-import', 'POST', {})).status, 400);
  assert.equal((await request(chapters + '/import', 'POST', { text: '第一章\n正文\n广告\n第二章\n结尾' })).body.count, 2);
  let list = (await request(chapters)).body;
  assert.equal(list.length, 2);
  assert.equal((await request(chapters + '/reorder', 'POST', { ids: list.map(c => c.id).reverse() })).status, 200);
  assert.equal((await request(chapters + '/clean', 'POST', { options: { adLines: '广告' } })).body.changed, 1);
  list = (await request(chapters)).body;
  assert.equal(list[0].title, '第二章');
  assert.equal(list[1].content, '正文');
  assert.equal((await request(chapters + '/' + list[0].id, 'PUT', { title: '新标题', content: '新正文' })).status, 200);
  const inserted = await request(chapters, 'POST', { title: '插到最前', content: '插入正文', position: 1 });
  assert.equal(inserted.status, 201);
  list = (await request(chapters)).body;
  assert.equal(list[0].title, '插到最前');
  assert.equal(list.length, 3);
  assert.equal((await request(chapters + '/' + inserted.body.id, 'PUT', { title: '插到最前', content: '插入正文', position: 3 })).status, 200);
  list = (await request(chapters)).body;
  assert.equal(list[2].title, '插到最前');
  assert.equal((await request(chapters, 'POST', { title: '越界', content: 'x', position: 9 })).status, 400);
  assert.equal((await request(chapters + '/' + inserted.body.id, 'PUT', { title: '插到最前', content: '插入正文', position: 0 })).status, 400);
  const exported = await fetch(base + '/api/export/' + id);
  assert.equal(exported.status, 200);
  assert.match(exported.headers.get('content-disposition') || '', /^attachment;/);
  assert.match(await exported.text(), /新标题/);
  assert.equal(fs.readdirSync(dir).length, 0);
  const logs = (await request('/projects/' + id + '/logs')).body;
  assert.ok(logs.length >= 5);
  assert.ok(logs.some(l => l.action === '导出 TXT' && l.detail === '导出 3 章'));
  assert.equal((await request('/projects/' + id, 'DELETE')).status, 204);
  assert.equal((await request(chapters)).status, 404);
  assert.equal((await request('/projects')).body.length, 0);
});

test('导出 TXT 带前言简介与 EPUB 元数据', async t => {
  const db = openDatabase(':memory:');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novel-epub-test-'));
  const server = createServer(createApp({ database: db, exportDir: dir }));
  const base = await listen(server);
  t.after(async () => { await close(server); db.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  const request = (url, method = 'GET', body) => fetch(base + '/api' + url, {
    method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined
  });
  const project = await (await request('/projects', 'POST', { title: '封面测试', author: '作者甲', description: '这是一段简介。\n第二段简介。' })).json();
  await request('/projects/' + project.id + '/chapters/import', 'POST', { text: '第一章 开始\n正文一\n第二章 继续\n正文二' });
  const text = await (await request('/export/' + project.id)).text();
  assert.match(text, /封面测试\r\n作者：作者甲\r\n\r\n前言\r\n这是一段简介。\r\n第二段简介。\r\n\r\n第一章 开始/);
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX3sAAAAASUVORK5CYII=';
  await request('/projects/' + project.id + '/cover', 'PUT', { data: png });
  const epub = await request('/export/' + project.id + '/epub');
  assert.equal(epub.status, 200);
  assert.equal(epub.headers.get('content-type'), 'application/epub+zip');
  const buffer = Buffer.from(await epub.arrayBuffer());
  assert.equal(buffer.subarray(30, 38).toString(), 'mimetype');
  assert.equal(buffer.readUInt16LE(8), 0);
  const zip = await JSZip.loadAsync(buffer);
  const names = Object.keys(zip.files);
  for (const name of ['mimetype', 'META-INF/container.xml', 'OEBPS/content.opf', 'OEBPS/toc.ncx', 'OEBPS/cover.png', 'OEBPS/cover.xhtml', 'OEBPS/preface.xhtml', 'OEBPS/chapter-1.xhtml']) {
    assert.ok(names.includes(name), name);
  }
  assert.equal(await zip.file('mimetype').async('string'), 'application/epub+zip');
  const opf = await zip.file('OEBPS/content.opf').async('string');
  assert.match(opf, /<dc:title>封面测试<\/dc:title>/);
  assert.match(opf, /<dc:creator opf:role="aut">作者甲<\/dc:creator>/);
  assert.match(opf, /<dc:description>这是一段简介。/);
  assert.match(opf, /<meta name="cover" content="cover-image"\/>/);
  assert.doesNotMatch(opf, /<itemref idref="cover"/);
  assert.match(opf, /<spine toc="ncx">\s*<itemref idref="preface"\/>/);
  assert.match(await zip.file('OEBPS/preface.xhtml').async('string'), /<p>第二段简介。<\/p>/);
  assert.match(await zip.file('OEBPS/chapter-1.xhtml').async('string'), /<h2>第一章 开始<\/h2>\n<p>正文一<\/p>/);
  const ncx = await zip.file('OEBPS/toc.ncx').async('string');
  assert.match(ncx, /<text>前言<\/text>/);
  assert.doesNotMatch(ncx, /cover\.xhtml/);
  assert.equal(fs.readdirSync(dir).length, 0);
  const exportLogs = await (await request('/projects/' + project.id + '/logs')).json();
  assert.ok(exportLogs.some(l => l.action === '导出 TXT' && l.detail === '导出 2 章'));
  assert.ok(exportLogs.some(l => l.action === '导出 EPUB' && l.detail === '导出 2 章'));
  const plain = await (await request('/projects', 'POST', { title: '无简介' })).json();
  await request('/projects/' + plain.id + '/chapters/import', 'POST', { text: '第一章\n正文' });
  assert.doesNotMatch(await (await request('/export/' + plain.id)).text(), /前言/);
  const plainEpub = await JSZip.loadAsync(Buffer.from(await (await request('/export/' + plain.id + '/epub')).arrayBuffer()));
  assert.ok(!Object.keys(plainEpub.files).some(name => name.includes('cover') || name.includes('preface')));
});

test('封面：书签抓取封面、自动缓存与 EPUB 嵌入', async t => {
  const db = openDatabase(':memory:');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novel-cover-test-'));
  const server = createServer(createApp({ database: db, exportDir: dir }));
  const base = await listen(server);
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==', 'base64');
  const imageServer = createServer((req, res) => {
    if (req.url === '/blocked.jpg') { res.writeHead(403); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
    res.end(jpeg);
  });
  const imageBase = await listen(imageServer);
  t.after(async () => { await close(server); await close(imageServer); db.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  const request = async (url, method = 'GET', body) => {
    const res = await fetch(base + '/api' + url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    return { status: res.status, body: res.status === 204 ? null : await res.json() };
  };
  const project = (await request('/projects', 'POST', { title: '封面项目' })).body;
  assert.equal(Boolean(project.has_local_cover), false);
  const coverInbox = await request('/inbox', 'POST', { url: imageBase + '/cover.jpg', title: '封面图片', kind: 'image', cover: { mime: 'image/jpeg', data: jpeg.toString('base64') } });
  assert.equal(coverInbox.status, 201);
  assert.equal(coverInbox.body.kind, 'image');
  assert.equal((await request('/inbox', 'POST', { url: 'https://example.com/x', kind: 'image' })).status, 400);
  assert.equal((await request('/inbox', 'POST', { url: 'https://example.com/y', kind: 'image', cover: { data: 'not-base64!' } })).status, 400);
  const inbox = (await request('/inbox')).body;
  assert.equal(inbox[0].kind, 'image');
  assert.equal(inbox[0].has_cover, 1);
  const applied = await request('/projects/' + project.id + '/cover/from-inbox', 'POST', { inboxId: coverInbox.body.id });
  assert.equal(applied.status, 200);
  assert.equal(Boolean(applied.body.has_local_cover), true);
  assert.equal((await request('/inbox')).body.length, 0);
  assert.equal((await request('/projects/' + project.id + '/cover/from-inbox', 'POST', { inboxId: coverInbox.body.id })).status, 404);
  const urlCover = await request('/inbox', 'POST', { url: 'https://example.com/page.html', title: '网页封面', html: '<article><p>第一章 甲</p><p>正文</p></article>', coverUrl: imageBase + '/cover.jpg' });
  assert.equal(urlCover.status, 201);
  assert.equal(urlCover.body.has_cover, true);
  assert.equal((await request('/inbox', 'POST', { url: imageBase + '/bad.jpg', title: '图片', kind: 'image', coverUrl: imageBase + '/blocked.jpg' })).status, 400);
  const coverRes = await fetch(base + '/api/projects/' + project.id + '/cover');
  assert.equal(coverRes.headers.get('content-type'), 'image/jpeg');
  assert.ok(Buffer.from(await coverRes.arrayBuffer()).equals(jpeg));

  await request('/projects/' + project.id + '/chapters/import', 'POST', { text: '第一章\n正文' });
  const zip = await JSZip.loadAsync(Buffer.from(await (await fetch(base + '/api/export/' + project.id + '/epub')).arrayBuffer()));
  assert.ok(Object.keys(zip.files).includes('OEBPS/cover.jpg'));
  const opf = await zip.file('OEBPS/content.opf').async('string');
  assert.match(opf, /<meta name="cover" content="cover-image"\/>/);
  assert.match(opf, /<item id="cover-image" href="cover\.jpg" media-type="image\/jpeg"\/>/);
  assert.match(opf, /<reference type="cover" title="封面" href="cover\.xhtml"\/>/);
  assert.ok((await zip.file('OEBPS/cover.jpg').async('nodebuffer')).equals(jpeg));

  const p2 = (await request('/projects', 'POST', { title: '书签带封面' })).body;
  const pageInbox = await request('/inbox', 'POST', { url: 'https://example.com/book/1.html', title: '第一章', html: '<div class="content"><p>第一章 开始</p><p>正文</p></div>', cover: { data: jpeg.toString('base64') } });
  assert.equal((await request('/projects/' + p2.id + '/chapters/web-import', 'POST', { inboxId: pageInbox.body.id, authorized: true })).status, 201);
  assert.equal(Boolean((await request('/projects/' + p2.id)).body.has_local_cover), true);
  const pageInbox2 = await request('/inbox', 'POST', { url: 'https://example.com/book/2.html', title: '第二章', html: '<div class="content"><p>第二章 继续</p><p>正文</p></div>', cover: { data: jpeg.toString('base64') } });
  await request('/projects/' + project.id + '/chapters/web-import', 'POST', { inboxId: pageInbox2.body.id, authorized: true });
  assert.equal((await request('/projects/' + project.id)).body.cover_version, applied.body.cover_version);

  const p3 = (await request('/projects', 'POST', { title: '在线封面' })).body;
  await request('/projects/' + p3.id + '/chapters/import', 'POST', { text: '第一章\n正文' });
  const cached = await request('/projects/' + p3.id + '/cover-url', 'PUT', { url: imageBase + '/cover.jpg' });
  assert.equal(cached.status, 200);
  assert.equal(Boolean(cached.body.has_local_cover), true);
  assert.equal(cached.body.cover_url, null);
  const p4 = (await request('/projects', 'POST', { title: '被拦截封面' })).body;
  await request('/projects/' + p4.id + '/chapters/import', 'POST', { text: '第一章\n正文' });
  const blocked = await request('/projects/' + p4.id + '/cover-url', 'PUT', { url: imageBase + '/blocked.jpg' });
  assert.equal(blocked.status, 200);
  assert.equal(Boolean(blocked.body.has_local_cover), false);
  assert.equal(blocked.body.cover_url, imageBase + '/blocked.jpg');
  const blockedZip = await JSZip.loadAsync(Buffer.from(await (await fetch(base + '/api/export/' + p4.id + '/epub')).arrayBuffer()));
  assert.ok(!Object.keys(blockedZip.files).some(name => name.includes('cover')));
});

test('总阅读记录章节与位置', async t => {
  const db = openDatabase(':memory:');
  const server = createServer(createApp({ database: db }));
  const base = await listen(server);
  t.after(async () => { await close(server); db.close(); });
  const request = (url, method = 'GET', body) => fetch(base + '/api' + url, {
    method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined
  });
  const project = await (await request('/projects', 'POST', { title: '阅读测试' })).json();
  await request('/projects/' + project.id + '/chapters/import', 'POST', { text: '第一章\n甲\n第二章\n乙' });
  const chapters = await (await request('/projects/' + project.id + '/chapters')).json();
  assert.equal(await (await request('/projects/' + project.id + '/reading')).json(), null);
  const saved = await request('/projects/' + project.id + '/reading', 'PUT', { chapterId: chapters[1].id, position: 0.42 });
  assert.equal(saved.status, 200);
  assert.deepEqual(await saved.json(), { chapter_id: chapters[1].id, position: 0.42 });
  let progress = await (await request('/projects/' + project.id + '/reading')).json();
  assert.equal(progress.chapter_id, chapters[1].id);
  assert.equal(progress.position, 0.42);
  await request('/projects/' + project.id + '/reading', 'PUT', { chapterId: chapters[0].id, position: 0 });
  progress = await (await request('/projects/' + project.id + '/reading')).json();
  assert.equal(progress.chapter_id, chapters[0].id);
  assert.equal(progress.position, 0);
  assert.equal((await request('/projects/' + project.id + '/reading', 'PUT', { chapterId: 99999, position: 0.5 })).status, 400);
  assert.equal((await request('/projects/' + project.id + '/reading', 'PUT', { chapterId: chapters[0].id, position: 1.5 })).status, 400);
  await request('/projects/' + project.id, 'DELETE');
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM reading_progress').get().n, 0);
});

test('前端路由回退到单页应用', async t => {
  const db = openDatabase(':memory:');
  const server = createServer(createApp({ database: db }));
  const base = await listen(server);
  t.after(async () => { await close(server); db.close(); });
  for (const route of ['/', '/projects/12', '/projects/12/read', '/changelog']) {
    const res = await fetch(base + route);
    assert.equal(res.status, 200, route);
    assert.match(res.headers.get('content-type'), /text\/html/);
    assert.match(await res.text(), /<main id="main"/);
  }
  assert.equal((await fetch(base + '/api/nope')).status, 404);
  assert.equal((await fetch(base + '/missing.js')).status, 404);
});

test('项目管理：内容变化时间、阅读进度与批量删除', async t => {
  const db = openDatabase(':memory:');
  const server = createServer(createApp({ database: db }));
  const base = await listen(server);
  t.after(async () => { await close(server); db.close(); });
  const request = (url, method = 'GET', body) => fetch(base + '/api' + url, {
    method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined
  });
  const a = await (await request('/projects', 'POST', { title: '项目甲' })).json();
  const b = await (await request('/projects', 'POST', { title: '项目乙' })).json();
  const c = await (await request('/projects', 'POST', { title: '项目丙' })).json();
  assert.ok(a.content_updated_at);
  await request('/projects/' + a.id + '/chapters/import', 'POST', { text: '第一章\n甲\n第二章\n乙\n第三章\n丙' });
  const chapters = await (await request('/projects/' + a.id + '/chapters')).json();
  await request('/projects/' + a.id + '/reading', 'PUT', { chapterId: chapters[1].id, position: 0.5 });
  let list = await (await request('/projects')).json();
  const item = list.find(p => p.id === a.id);
  assert.equal(item.chapter_count, 3);
  assert.equal(item.read_chapter_id, chapters[1].id);
  assert.equal(item.read_chapter_title, '第二章');
  assert.equal(item.read_chapter_index, 2);
  assert.equal(item.read_position, 0.5);
  assert.ok(item.content_updated_at);
  const untouched = list.find(p => p.id === b.id);
  assert.equal(untouched.read_chapter_id, null);
  assert.equal(untouched.content_updated_at, untouched.created_at);
  assert.ok((await (await request('/projects/' + a.id)).json()).content_updated_at);
  assert.equal((await request('/projects/bulk-delete', 'POST', { ids: [] })).status, 400);
  assert.equal((await request('/projects/bulk-delete', 'POST', { ids: [a.id, 99999] })).status, 404);
  const removed = await request('/projects/bulk-delete', 'POST', { ids: [a.id, b.id] });
  assert.equal(removed.status, 200);
  assert.deepEqual(await removed.json(), { count: 2 });
  list = await (await request('/projects')).json();
  assert.deepEqual(list.map(p => p.id), [c.id]);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM chapters').get().n, 0);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM reading_progress').get().n, 0);
});

test('批量管理仅作用于选中章节', async t => {
  const db = openDatabase(':memory:');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novel-bulk-test-'));
  const server = createServer(createApp({ database: db, exportDir: dir }));
  const base = await listen(server);
  t.after(async () => { await close(server); db.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  const post = (url, body) => fetch(base + '/api' + url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  const project = await (await post('/projects', { title: '批量测试' })).json();
  const chapterUrl = '/projects/' + project.id + '/chapters';
  await post(chapterUrl + '/import', { text: '第一章\n广告\n正文一\n第二章\n广告\n正文二\n第三章\n正文三' });
  const list = async () => (await fetch(base + '/api' + chapterUrl)).json();
  const [a, b, c] = await list();
  assert.equal((await post(chapterUrl + '/clean', { ids: [a.id], options: { adLines: '广告' } })).status, 200);
  assert.match((await list())[1].content, /广告/);
  const exported = await post('/export/' + project.id + '/selected', { ids: [c.id, a.id] });
  const text = await exported.text();
  assert.match(text, /第一章/);
  assert.doesNotMatch(text, /第二章/);
  assert.ok(text.indexOf('第一章') < text.indexOf('第三章'));
  assert.equal((await post(chapterUrl + '/bulk-delete', { ids: [] })).status, 400);
  assert.equal((await post(chapterUrl + '/bulk-delete', { ids: [a.id, c.id] })).status, 200);
  assert.deepEqual((await list()).map(x => x.id), [b.id]);
});

test('项目封面上传、读取、替换和移除', async t => {
  const db = openDatabase(':memory:');
  const server = createServer(createApp({ database: db }));
  const base = await listen(server);
  t.after(async () => { await close(server); db.close(); });
  const request = (url, method, body) => fetch(base + '/api' + url, {
    method, headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined
  });
  const project = await (await request('/projects', 'POST', { title: '封面测试' })).json();
  const coverUrl = '/projects/' + project.id + '/cover';
  assert.equal((await request(coverUrl, 'GET')).status, 404);
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX3sAAAAASUVORK5CYII=';
  let imageRequests = 0;
  const imageServer = createServer((_req, res) => {
    imageRequests++;
    res.writeHead(200, { 'Content-Type': 'image/png' });
    res.end(Buffer.from(png, 'base64'));
  });
  const imageUrl = await listen(imageServer);
  t.after(() => close(imageServer));
  const updated = await (await request(coverUrl, 'PUT', { data: png })).json();
  assert.equal(updated.has_cover, 1);
  const image = await request(coverUrl, 'GET');
  assert.equal(image.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), Buffer.from(png, 'base64'));
  assert.equal((await request(coverUrl, 'PUT', { data: 'bm90IGFuIGltYWdl' })).status, 400);
  const replaced = await (await request(coverUrl, 'PUT', { data: png })).json();
  assert.ok(replaced.cover_version > updated.cover_version);
  const remote = await request('/projects/' + project.id + '/cover-url', 'PUT', { url: imageUrl });
  assert.equal(remote.status, 200);
  const cached = await remote.json();
  assert.equal(cached.has_cover, 1);
  assert.equal(cached.has_local_cover, 1);
  assert.equal(cached.cover_url, null);
  assert.equal(imageRequests, 1);
  const cachedImage = await request(coverUrl, 'GET');
  assert.equal(cachedImage.status, 200);
  assert.deepEqual(Buffer.from(await cachedImage.arrayBuffer()), Buffer.from(png, 'base64'));
  const removed = await (await request(coverUrl, 'DELETE')).json();
  assert.equal(removed.has_cover, 0);
  assert.equal((await request(coverUrl, 'GET')).status, 404);
});

test('手机同步：局域网导出链接与二维码', async t => {
  const db = openDatabase(':memory:');
  const server = createServer(createApp({ database: db }));
  const base = await listen(server);
  t.after(async () => { await close(server); db.close(); });
  const request = (url, method = 'GET', body) => fetch(base + '/api' + url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const project = await (await request('/projects', 'POST', { title: '同步测试' })).json();
  const share = await (await request('/share/' + project.id)).json();
  assert.ok(share.links.length >= 1);
  const link = share.links[0];
  assert.match(link.txt, /\/api\/export\/\d+\/.+\.txt$/);
  assert.match(link.epub, /\/api\/export\/\d+\/.+\.epub$/);
  assert.ok(decodeURIComponent(link.txt).includes('同步测试.txt'));
  assert.equal((await request('/export/' + project.id)).status, 400);
  await request('/projects/' + project.id + '/chapters/import', 'POST', { text: '第一章\n正文' });
  const txt = await fetch(base + new URL(link.txt).pathname);
  assert.equal(txt.status, 200);
  assert.match(txt.headers.get('content-type'), /text\/plain/);
  assert.match(await txt.text(), /正文/);
  const epub = await fetch(base + new URL(link.epub).pathname);
  assert.equal(epub.status, 200);
  assert.equal(epub.headers.get('content-type'), 'application/epub+zip');
  assert.equal((await fetch(base + '/api/export/' + project.id + '/unknown.json')).status, 404);
  const qr = await fetch(base + link.txtQr);
  assert.equal(qr.status, 200);
  assert.match(qr.headers.get('content-type'), /image\/svg\+xml/);
  assert.match(await qr.text(), /<svg/);
  const epubQr = await fetch(base + link.epubQr);
  assert.equal(epubQr.status, 200);
  assert.equal((await request('/share/999')).status, 404);
});
