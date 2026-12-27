const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('工作台渲染与章节表单调用正确接口', async () => {
  const elements = new Map(), events = {};
  function element(selector) {
    if (!elements.has(selector)) elements.set(selector, {
      innerHTML: '', textContent: '', dataset: {}, open: false,
      classList: { toggle() {}, add() {}, remove() {} },
      setAttribute() {}, getAttribute() { return null; }, addEventListener() {},
      showModal() { this.open = true; }, close() { this.open = false; }
    });
    return elements.get(selector);
  }
  const calls = [];
  const project = { id: 1, title: '测试小说', author: '', description: '' };
  const document = {
    querySelector: element, querySelectorAll: () => [],
    addEventListener: (name, fn) => { events[name] = fn; }
  };
  const context = vm.createContext({
    document, window: { addEventListener() {}, dispatchEvent() {} }, setTimeout: () => 0, clearTimeout() {},
    FormData: class { constructor(data) { this.data = data; } [Symbol.iterator]() { return Object.entries(this.data)[Symbol.iterator](); } },
    fetch: async (url, options) => {
      calls.push({ url, ...options });
      let result = [];
      if (url === '/api/projects/1') result = project;
      if (url === '/api/projects') result = [{ ...project, chapter_count: 0, word_count: 0 }];
      if (options.method === 'POST') result = { id: 2 };
      return { ok: true, status: url.endsWith('/activity') ? 204 : 200, json: async () => result };
    }
  });
  const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'app.js'), 'utf8');
  vm.runInContext(source, context);
  const formatTime = value => vm.runInContext('fmtTime(' + JSON.stringify(value) + ')', context);
  assert.equal(formatTime('2026-12-27 01:30:00'), formatTime('2026-12-27T09:30:00+08:00'));
  assert.equal(formatTime('2026-12-27 01:30:00.123'), formatTime('2026-12-27T01:30:00.123Z'));
  context.localStorage = { getItem: () => JSON.stringify({ appearance: { fontSize: 99, lineHeight: 2.2, width: 900, font: 'serif', palette: 'sepia', indent: false } }) };
  const appearance = vm.runInContext('readerSettings().appearance', context);
  assert.equal(appearance.fontSize, 28);
  assert.equal(appearance.lineHeight, 2.2);
  assert.equal(appearance.width, 900);
  assert.equal(appearance.indent, false);
  assert.match(vm.runInContext('appearanceControls(readerSettings().appearance)', context), /value="sepia" selected/);
  await vm.runInContext('goHome()', context);
  assert.match(element('#main').innerHTML, /小说整理工作台/);
  await vm.runInContext('openProject(1)', context);
  assert.match(element('#main').innerHTML, /章节管理/);
  assert.match(element('#main').innerHTML, /data-action="reader"/);
  vm.runInContext("state.chapters = [{id: 1, title: '第一章', content: ''}, {id: 2, title: '第二章', content: ''}]; state.search = '第一';", context);
  const rowHtml = vm.runInContext('chapterRows()', context);
  assert.match(rowHtml, /data-chapter-row="1"/);
  assert.match(rowHtml, /data-drag-handle/);
  assert.match(rowHtml, /data-chapter-number="1"[^>]*value="1"|value="1"[^>]*data-chapter-number="1"/);
  assert.doesNotMatch(rowHtml, /data-action="move-up"/);
  events.change({ target: { id: 'selectAll', checked: true, dataset: {} } });
  assert.equal(vm.runInContext('selected.size', context), 1);
  assert.equal(vm.runInContext('selected.has(1) && !selected.has(2)', context), true);
  vm.runInContext('chapterForm()', context);
  assert.equal(element('#dialog').open, true);
  assert.match(element('#dialogBody').innerHTML, /name="position"[^>]*type="number"/);
  vm.runInContext("toast('图片下载失败')", context);
  assert.equal(element('#dialogError').textContent, '图片下载失败');
  assert.equal(element('#dialogError').hidden, false);
  await vm.runInContext("submitHandler(new FormData({title:'第一章', content:'正文', position:'1'}))", context);
  const post = calls.find(c => c.method === 'POST' && c.url === '/api/projects/1/chapters');
  assert.equal(post.url, '/api/projects/1/chapters');
  assert.deepEqual(JSON.parse(post.body), { title: '第一章', content: '正文', position: 1 });
  for (const form of ['importForm()', 'webForm()', 'cleanForm()']) {
    vm.runInContext(form, context);
    assert.ok(element('#dialogBody').innerHTML.includes('modalForm'));
  }
  vm.runInContext('webForm()', context);
  assert.match(element('#dialogBody').innerHTML, /class="warn-text"[^>]*>[^<]*「刷新列表」/);
  vm.runInContext("state.chapters = [{ id: 1, title: '第一章', content: '甲' }, { id: 2, title: '第二章', content: '乙' }]; readChapter(1);", context);
  assert.match(element('#dialogBody').innerHTML, /下一章/);
  assert.doesNotMatch(element('#dialogBody').innerHTML, /上一章/);
  vm.runInContext('readChapter(2)', context);
  assert.match(element('#dialogBody').innerHTML, /上一章/);
  assert.doesNotMatch(element('#dialogBody').innerHTML, /下一章/);
  vm.runInContext("state.chapters = [{ id: 1, title: '唯一章', content: '甲' }]; readChapter(1);", context);
  assert.doesNotMatch(element('#dialogBody').innerHTML, /上一章|下一章/);
  vm.runInContext('projectForm()', context);
  assert.match(element('#dialogBody').innerHTML, /class="req"/);
  assert.match(element('#dialogBody').innerHTML, /required-note/);
  vm.runInContext("projectForm(true, { id: 1, title: '封面书', has_cover: 1, cover_version: 2, cover_url: null })", context);
  assert.match(element('#dialogBody').innerHTML, /data-action="remove-cover-preview"/);
  assert.doesNotMatch(element('#dialogBody').innerHTML, /name="removeCover"/);
  assert.equal(vm.runInContext("JSON.stringify(parseRoute('/projects/3'))", context), '{"view":"project","id":3}');
  assert.equal(vm.runInContext("JSON.stringify(parseRoute('/projects/3/read'))", context), '{"view":"project","id":3,"read":true}');
  assert.equal(vm.runInContext("parseRoute('/changelog').view", context), 'changelog');
  assert.equal(vm.runInContext("parseRoute('/').view", context), 'home');
  vm.runInContext('openChangelog()', context);
  assert.match(element('#main').innerHTML, /版本更新/);
  assert.match(element('#main').innerHTML, /V1\.2\.0/);
  assert.match(element('#main').innerHTML, /V1\.1\.0/);
  assert.match(element('#main').innerHTML, /V1\.0\.0/);
  assert.match(element('#main').innerHTML, /version-cat added/);
  assert.match(element('#main').innerHTML, /version-cat improved/);
  assert.match(element('#main').innerHTML, /version-cat fixed/);
  await vm.runInContext('goHome()', context);
  assert.match(element('#main').innerHTML, /data-action="toggle-manage"/);
  assert.doesNotMatch(element('#main').innerHTML, /data-project-check/);
  vm.runInContext("state.projects[0].chapter_count = 2; renderHome(); renderSidebar();", context);
  assert.match(element('#main').innerHTML, /最近更新/);
  assert.doesNotMatch(element('#main').innerHTML, /最近操作/);
  assert.match(element('#main').innerHTML, /data-action="open-project-reader"/);
  assert.match(element('#main').innerHTML, /点击编辑/);
  assert.match(element('#sideProjects').innerHTML, /data-action="open-project-reader"/);
  vm.runInContext("state.manage = true; renderHome();", context);
  assert.match(element('#main').innerHTML, /data-project-check="1"/);
  assert.match(element('#main').innerHTML, /data-action="edit-project-manage"/);
  assert.match(element('#main').innerHTML, /data-action="projects-delete"/);
  vm.runInContext('themeForm()', context);
  assert.match(element('#dialogBody').innerHTML, /data-action="pick-accent" data-accent="green"/);
  assert.match(element('#dialogBody').innerHTML, /data-action="pick-mode" data-mode="dark"/);
  vm.runInContext("state.inbox = [{ id: 9, url: 'https://x/cover.jpg', title: '封面图片', kind: 'image', size: 0, has_cover: 1 }, { id: 10, url: 'https://x/1.html', title: '第一章', size: 2048 }];", context);
  assert.match(vm.runInContext('inboxRows()', context), /data-action="inbox-cover" data-id="9"/);
  assert.match(vm.runInContext('inboxRows()', context), /data-action="inbox-import" data-id="10"/);
  assert.match(vm.runInContext('bookmarkletCode()', context), /contentType/);
  assert.match(vm.runInContext('bookmarkletCode()', context), /kind:'image'/);
  assert.match(vm.runInContext('bookmarkletCode()', context), /\/inbox-receive\.html#/);
  assert.match(vm.runInContext('bookmarkletCode()', context), /CompressionStream/);
  assert.match(vm.runInContext('bookmarkletCode()', context), /\/api\/inbox\/book/);
  assert.match(vm.runInContext('bookmarkletCode()', context), /下一\[章节页回话\]/);
  vm.runInContext("state.inbox.push({ id: 11, url: 'https://x/book', title: '整本小说', kind: 'book', chapter_count: 12, size: 9000 });", context);
  assert.match(vm.runInContext('inboxRows()', context), /整本 · 12 章/);
  assert.match(vm.runInContext('bookmarkletCode()', context), /gb18030/);
  vm.runInContext("state.chapters = Array.from({ length: 60 }, (_, i) => ({ id: i + 1, title: '第' + (i + 1) + '章', content: '' })); state.search = ''; state.page = 1;", context);
  assert.equal((vm.runInContext('chapterRows()', context).match(/data-chapter-row=/g) || []).length, 50);
  assert.match(vm.runInContext('chapterPager()', context), /第 1 \/ 2 页/);
  assert.match(vm.runInContext('chapterPager()', context), /data-action="page-next"/);
  vm.runInContext('state.page = 2;', context);
  assert.equal((vm.runInContext('chapterRows()', context).match(/data-chapter-row=/g) || []).length, 10);
  assert.match(vm.runInContext('chapterPager()', context), /第 2 \/ 2 页/);
  vm.runInContext("state.search = '第1';", context);
  assert.match(vm.runInContext('chapterPager()', context) + vm.runInContext('chapterRows()', context), /第1章/);
  await vm.runInContext('openProject(1)', context);
  vm.runInContext("state.chapters = [{id: 1, title: '第一章', content: ''}]; state.project.has_local_cover = false; exportForm();", context);
  assert.match(element('#dialogBody').innerHTML, /没有本地封面/);
  vm.runInContext('state.project.has_local_cover = true; exportForm();', context);
  assert.doesNotMatch(element('#dialogBody').innerHTML, /没有本地封面/);
  assert.ok(events.click && events.submit);
});
