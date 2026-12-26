const paths = {
  grid: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  book: '<path d="M4 5c3-1 6-.5 8 2 2-2.5 5-3 8-2v14c-3-1-6-.5-8 2-2-2.5-5-3-8-2zM12 7v14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  file: '<path d="M6 3h8l5 5v13H6zM14 3v6h5M9 13h7M9 17h7"/>',
  edit: '<path d="m4 20 4-1 12-12-3-3L5 16zM14 7l3 3"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  clean: '<path d="m4 20 11-11 4 4L8 24M13 11l-3-3 6-6 6 6-5 5M3 6h4M5 4v4"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
  folder: '<path d="M3 6h7l2 3h9v11H3z"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5"/>',
  link: '<path d="m9 15 6-6M8 16l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0M16 8l2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0" transform="translate(1 0) scale(.9 1)"/>',
  trash: '<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/>',
  palette: '<path d="M12 3a9 9 0 0 0 0 18c1.4 0 2.2-.9 2.2-2 0-.9-.6-1.4-.6-2.2 0-1 .8-1.8 2-1.8H17a4 4 0 0 0 4-4c0-4.2-4-8-9-8z"/><circle cx="8" cy="11" r="1.1"/><circle cx="12" cy="8" r="1.1"/><circle cx="16" cy="11" r="1.1"/>'
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ''}</svg>`;
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const $ = selector => document.querySelector(selector);
const state = { view: 'home', manage: false, projects: [], project: null, chapters: [], logs: [], inbox: [], reading: null, tab: 'chapters', search: '' };
const selected = new Set();
const projectSelected = new Set();
const VERSION_SECTIONS = [['added', '新增'], ['improved', '优化'], ['fixed', '修复']];
const VERSIONS = [
  {
    version: '1.2.0', date: '2026-12-27', title: '主题外观与书库整合',
    added: [
      '新增外观设置：6 种主题色（松绿、靛蓝、暮紫、暖橙、玫瑰、湖蓝），以及浅色、深色、跟随系统三种显示模式',
      '版本更新入口移至右上角，更新说明按“新增 / 优化 / 修复”分类展示'
    ],
    improved: [
      '项目管理并入小说书库：在书库页点“批量管理”即可编辑项目信息、单个删除或勾选多个批量删除',
      '阅读界面、弹窗、侧栏、表单等全部跟随主题色与深色模式配色'
    ],
    fixed: []
  },
  {
    version: '1.1.1', date: '2026-12-27', title: 'EPUB 封面修复',
    added: [
      '网页导入书签支持抓取封面：在封面图片页点书签可把图片发送到墨栈并「设为封面」，带封面的页面导入时自动写入封面'
    ],
    improved: [
      '网络封面直链在服务器可下载时自动缓存为本地封面；下载时伪装浏览器请求头并按文件头识别图片类型',
      '上传 WebP 封面时自动转为 JPEG（阅读的 EPUB 解析只认 JPG/PNG/GIF）',
      '导出弹窗在没有本地封面时给出提示'
    ],
    fixed: [
      '修复 EPUB 导出后阅读软件不显示封面的问题：EPUB 同时写入 meta cover 与 guide 封面引用'
    ]
  },
  {
    version: '1.1.0', date: '2026-12-27', title: '项目管理与体验增强',
    added: [
      '新增“版本更新”页面，集中展示每个版本的更新内容',
      '新增项目管理：查看全部项目，编辑项目信息，支持单个删除与多选批量删除',
      '小说书库卡片与项目页新增“最近内容变化时间”和“阅读进度”展示'
    ],
    improved: [
      '弹窗必填项标注：必填字段带红色 * 提示，底部注明“带 * 的为必填项”，填写前即可识别'
    ],
    fixed: [
      '修复自动阅读低速抖动问题，支持按住空格暂停、松开继续，阅读位置记录更精确'
    ]
  },
  {
    version: '1.0.0', date: '2026-12-27', title: '首个版本',
    added: [
      '小说书库：新建、编辑、删除小说项目，支持上传本地封面（5 MB 以内）或填写网络封面直链',
      '本地导入：选择 HTML/TXT 文件或粘贴文本，多文件按文件名排序并合并跨页章节，自动识别格式与编码',
      '网页导入：书签取页发送到待导入收件箱，或对无验证站点直接由服务端抓取',
      '通用正文解析：按正文密度定位正文、过滤导航与广告噪声，识别“第X章”“楔子”“番外”“Chapter N”等标题并忽略卷名',
      '章节管理：新增、编辑、阅读、删除、搜索，批量清理广告行/空行/去重，拖动排序与输入序号排序',
      '连续阅读：虚拟列表只渲染可视区域，左侧目录跳转高亮，右侧设置自动阅读开关与速度，自动记录当前章节和章内位置',
      '导出：TXT（开头带前言简介）与 EPUB（写入封面、书名、作者、简介元数据），支持导出选中章节',
      '处理记录日志、SQLite 本地存储与自动化测试'
    ],
    improved: [],
    fixed: []
  }
];
const ACCENTS = {
  green: { name: '松绿' }, blue: { name: '靛蓝' }, purple: { name: '暮紫' },
  orange: { name: '暖橙' }, rose: { name: '玫瑰' }, cyan: { name: '湖蓝' }
};
function themeSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem('novel-theme') || '{}');
    return { accent: ACCENTS[saved.accent] ? saved.accent : 'green', mode: ['light', 'dark', 'system'].includes(saved.mode) ? saved.mode : 'light' };
  } catch { return { accent: 'green', mode: 'light' }; }
}
function applyTheme(settings) {
  const body = typeof document !== 'undefined' ? document.body : null;
  if (!body) return;
  const dark = settings.mode === 'dark' || (settings.mode === 'system' && typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  body.dataset.accent = settings.accent;
  body.dataset.mode = dark ? 'dark' : 'light';
}
function saveTheme(settings) {
  try { localStorage.setItem('novel-theme', JSON.stringify(settings)); } catch {}
  applyTheme(settings);
}
applyTheme(themeSettings());
if (typeof window !== 'undefined' && window.matchMedia) {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { if (themeSettings().mode === 'system') applyTheme(themeSettings()); });
}
const dialog = $('#dialog');
let submitHandler, toastTimer;
document.addEventListener('error', event => {
  if (event.target.matches?.('img[data-cover-image]')) event.target.remove();
}, true);

document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
document.querySelectorAll('[data-version-label]').forEach(el => { el.textContent = 'V' + VERSIONS[0].version; });
function fmtTime(value) {
  if (!value) return '暂无';
  const date = new Date(String(value).replace(' ', 'T') + 'Z');
  if (Number.isNaN(date.getTime())) return String(value);
  const pad = n => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function progressText(p) {
  if (!p.read_chapter_id || !p.chapter_count) return '未开始阅读';
  const index = p.read_chapter_index || 1;
  const percent = Math.min(100, Math.round(((index - 1 + (p.read_position || 0)) / p.chapter_count) * 100));
  return `第 ${index} / ${p.chapter_count} 章 · ${percent}%`;
}
function projectReadingText(chapters, reading) {
  if (!reading || !chapters.length) return '未开始阅读';
  const index = chapters.findIndex(c => c.id === reading.chapter_id);
  if (index < 0) return '未开始阅读';
  const percent = Math.min(100, Math.round(((index + (reading.position || 0)) / chapters.length) * 100));
  return `第 ${index + 1} / ${chapters.length} 章 · ${percent}%`;
}
async function api(path, method = 'GET', body) {
  const response = await fetch('/api' + path, { method, headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!response.ok) {
    let message = '请求失败';
    try { message = (await response.json()).error || message; } catch {}
    throw new Error(message);
  }
  return response.status === 204 ? null : response.json();
}
function toast(message) {
  if (dialog.open) {
    const error = $('#dialogError');
    if (error) {
      error.textContent = message;
      error.hidden = false;
      error.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
      return;
    }
  }
  const el = $('#toast'); el.textContent = message; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}
function btn(label, action, name, cls = 'btn-soft', extra = '') {
  return `<button type="button" class="${cls}" data-action="${action}" ${extra}>${name ? icon(name) : ''}${label}</button>`;
}
function modal(title, content, submitLabel, handler, wide = false) {
  clearTimeout(toastTimer);
  $('#toast').classList.remove('show');
  dialog.classList.toggle('wide', wide);
  const hasRequired = content.includes('class="req"');
  $('#dialogBody').innerHTML = `<form id="modalForm"><div class="dialog-head"><h2 id="dialogTitle">${esc(title)}</h2><button type="button" class="dialog-close" data-action="close" aria-label="关闭">${icon('close')}</button></div>
    <div class="dialog-content">${content}</div><div class="dialog-error" id="dialogError" role="alert" hidden></div><div class="dialog-actions">${hasRequired ? '<span class="subtle required-note">带 <em class="req">*</em> 的为必填项</span>' : ''}${btn('关闭', 'close', '', 'btn-soft')}
    ${submitLabel ? `<button class="btn-main" type="submit">${esc(submitLabel)}</button>` : ''}</div></form>`;
  submitHandler = handler;
  if (!dialog.open) dialog.showModal();
}
function input(name, label, value = '', opts = '') {
  const required = /\brequired\b/.test(opts);
  return `<div class="field"><label class="form-label" for="f-${name}">${label}${required ? '<em class="req" title="必填">*</em>' : ''}</label><input class="form-control" id="f-${name}" name="${name}" value="${esc(value)}" ${opts}></div>`;
}
function area(name, label, value = '', opts = '') {
  const required = /\brequired\b/.test(opts);
  return `<div class="field"><label class="form-label" for="f-${name}">${label}${required ? '<em class="req" title="必填">*</em>' : ''}</label><textarea class="form-control" id="f-${name}" name="${name}" ${opts.includes('rows=') ? '' : 'rows="5"'} ${opts}>${esc(value)}</textarea></div>`;
}
document.addEventListener('submit', async event => {
  if (event.target.id !== 'modalForm') return;
  event.preventDefault();
  if (!submitHandler) return;
  const button = event.target.querySelector('[type=submit]');
  const errorBox = $('#dialogError');
  if (errorBox) { errorBox.hidden = true; errorBox.textContent = ''; }
  if (button) button.disabled = true;
  try { await submitHandler(new FormData(event.target)); }
  catch (error) { toast(error.message); }
  finally { if (button) button.disabled = false; }
});
async function refreshProjects() { state.projects = await api('/projects'); renderSidebar(); }
function renderSidebar() {
  $('#homeLink').classList.toggle('active', state.view === 'home' && !state.project);
  $('#changelogLink')?.classList.toggle('active', state.view === 'changelog');
  $('#sideProjects').innerHTML = state.projects.length ? state.projects.map(p =>
    `<button class="side-project ${state.project?.id === p.id ? 'active' : ''}" data-action="open-project" data-id="${p.id}">${icon('book')}<span>${esc(p.title)}</span></button>`).join('') : '<div class="side-empty">暂无项目</div>';
}
const art = `<svg class="hero-art" viewBox="0 0 320 225" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <g fill="none" stroke="#c9e2a7" opacity=".18"><circle cx="235" cy="112" r="86"/><circle cx="235" cy="112" r="111"/><circle cx="235" cy="112" r="136"/></g>
  <g transform="translate(42 34) rotate(-9 120 80)" stroke-linejoin="round">
  <path d="M31 135 164 153 231 118 97 103z" fill="#91ad73" stroke="#b7d18f" stroke-width="2"/>
  <path d="M31 135v16l133 19 67-36v-16l-67 35z" fill="#4c7756" stroke="#a9c389" stroke-width="2"/>
  <path d="m40 126 125 17 55-29-125-16z" fill="#b7c98c" stroke="#d2dfad" stroke-width="2"/>
  <path d="M40 126v-16l125 17 55-28v15l-55 29z" fill="#748e5e" stroke="#c6d79d" stroke-width="2"/>
  <path d="m45 104 119 17 49-29-119-15z" fill="#d5dfae" stroke="#ecedc2" stroke-width="2"/>
  <path d="M45 104V87l119 18 49-29v16l-49 29z" fill="#a9bc80" stroke="#d7e1aa" stroke-width="2"/>
  <path d="M45 87 92 58l121 18-49 29z" fill="#c9d79d" stroke="#e2eab7" stroke-width="2"/>
  <path d="m73 86 84 12 35-20-84-12z" fill="none" stroke="#829a63" stroke-width="2"/>
  <path d="m112 72 11 2-37 24v14l-11-2V96z" fill="#68895e"/>
  </g><g fill="#d5e6a9" opacity=".8"><path d="m270 39 3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><circle cx="281" cy="151" r="3"/><circle cx="202" cy="27" r="2"/></g></svg>`;
function stat(name, value, glyph) {
  return `<div class="stat"><span class="stat-icon">${icon(glyph)}</span><div><strong>${value}</strong><small>${name}</small></div></div>`;
}
function coverVisual(p, extra = '') {
  const hue = [...p.title].reduce((n, ch) => (n * 31 + ch.codePointAt(0)) % 360, 120);
  const source = p.cover_url || (p.has_cover ? `/api/projects/${p.id}/cover?v=${p.cover_version}` : '');
  return `<div class="book-cover ${extra}" style="--cover-hue:${hue}"><div class="cover-placeholder">${icon('book')}<span>${esc(p.title)}</span></div>
    ${source ? `<img src="${esc(source)}" alt="" data-cover-image>` : ''}</div>`;
}
function convertWebpCover(file) {
  return new Promise(resolve => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
        canvas.getContext('2d').drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]);
      } catch { resolve(null); } finally { URL.revokeObjectURL(url); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
}
async function readCoverFile(file) {
  if (!file) return null;
  if (file.size > 5 * 1024 * 1024) throw new Error('封面不能超过 5 MB');
  if (file.type === 'image/webp') {
    const data = await convertWebpCover(file);
    if (data) return data;
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('封面读取失败'));
    reader.readAsDataURL(file);
  });
}
let coverPreviewUrl;
document.addEventListener('change', event => {
  if (event.target.id !== 'coverFile') return;
  if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
  const file = event.target.files[0], preview = $('#coverPreview');
  if (!file || !file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
    preview.innerHTML = ''; if (file) toast('请选择 5 MB 以内的图片'); return;
  }
  coverPreviewUrl = URL.createObjectURL(file);
  const image = document.createElement('img'); image.src = coverPreviewUrl; image.alt = '封面预览';
  preview.replaceChildren(image);
});
function projectCard(p) {
  const info = `<div class="card-meta"><span>${p.chapter_count} 章</span><span>${p.word_count.toLocaleString('zh-CN')} 字符</span></div><div class="card-info"><span title="最近一次内容变化">${icon('clock')}最近变化 ${fmtTime(p.content_updated_at)}</span><span title="阅读进度">${icon('book')}${progressText(p)}</span></div>`;
  if (!state.manage) {
    return `<button class="project-card" data-action="open-project" data-id="${p.id}"><div class="card-book">${coverVisual(p)}<div class="row-title"><h3>${esc(p.title)}</h3><p class="subtle">${esc(p.author || '未填写作者')}</p></div></div>${info}</button>`;
  }
  return `<div class="project-card manage ${projectSelected.has(p.id) ? 'selected' : ''}" data-project-row="${p.id}">
    <label class="manage-check"><input class="form-check-input" type="checkbox" data-project-check="${p.id}" aria-label="选择 ${esc(p.title)}" ${projectSelected.has(p.id) ? 'checked' : ''}></label>
    <div class="card-book">${coverVisual(p)}<div class="row-title"><h3>${esc(p.title)}</h3><p class="subtle">${esc(p.author || '未填写作者')}</p></div></div>${info}
    <div class="row-actions card-actions">${btn('打开', 'open-project', '', 'mini', `data-id="${p.id}"`)}${btn('编辑', 'edit-project-manage', '', 'mini', `data-id="${p.id}"`)}${btn('删除', 'delete-project-manage', 'trash', 'mini', `data-id="${p.id}"`)}</div></div>`;
}
function manageBar() {
  const projects = state.projects, count = projectSelected.size;
  const all = projects.length > 0 && projects.every(p => projectSelected.has(p.id));
  const disabled = count ? '' : 'disabled';
  return `<div class="panel manage-panel"><div class="bulk-bar">
    <label class="select-all"><input class="form-check-input" type="checkbox" id="projectSelectAll" ${all ? 'checked' : ''} ${projects.length ? '' : 'disabled'}> 全选</label>
    <span class="subtle" id="projectSelectedCount" aria-live="polite">已选 ${count} 项</span>
    <div class="actions">${btn('清空选择', 'project-clear', '', 'mini', disabled)}${btn('删除选中', 'projects-delete', 'trash', 'mini', disabled)}</div></div></div>`;
}
function renderHome() {
  $('#crumb').textContent = '小说书库';
  const count = state.projects.reduce((sum, p) => sum + p.chapter_count, 0);
  const words = state.projects.reduce((sum, p) => sum + p.word_count, 0);
  const headActions = (state.projects.length ? btn(state.manage ? '完成管理' : '批量管理', 'toggle-manage', state.manage ? '' : 'edit', 'btn-soft') : '') + btn('新建项目', 'new-project', 'plus', 'btn-main');
  $('#main').innerHTML = `<section class="hero">${art}<div class="hero-copy"><div class="eyebrow">Novel workspace</div><h1>小说整理工作台</h1><p>可通过爬虫获取在线小说，或导入本地小说，集中管理小说项目，整理章节与文本，轻松导出完整作品。</p></div></section>
    <div class="stats">${stat('小说项目', state.projects.length, 'book')}${stat('章节总数', count, 'file')}${stat('正文字符', words.toLocaleString('zh-CN'), 'layers')}</div>
    <div class="section-head"><div><h2>我的小说</h2><p class="subtle">${state.manage ? '勾选多个项目可批量删除，也可编辑项目信息' : '选择项目继续整理'}</p></div><div class="actions">${headActions}</div></div>
    ${state.projects.length ? (state.manage ? manageBar() : '') + `<div class="project-grid">${state.projects.map(projectCard).join('')}</div>` :
    `<div class="empty-state"><div class="empty-icon">${icon('folder')}</div><h3>书库还没有小说</h3><p class="subtle">创建第一个项目，然后导入或编写章节。</p>${btn('创建第一个项目', 'new-project', 'plus', 'btn-main')}</div>`}`;
}
async function goHome() {
  selected.clear(); projectSelected.clear();
  state.view = 'home'; state.manage = false; state.project = null; state.reading = null; state.tab = 'chapters'; state.search = '';
  await refreshProjects(); renderHome(); $('#sidebar').classList.remove('open');
}
async function openProject(id) {
  selected.clear();
  const [project, chapters, logs, reading] = await Promise.all([api('/projects/' + id), api('/projects/' + id + '/chapters'), api('/projects/' + id + '/logs'), api('/projects/' + id + '/reading')]);
  state.view = 'project'; state.manage = false; state.project = project; state.chapters = chapters; state.logs = logs; state.reading = reading; state.tab = 'chapters'; state.search = '';
  await refreshProjects(); renderProject(); $('#sidebar').classList.remove('open');
}
async function reloadProject() {
  const id = state.project.id;
  const [chapters, logs] = await Promise.all([api('/projects/' + id + '/chapters'), api('/projects/' + id + '/logs')]);
  state.chapters = chapters; state.logs = logs;
  const existing = new Set(chapters.map(c => c.id));
  for (const id of selected) if (!existing.has(id)) selected.delete(id);
  await refreshProjects(); renderProject();
}
function visibleChapters() {
  const query = state.search.trim().toLowerCase();
  return state.chapters.filter(c => c.title.toLowerCase().includes(query));
}
function selectionBar() {
  const rows = visibleChapters(), count = selected.size;
  const all = rows.length > 0 && rows.every(c => selected.has(c.id));
  const disabled = count ? '' : 'disabled';
  return `<label class="select-all"><input class="form-check-input" type="checkbox" id="selectAll" ${all ? 'checked' : ''} ${rows.length ? '' : 'disabled'}> 全选当前列表</label>
    <span class="subtle" id="selectedCount" aria-live="polite">已选 ${count} 章</span><div class="actions">
    ${btn('清空选择', 'clear-selection', '', 'mini', disabled)}
    ${btn('清理选中', 'clean-selected', 'clean', 'mini', disabled)}
    ${btn('导出选中', 'export-selected', 'download', 'mini', disabled)}
    ${btn('删除选中', 'delete-selected', 'trash', 'mini', disabled)}</div>`;
}
function syncSelection() {
  if (state.tab !== 'chapters' || !state.project) return;
  const rows = visibleChapters(), count = rows.filter(c => selected.has(c.id)).length;
  $('#selectedCount').textContent = `已选 ${selected.size} 章`;
  $('#selectAll').checked = rows.length > 0 && count === rows.length;
  $('#selectAll').disabled = rows.length === 0;
  $('#selectAll').indeterminate = count > 0 && count < rows.length;
  document.querySelectorAll('#bulkBar [data-action]').forEach(el => { el.disabled = selected.size === 0; });
  document.querySelectorAll('[data-chapter-check]').forEach(el => { el.checked = selected.has(Number(el.dataset.chapterCheck)); });
}
function chapterRows() {
  const query = state.search.trim().toLowerCase();
  const rows = visibleChapters();
  return rows.length ? rows.map(c => {
    const i = state.chapters.indexOf(c);
    return `<div class="chapter-row" data-chapter-row="${c.id}"><span class="drag-handle" data-drag-handle title="按住拖动排序" aria-hidden="true">${icon('grip')}</span><input class="form-check-input chapter-check" type="checkbox" data-chapter-check="${c.id}" aria-label="选择 ${esc(c.title)}" ${selected.has(c.id) ? 'checked' : ''}><input class="chapter-number" type="number" min="1" max="${state.chapters.length}" value="${i + 1}" data-chapter-number="${c.id}" aria-label="${esc(c.title)} 的序号" title="输入序号后回车排序"><div class="row-title"><strong>${esc(c.title)}</strong><span class="subtle">${c.content.length.toLocaleString('zh-CN')} 字符</span></div>
      <div class="row-actions"><button class="mini" data-action="read" data-id="${c.id}">阅读</button><button class="mini" data-action="edit-chapter" data-id="${c.id}">编辑</button><button class="mini" data-action="delete-chapter" data-id="${c.id}">删除</button></div></div>`;
  }).join('') : `<div class="panel-empty">${query ? '没有匹配的章节' : '暂无章节，可新增或导入文本。'}</div>`;
}
function renderProject() {
  const p = state.project;
  $('#crumb').textContent = '小说书库 / ' + p.title;
  $('#main').innerHTML = `<div class="page-head"><div class="project-heading">${coverVisual(p, 'detail-cover')}<div><div class="eyebrow">Project workspace</div><h1>${esc(p.title)}</h1><p class="subtle">${esc(p.author || '未填写作者')} · ${state.chapters.length} 章</p><p class="subtle project-meta">最近内容变化：${fmtTime(p.content_updated_at)} · 阅读进度：${projectReadingText(state.chapters, state.reading)}</p>${p.description ? `<p class="subtle">${esc(p.description)}</p>` : ''}</div></div>
    <div class="actions">${btn('项目设置', 'edit-project', 'edit')}${btn('阅读', 'reader', 'eye', 'btn-main')}${btn('导出', 'export', 'download')}</div></div>
    <div class="panel"><div class="tabs"><button class="tab ${state.tab === 'chapters' ? 'active' : ''}" data-action="tab-chapters">章节管理</button><button class="tab ${state.tab === 'logs' ? 'active' : ''}" data-action="tab-logs">处理记录</button></div>
    ${state.tab === 'chapters' ? `<div class="toolbar"><input class="form-control search" id="chapterSearch" placeholder="搜索章节标题" value="${esc(state.search)}"><div class="actions">
      ${btn('网页导入', 'web-import', 'link')}${btn('导入 HTML/TXT', 'import', 'upload')}${btn('清理', 'clean', 'clean')}${btn('新增章节', 'new-chapter', 'plus', 'btn-main')}</div></div><div class="bulk-bar" id="bulkBar">${selectionBar()}</div><div id="chapterRows">${chapterRows()}</div>` :
      (state.logs.length ? state.logs.map(l => `<div class="log-row"><span class="log-action">${esc(l.action)}</span><div class="row-title">${esc(l.detail)}</div><span class="subtle">${esc(l.created_at)} UTC</span></div>`).join('') : '<div class="panel-empty">暂无处理记录</div>') }</div>`;
  if (state.tab === 'chapters') syncSelection();
}
function projectForm(edit = false, target = null) {
  const p = edit ? (target || state.project) : {};
  let savedId = edit ? p.id : null;
  const content = input('title', '项目名称', p.title, 'required maxlength="200"') + input('author', '作者', p.author, 'maxlength="100"') + area('description', '简介', p.description, 'maxlength="5000"') +
    `<div class="field"><label class="form-label" for="coverFile">书本封面</label><input class="form-control" id="coverFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif"><p class="subtle">JPG、PNG、WebP、GIF，最大 5 MB</p>
    <div id="coverPreview" class="cover-preview">${p.has_cover ? coverVisual(p) : ''}</div>
    ${p.has_cover ? '<label class="form-check"><input class="form-check-input" name="removeCover" type="checkbox"> 移除现有封面</label>' : ''}</div>` +
    input('coverUrl', '网络图片直链（可选）', p.cover_url || '', 'type="url" placeholder="https://example.com/cover.jpg"') +
    '<p class="subtle" style="margin-bottom:12px">浏览器直接加载图片，仅保存网址。选择本地文件时优先使用本地文件。</p>';
  modal(edit ? '项目设置' : '新建小说项目', content + (edit ? `<div class="actions">${btn('删除项目', 'delete-project', 'trash', 'btn-plain', `data-id="${p.id}"`)}</div>` : ''), '保存', async form => {
    const cover = await readCoverFile($('#coverFile').files[0]);
    const coverUrl = String(form.get('coverUrl') || '').trim();
    const data = { title: form.get('title'), author: form.get('author'), description: form.get('description') };
    let result = await api(savedId ? '/projects/' + savedId : '/projects', savedId ? 'PUT' : 'POST', data);
    savedId = result.id;
    if (cover) result = await api('/projects/' + savedId + '/cover', 'PUT', { data: cover });
    else if (form.has('removeCover')) result = await api('/projects/' + savedId + '/cover', 'DELETE');
    else if (coverUrl && coverUrl !== (p.cover_url || '')) result = await api('/projects/' + savedId + '/cover-url', 'PUT', { url: coverUrl });
    else if (!coverUrl && p.cover_url) result = await api('/projects/' + savedId + '/cover', 'DELETE');
    dialog.close();
    if (edit) {
      if (state.view === 'project' && state.project?.id === savedId) { state.project = await api('/projects/' + savedId); await reloadProject(); }
      else { await refreshProjects(); if (state.view === 'home') renderHome(); }
    } else await openProject(result.id);
    toast('项目已保存');
  });
}
function syncProjectSelection() {
  if (state.view !== 'home' || !state.manage) return;
  const projects = state.projects, count = projects.filter(p => projectSelected.has(p.id)).length;
  $('#projectSelectedCount').textContent = `已选 ${count} 项`;
  $('#projectSelectAll').checked = projects.length > 0 && count === projects.length;
  $('#projectSelectAll').indeterminate = count > 0 && count < projects.length;
  document.querySelectorAll('#main [data-action="project-clear"], #main [data-action="projects-delete"]').forEach(el => { el.disabled = count === 0; });
  document.querySelectorAll('[data-project-check]').forEach(el => { el.checked = projectSelected.has(Number(el.dataset.projectCheck)); });
  document.querySelectorAll('[data-project-row]').forEach(el => { el.classList.toggle('selected', projectSelected.has(Number(el.dataset.projectRow))); });
}
function themeForm() {
  const current = themeSettings();
  const accents = Object.entries(ACCENTS).map(([id, a]) => `<button type="button" class="accent-swatch ${current.accent === id ? 'active' : ''}" data-action="pick-accent" data-accent="${id}" style="--swatch:var(--swatch-${id})"><span></span>${a.name}</button>`).join('');
  const modes = [['light', '浅色'], ['dark', '深色'], ['system', '跟随系统']].map(([id, name]) => `<button type="button" class="mode-option ${current.mode === id ? 'active' : ''}" data-action="pick-mode" data-mode="${id}">${name}</button>`).join('');
  modal('外观设置', `<div class="field"><label class="form-label">主题色</label><div class="accent-list">${accents}</div></div>
    <div class="field"><label class="form-label">显示模式</label><div class="mode-list">${modes}</div></div>
    <p class="subtle">设置保存在本机浏览器，下次打开自动生效。</p>`, '', null);
}
function openChangelog() {
  selected.clear(); projectSelected.clear();
  state.view = 'changelog'; state.manage = false; state.project = null; state.reading = null;
  $('#crumb').textContent = '版本更新';
  renderSidebar();
  const groups = v => VERSION_SECTIONS.filter(([key]) => (v[key] || []).length).map(([key, label]) =>
    `<div class="version-group"><span class="version-cat ${key}">${label}</span><ul class="version-items">${v[key].map(item => `<li>${esc(item)}</li>`).join('')}</ul></div>`).join('');
  $('#main').innerHTML = `<div class="section-head"><div><div class="eyebrow">Changelog</div><h2>版本更新</h2><p class="subtle">记录墨栈每个版本的更新内容，按新增、优化、修复分类。</p></div></div>
    <div class="version-list">${VERSIONS.map((v, i) => `<article class="panel version-card"><div class="version-head"><span class="version-tag ${i === 0 ? 'latest' : ''}">V${v.version}</span>${i === 0 ? '<span class="version-badge">当前版本</span>' : ''}<span class="subtle">${v.date}</span><strong>${esc(v.title)}</strong></div>${groups(v)}</article>`).join('')}</div>`;
  $('#sidebar').classList.remove('open');
}
function chapterForm(id) {
  const c = state.chapters.find(x => x.id === id) || {};
  modal(id ? '编辑章节' : '新增章节', input('title', '章节标题', c.title, 'required maxlength="200"') + area('content', '正文', c.content, 'rows="14"'), '保存章节', async form => {
    await api(chapterPath(id), id ? 'PUT' : 'POST', Object.fromEntries(form));
    dialog.close(); await reloadProject(); toast('章节已保存');
  }, true);
}
function chapterPath(id) { return '/projects/' + state.project.id + '/chapters' + (id ? '/' + id : ''); }
function readChapter(id) {
  const i = state.chapters.findIndex(c => c.id === id), c = state.chapters[i];
  if (!c) return;
  modal(c.title, `<div class="reader">${esc(c.content || '（本章暂无正文）')}</div><div class="actions" style="margin-top:16px">
    ${btn('上一章', 'read', '', 'btn-soft', `data-id="${state.chapters[i - 1]?.id || ''}" ${i === 0 ? 'disabled' : ''}`)}
    ${btn('下一章', 'read', '', 'btn-soft', `data-id="${state.chapters[i + 1]?.id || ''}" ${i === state.chapters.length - 1 ? 'disabled' : ''}`)}</div>`, '', null, true);
}
let reader = null;
function readerSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem('novel-reader-settings') || '{}');
    return { auto: saved.auto === true, speed: Math.min(200, Math.max(10, Number(saved.speed) || 60)) };
  } catch { return { auto: false, speed: 60 }; }
}
function saveReaderSettings() {
  try { localStorage.setItem('novel-reader-settings', JSON.stringify({ auto: reader.auto, speed: reader.speed })); } catch {}
}
function readerParagraphs(text) {
  return String(text ?? '').split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => `<p>${esc(line)}</p>`).join('') || '<p>（本章暂无正文）</p>';
}
function estimateChapterHeight(chapter, charsPerLine) {
  const paragraphs = chapter.content.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  let height = 64;
  if (!paragraphs.length) return height + 42;
  for (const p of paragraphs) height += Math.max(1, Math.ceil(p.length / charsPerLine)) * 30.4 + 12;
  return Math.round(height);
}
function readerIndexAt(y) {
  const n = state.chapters.length;
  let index = 0;
  while (index < n - 1 && reader.offsets[index] + reader.heights[index] <= y) index++;
  return index;
}
function layoutReader() {
  const flow = $('#readerFlow');
  const width = Math.max(240, (flow?.clientWidth || 712) - 48);
  const charsPerLine = Math.max(10, Math.floor(width / 17));
  let total = 0;
  for (let i = 0; i < state.chapters.length; i++) {
    if (!reader.heights[i]) reader.heights[i] = estimateChapterHeight(state.chapters[i], charsPerLine);
    reader.offsets[i] = total;
    total += reader.heights[i];
  }
  reader.totalHeight = total;
  if (flow) flow.style.height = (total + 90) + 'px';
}
function renderReaderWindow() {
  const scroll = $('#readerScroll');
  const n = state.chapters.length;
  const top = scroll.scrollTop, viewH = scroll.clientHeight, overscan = Math.max(500, viewH);
  let start = 0;
  while (start < n - 1 && reader.offsets[start] + reader.heights[start] < top - overscan) start++;
  let end = start;
  while (end < n && reader.offsets[end] < top + viewH + overscan) end++;
  if (!reader.force && start === reader.windowStart && end === reader.windowEnd) return;
  reader.force = false;
  reader.windowStart = start; reader.windowEnd = end;
  const win = $('#readerWindow');
  let html = '';
  for (let i = start; i < end; i++) {
    const c = state.chapters[i];
    html += `<section class="reader-chapter" data-reader-chapter="${c.id}" data-reader-index="${i}" style="top:${reader.offsets[i]}px"><h2>${esc(c.title)}</h2>${readerParagraphs(c.content)}</section>`;
  }
  if (end >= n) html += `<div class="reader-end subtle" style="top:${reader.totalHeight}px">—— 全书完 ——</div>`;
  win.innerHTML = html;
  const anchorIndex = readerIndexAt(scroll.scrollTop + 60);
  const anchorOld = reader.offsets[anchorIndex];
  let changed = false;
  const sections = win.querySelectorAll('[data-reader-index]');
  sections.forEach(section => {
    const index = Number(section.dataset.readerIndex), height = section.offsetHeight;
    if (Math.abs(height - reader.heights[index]) > 1) { reader.heights[index] = height; changed = true; }
  });
  if (changed) {
    layoutReader();
    const delta = reader.offsets[anchorIndex] - anchorOld;
    if (delta) scroll.scrollTop += delta;
    sections.forEach(section => { section.style.top = reader.offsets[Number(section.dataset.readerIndex)] + 'px'; });
    const endMark = win.querySelector('.reader-end');
    if (endMark) endMark.style.top = reader.totalHeight + 'px';
  }
}
function readerState() {
  const scroll = $('#readerScroll');
  if (!scroll || !reader) return null;
  const index = readerIndexAt(scroll.scrollTop + 60);
  let offset = reader.offsets[index], height = reader.heights[index];
  const section = $('#readerWindow')?.querySelector(`[data-reader-index="${index}"]`);
  if (section) { offset = section.offsetTop; height = section.offsetHeight; }
  const ratio = Math.min(Math.max((scroll.scrollTop - offset) / Math.max(height, 1), 0), 1);
  return { chapterId: state.chapters[index].id, position: Number(ratio.toFixed(4)), index };
}
function saveReaderProgress() {
  if (!reader) return;
  const current = readerState();
  if (!current) return;
  if (reader.saved && reader.saved.chapterId === current.chapterId && reader.saved.position === current.position) return;
  reader.saved = current;
  api('/projects/' + state.project.id + '/reading', 'PUT', { chapterId: current.chapterId, position: current.position }).catch(() => {});
}
function onReaderScroll() {
  if (!reader) return;
  renderReaderWindow();
  const current = readerState();
  if (!current) return;
  const progress = $('#readerProgress');
  if (progress) progress.textContent = `第 ${current.index + 1} / ${state.chapters.length} 章 · ${state.chapters[current.index].title}`;
  if (reader.tocActive !== current.index) {
    reader.tocActive = current.index;
    const list = $('#readerTocList');
    list.querySelectorAll('.reader-toc-item.active').forEach(item => item.classList.remove('active'));
    const item = list.querySelector(`[data-index="${current.index}"]`);
    if (item) { item.classList.add('active'); item.scrollIntoView({ block: 'nearest' }); }
  }
  clearTimeout(reader.saveTimer);
  reader.saveTimer = setTimeout(saveReaderProgress, 600);
}
function jumpToChapter(index) {
  if (!reader || !Number.isInteger(index) || index < 0 || index >= state.chapters.length) return;
  const scroll = $('#readerScroll');
  if (!scroll) return;
  scroll.scrollTop = reader.offsets[index];
  reader.force = true;
  onReaderScroll();
}
function startAutoRead() {
  const scroll = $('#readerScroll');
  reader.autoPos = scroll ? scroll.scrollTop : 0;
  reader.autoPx = scroll ? Math.floor(scroll.scrollTop) : 0;
  reader.autoLast = scroll ? scroll.scrollTop : null;
  reader.lastTick = 0;
  if (!reader.raf) reader.raf = requestAnimationFrame(readerAutoTick);
}
function setAutoRead(on) {
  if (!reader) return;
  reader.auto = on;
  reader.autoPaused = false;
  const box = $('#readerAuto');
  if (box) box.checked = on;
  $('#readerOverlay')?.classList.remove('auto-paused');
  if (on) startAutoRead();
  else if (reader.raf) { cancelAnimationFrame(reader.raf); reader.raf = null; }
  saveReaderSettings();
}
function pauseAutoRead() {
  if (!reader || !reader.auto || reader.autoPaused) return;
  reader.autoPaused = true;
  if (reader.raf) { cancelAnimationFrame(reader.raf); reader.raf = null; }
  $('#readerOverlay')?.classList.add('auto-paused');
}
function resumeAutoRead() {
  if (!reader || !reader.auto || !reader.autoPaused) return;
  reader.autoPaused = false;
  $('#readerOverlay')?.classList.remove('auto-paused');
  startAutoRead();
}
function readerAutoTick(now) {
  if (!reader) return;
  reader.raf = null;
  if (!reader.auto || reader.autoPaused) return;
  const scroll = $('#readerScroll');
  const dt = reader.lastTick ? Math.min(now - reader.lastTick, 200) : 0;
  reader.lastTick = now;
  if (scroll && dt) {
    const max = Math.max(0, scroll.scrollHeight - scroll.clientHeight);
    if (reader.autoLast !== null && Math.abs(scroll.scrollTop - reader.autoLast) >= 1) reader.autoPos = scroll.scrollTop;
    reader.autoPos = Math.min((reader.autoPos ?? scroll.scrollTop) + reader.speed * dt / 1000, max);
    const next = Math.floor(reader.autoPos);
    if (next !== reader.autoPx) { reader.autoPx = next; reader.autoLast = next; scroll.scrollTop = next; }
    if (reader.autoPos >= max) { setAutoRead(false); toast('已到全书末尾，自动阅读已停止'); return; }
  }
  reader.raf = requestAnimationFrame(readerAutoTick);
}
document.addEventListener('keydown', event => {
  if (event.code !== 'Space' || !reader || !reader.auto) return;
  event.preventDefault();
  if (!event.repeat) pauseAutoRead();
});
document.addEventListener('keyup', event => {
  if (event.code !== 'Space' || !reader || !reader.auto || !reader.autoPaused) return;
  event.preventDefault();
  resumeAutoRead();
});
if (typeof window !== 'undefined') window.addEventListener('blur', () => { if (reader && reader.autoPaused) resumeAutoRead(); });
async function openReader() {
  if (!state.chapters.length) { toast('请先添加章节'); return; }
  if (reader) return;
  let progress = null;
  try { progress = await api('/projects/' + state.project.id + '/reading'); } catch {}
  const settings = readerSettings();
  const n = state.chapters.length;
  const savedIndex = progress ? state.chapters.findIndex(c => c.id === progress.chapter_id) : -1;
  const targetIndex = savedIndex >= 0 ? savedIndex : 0;
  reader = {
    heights: new Array(n).fill(0), offsets: new Array(n).fill(0), totalHeight: 0,
    windowStart: -1, windowEnd: -1, force: true, tocActive: -1,
    saved: null, saveTimer: null, auto: false, autoPaused: false, speed: settings.speed, raf: null, lastTick: 0, autoPos: 0, autoPx: 0, autoLast: null
  };
  const overlay = document.createElement('div');
  overlay.id = 'readerOverlay';
  overlay.className = 'reader-overlay';
  overlay.innerHTML = `<div class="reader-bar"><button class="mini" data-action="reader-close">返回</button><button class="mini" data-action="reader-toc-toggle">目录</button><strong>${esc(state.project.title)}</strong><span class="subtle" id="readerProgress"></span><button class="mini" data-action="reader-settings-toggle">设置</button></div>
    <div class="reader-body"><aside class="reader-toc"><div class="reader-panel-head">目录</div><div class="reader-toc-list" id="readerTocList">${state.chapters.map((c, i) => `<button class="reader-toc-item" data-action="reader-jump" data-index="${i}">${i + 1}. ${esc(c.title)}</button>`).join('')}</div></aside>
    <div class="reader-scroll" id="readerScroll"><div class="reader-flow" id="readerFlow"><div id="readerWindow"></div></div></div>
    <aside class="reader-settings"><div class="reader-panel-head">设置</div>
      <label class="form-check"><input class="form-check-input" type="checkbox" id="readerAuto" ${settings.auto ? 'checked' : ''}> <span class="form-check-label">自动阅读</span></label>
      <div class="field" style="margin-top:14px"><label class="form-label" for="readerSpeed">自动阅读速度：<span id="readerSpeedValue">${settings.speed}</span></label>
      <input type="range" class="form-range" id="readerSpeed" min="30" max="200" step="10" value="${settings.speed}"></div>
      <p class="subtle">开启后页面按设定速度自动向下滚动，到全书末尾自动停止。</p>
    </aside></div>`;
  document.body.append(overlay);
  document.body.style.overflow = 'hidden';
  layoutReader();
  const scroll = $('#readerScroll');
  scroll.addEventListener('scroll', onReaderScroll);
  requestAnimationFrame(() => {
    if (!reader) return;
    const ratio = savedIndex >= 0 ? Math.min(Math.max(Number(progress.position) || 0, 0), 1) : 0;
    scroll.scrollTop = reader.offsets[targetIndex] + reader.heights[targetIndex] * ratio;
    reader.force = true;
    onReaderScroll();
    scroll.scrollTop = reader.offsets[targetIndex] + reader.heights[targetIndex] * ratio;
    reader.force = true;
    onReaderScroll();
    if (settings.auto) setAutoRead(true);
  });
}
async function closeReader() {
  if (!reader) return;
  clearTimeout(reader.saveTimer);
  if (reader.raf) cancelAnimationFrame(reader.raf);
  saveReaderProgress();
  const overlay = $('#readerOverlay');
  if (overlay) overlay.remove();
  document.body.style.overflow = '';
  reader = null;
  if (state.view === 'project' && state.project) {
    const projectId = state.project.id;
    api('/projects/' + projectId + '/reading').then(reading => {
      if (state.view === 'project' && state.project?.id === projectId) { state.reading = reading; renderProject(); }
    }).catch(() => {});
  }
}
let currentImportFiles = [], currentImportPages = [];
function importForm() {
  currentImportFiles = []; currentImportPages = [];
  modal('导入本地 HTML/TXT', `<p class="subtle" style="margin-bottom:12px">可多选连续网页文件，程序按文件名排序并合并跨页章节。请一次选齐同一部小说的连续页面。</p>
    <div class="field"><label class="form-label" for="importType">内容格式</label><select class="form-select" name="format" id="importType"><option value="auto">自动识别</option><option value="txt">TXT</option><option value="html">HTML</option></select></div>
    <div class="field"><label class="form-label" for="fileEncoding">文件编码</label><select class="form-select" id="fileEncoding"><option value="auto">自动识别</option><option value="utf-8">UTF-8</option><option value="gb18030">GBK / GB18030</option><option value="big5">Big5</option><option value="utf-16le">UTF-16 LE</option></select></div>
    <div class="field"><label class="form-label" for="fileInput">选择本地文件（支持多选）</label><input class="form-control" type="file" id="fileInput" multiple accept=".txt,.html,.htm,text/plain,text/html"><div id="fileSummary" class="subtle" aria-live="polite"></div></div>` + area('text', '或粘贴文本 / HTML 源码', '', 'required rows="12"'), '导入章节', async form => {
    const format = form.get('format') === 'auto' ? detectNovelFormat(form.get('text')) : form.get('format');
    const html = format === 'html';
    const pages = currentImportPages;
    const endpoint = html && pages.length ? '/import-html-pages' : html ? '/import-html' : '/import';
    const payload = html && pages.length ? { pages } : html ? { html: form.get('text') } : { text: form.get('text') };
    const result = await api(chapterPath() + endpoint, 'POST', payload);
    dialog.close(); await reloadProject(); toast(`已导入 ${result.count} 章`);
  }, true);
}
function bookmarkletCode() {
  const origin = typeof location === 'undefined' ? 'http://localhost:3000' : location.origin;
  return `javascript:(async()=>{try{const post=d=>fetch('${origin}/api/inbox',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}).then(r=>{if(!r.ok)throw new Error();return r.json()});const b64=async s=>{const r=await fetch(s);if(!r.ok)throw 0;const b=await r.blob();if(!/^image\\//.test(b.type)||b.size>5242880)throw 0;return new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok({mime:b.type,data:String(f.result).split(',')[1]});f.onerror=no;f.readAsDataURL(b)})};if((document.contentType||'').startsWith('image/')){await post({url:location.href,title:(document.title||'封面图片').slice(0,200),kind:'image',cover:await b64(location.href)});return alert('封面图片已发送到墨栈，请在墨栈点“设为封面”')}const pick=()=>{const m=document.querySelector('meta[property="og:image"]');if(m&&m.content)return m.content;const img=[...document.images].find(i=>/cover|封面|book/i.test(i.src+' '+i.className+' '+i.alt)&&i.naturalWidth>=80);return img?img.src:''};const src=pick();const d={url:location.href,title:document.title.slice(0,200),html:document.documentElement.outerHTML};if(src){try{d.cover=await b64(new URL(src,location.href).href)}catch{}}await post(d);alert('已发送到墨栈，请回到墨栈导入')}catch{alert('发送失败：请确认墨栈已启动并允许本地访问')}})()`;
}
function inboxRows() {
  return state.inbox.length ? state.inbox.map(item => `<div class="log-row"><div class="row-title"><strong>${esc(item.title || (item.kind === 'image' ? '封面图片' : '未命名网页'))}</strong><span class="subtle">${esc(item.url)}</span></div>
    <span class="subtle">${item.kind === 'image' ? '封面图片' : Math.max(1, Math.round(item.size / 1024)) + ' KB'}</span>
    <div class="row-actions">${item.kind === 'image' ? `<button class="mini" type="button" data-action="inbox-cover" data-id="${item.id}">设为封面</button>` : `<button class="mini" type="button" data-action="inbox-import" data-id="${item.id}">导入</button>`}<button class="mini" type="button" data-action="inbox-delete" data-id="${item.id}">移除</button></div></div>`).join('')
    : '<div class="panel-empty">暂无待导入网页</div>';
}
async function refreshInbox() {
  state.inbox = await api('/inbox');
  const list = $('#inboxList');
  if (list) list.innerHTML = inboxRows();
}
function webForm() {
  modal('网页导入', `<p class="subtle" style="margin-bottom:12px">受 Cloudflare 等验证保护的站点无法由服务端直接抓取。改在你的浏览器里打开目标页面，点击书签把页面内容发送到墨栈解析。</p>
    <div class="field"><label class="form-label">① 添加书签（只需一次）</label><p class="subtle">把按钮拖到浏览器书签栏，或复制代码后新建书签。</p>
      <div class="actions"><a class="btn-soft" href="${esc(bookmarkletCode())}">发送到墨栈</a>${btn('复制书签代码', 'copy-bookmarklet', '', 'mini')}</div></div>
    <div class="field"><label class="form-label">② 在目标页面点击书签</label><p class="subtle">打开小说章节页，等正文加载完成后点击书签栏的「发送到墨栈」。需要封面时：在浏览器打开封面图片地址（或带封面的详情页），点击同一个书签，封面会一起发送到墨栈。</p></div>
    <div class="field"><label class="form-label">③ 导入待处理的网页</label><div id="inboxList">${inboxRows()}</div>
      <div class="actions" style="margin-top:8px">${btn('刷新列表', 'inbox-refresh', '', 'mini')}</div></div>
    <details class="field"><summary class="subtle">直接由服务端抓取（仅适用于无需验证的站点）</summary>
      ${input('url', '网页地址', '', 'type="url" required placeholder="https://"')}
      <label class="form-check"><input class="form-check-input" name="authorized" type="checkbox"> <span class="form-check-label">我已获准使用此网页内容<em class="req" title="必填">*</em></span></label>
      <div class="actions" style="margin-top:8px">${btn('抓取并导入', 'web-direct-import', '', 'btn-soft')}</div></details>`, '', null, true);
  refreshInbox().catch(() => {});
}
async function readImportFile() {
  if (!currentImportFiles.length) return;
  const html = $('#importType').value !== 'txt';
  try {
    const files = [...currentImportFiles].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true }));
    const pages = await Promise.all(files.map(async file => ({
      name: file.name, html: decodeNovelFile(await file.arrayBuffer(), $('#fileEncoding').value, html)
    })));
    const format = $('#importType').value;
    const types = pages.map(p => format === 'auto' ? detectNovelFormat(p.html) : format);
    if (new Set(types).size > 1) throw new Error('请分别选择 HTML 文件和 TXT 文件');
    currentImportPages = types[0] === 'html' ? pages : [];
    const field = $('#f-text');
    field.readOnly = pages.length > 1 && types[0] === 'html';
    field.value = field.readOnly ? pages[0].html : pages.map(p => p.html).join('\n\n');
    $('#fileSummary').textContent = files.map(f => f.name).join('、') + (field.readOnly ? '（预览首个文件，导入时合并全部）' : '');
  } catch (error) {
    currentImportPages = [];
    $('#f-text').value = ''; $('#f-text').readOnly = false;
    $('#fileSummary').textContent = '';
    toast(error.message || '文件编码无法识别，请手动选择编码后重试');
  }
}
document.addEventListener('change', async event => {
  if (event.target.id === 'fileInput') {
    currentImportFiles = Array.from(event.target.files);
    currentImportPages = [];
    await readImportFile();
  }
  if (event.target.id === 'fileEncoding' || event.target.id === 'importType') await readImportFile();
});
document.addEventListener('input', event => {
  if (event.target.id === 'f-text') { currentImportPages = []; currentImportFiles = []; $('#fileSummary').textContent = ''; }
});
function cleanForm(onlySelected = false) {
  const ids = onlySelected ? [...selected] : undefined;
  if (onlySelected && !ids.length) return;
  modal(onlySelected ? `清理选中的 ${ids.length} 章` : '清理全部章节', `<p class="subtle" style="margin-bottom:14px">清理会直接修改所选范围的正文。建议先导出备份。</p>` +
    area('adLines', '广告关键词（每行一个，匹配整行删除）', '', 'rows="3"') +
    '<label class="form-check"><input class="form-check-input" type="checkbox" name="blankLines" checked> <span class="form-check-label">合并多余空行</span></label><label class="form-check"><input class="form-check-input" type="checkbox" name="deduplicate"> <span class="form-check-label">删除重复行（可能影响有意重复的内容）</span></label>', '确认清理', async form => {
      const result = await api(chapterPath() + '/clean', 'POST', { ids, options: { adLines: form.get('adLines'), blankLines: form.has('blankLines'), deduplicate: form.has('deduplicate') } });
      dialog.close(); await reloadProject(); toast(`已修改 ${result.changed} 章`);
    });
}
function exportForm() {
  if (!state.chapters.length) { toast('请先添加章节'); return; }
  const coverNote = state.project.has_local_cover ? ''
    : '<p class="subtle" style="margin-bottom:12px">提示：当前项目没有本地封面。只填了网络封面链接时，EPUB 会尝试由服务器下载，若被目标站点拦截（如 Cloudflare 验证）将没有封面；可在项目设置上传本地封面，或用网页导入里的书签在封面图片页抓取封面。</p>';
  modal('导出整本小说', `<p class="subtle" style="margin-bottom:12px">TXT 通用，开头会带“前言”写入简介；EPUB 会把封面、书名、作者和简介写入电子书，导入阅读软件可直接显示封面。</p>${coverNote}
    <div class="export-options">${btn('导出 TXT', 'export-txt', 'download', 'btn-soft')}${btn('导出 EPUB', 'export-epub', 'download', 'btn-soft')}</div>`, '', null, true);
}
function deleteSelected() {
  const ids = [...selected];
  if (!ids.length) return;
  modal('批量删除章节', `<p>确定永久删除选中的 ${ids.length} 章吗？此操作无法撤销。</p>`, '确认删除', async () => {
    await api(chapterPath() + '/bulk-delete', 'POST', { ids });
    selected.clear(); dialog.close(); await reloadProject(); toast('已删除 ' + ids.length + ' 章');
  });
}
async function exportSelected() {
  if (!selected.size) return;
  const response = await fetch('/api/export/' + state.project.id + '/selected', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: [...selected] })
  });
  if (!response.ok) {
    let message = '导出失败';
    try { message = (await response.json()).error || message; } catch {}
    throw new Error(message);
  }
  const url = URL.createObjectURL(await response.blob());
  const a = document.createElement('a'); a.href = url; a.download = '选中章节.txt';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000); toast('已开始导出选中章节');
}
function confirmDelete(id) {
  const title = state.chapters.find(c => c.id === id)?.title;
  modal('确认删除', `<p>确定删除“${esc(title)}”吗？此操作无法撤销。</p>`, '删除', async () => {
    await api(chapterPath(id), 'DELETE');
    dialog.close(); await reloadProject(); toast('已删除');
  });
}
function confirmDeleteProjects(ids) {
  if (!ids.length) return;
  const titles = ids.map(id => state.projects.find(p => p.id === id)?.title || state.project?.title).filter(Boolean);
  const intro = ids.length > 1 ? `选中的 ${ids.length} 个项目` : `“${esc(titles[0] || '')}”`;
  modal('删除项目', `<p>确定永久删除${intro}吗？项目的全部章节和记录也会删除，此操作无法撤销。</p>${ids.length > 1 ? `<p class="subtle" style="margin-top:8px">${esc(titles.join('、'))}</p>` : ''}`, '确认删除', async () => {
    if (ids.length === 1) await api('/projects/' + ids[0], 'DELETE');
    else await api('/projects/bulk-delete', 'POST', { ids });
    ids.forEach(id => projectSelected.delete(id));
    dialog.close();
    if (state.project && ids.includes(state.project.id)) { await goHome(); }
    else {
      await refreshProjects();
      if (state.view === 'home') renderHome();
      else if (state.view === 'project') renderProject();
    }
    toast(`已删除 ${ids.length} 个项目`);
  });
}
async function saveOrder(ids) {
  await api(chapterPath() + '/reorder', 'POST', { ids });
  await reloadProject();
}
function reorderVisible(visibleIds) {
  const ids = state.chapters.map(c => c.id), slots = [];
  ids.forEach((id, index) => { if (visibleIds.includes(id)) slots.push(index); });
  slots.forEach((slot, index) => { ids[slot] = visibleIds[index]; });
  return ids;
}
async function moveToPosition(id, position) {
  const total = state.chapters.length, from = state.chapters.findIndex(c => c.id === id);
  if (from < 0 || !Number.isInteger(position) || position < 1 || position > total) return false;
  if (position - 1 === from) return true;
  const ids = state.chapters.map(c => c.id);
  ids.splice(from, 1);
  ids.splice(position - 1, 0, id);
  await saveOrder(ids);
  return true;
}
let dragId = null;
function clearDropMarks() {
  document.querySelectorAll('.drag-over-top, .drag-over-bottom').forEach(row => row.classList.remove('drag-over-top', 'drag-over-bottom'));
}
function endDrag() {
  dragId = null;
  clearDropMarks();
  document.querySelectorAll('[data-chapter-row]').forEach(row => { row.classList.remove('dragging'); row.draggable = false; });
}
document.addEventListener('pointerdown', event => {
  const handle = event.target.closest?.('[data-drag-handle]');
  const row = handle?.closest('[data-chapter-row]');
  if (row) row.draggable = true;
});
document.addEventListener('pointerup', () => {
  document.querySelectorAll('[data-chapter-row][draggable="true"]').forEach(row => { row.draggable = false; });
});
document.addEventListener('dragstart', event => {
  const row = event.target.closest?.('[data-chapter-row]');
  if (!row) return;
  dragId = Number(row.dataset.chapterRow);
  row.classList.add('dragging');
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', String(dragId));
});
document.addEventListener('dragover', event => {
  const row = event.target.closest?.('[data-chapter-row]');
  if (dragId === null || !row || Number(row.dataset.chapterRow) === dragId) { clearDropMarks(); return; }
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
  clearDropMarks();
  const rect = row.getBoundingClientRect();
  row.classList.add(event.clientY < rect.top + rect.height / 2 ? 'drag-over-top' : 'drag-over-bottom');
});
document.addEventListener('drop', async event => {
  if (dragId === null) return;
  event.preventDefault();
  const row = event.target.closest?.('[data-chapter-row]');
  const dragged = dragId, targetId = row ? Number(row.dataset.chapterRow) : null, after = row?.classList.contains('drag-over-bottom');
  endDrag();
  if (!targetId || targetId === dragged) return;
  const visible = visibleChapters().map(c => c.id).filter(id => id !== dragged);
  const index = visible.indexOf(targetId);
  if (index < 0) return;
  visible.splice(index + (after ? 1 : 0), 0, dragged);
  try { await saveOrder(reorderVisible(visible)); } catch (error) { toast(error.message); }
});
document.addEventListener('dragend', endDrag);
document.addEventListener('input', event => {
  if (event.target.id === 'chapterSearch') { state.search = event.target.value; $('#chapterRows').innerHTML = chapterRows(); syncSelection(); }
  else if (event.target.id === 'readerSpeed' && reader) {
    reader.speed = Math.min(200, Math.max(10, Number(event.target.value) || 60));
    const label = $('#readerSpeedValue');
    if (label) label.textContent = reader.speed;
    saveReaderSettings();
  }
});
document.addEventListener('change', event => {
  const el = event.target;
  if (el.id === 'selectAll') {
    visibleChapters().forEach(c => el.checked ? selected.add(c.id) : selected.delete(c.id));
    syncSelection();
  } else if (el.id === 'projectSelectAll') {
    state.projects.forEach(p => el.checked ? projectSelected.add(p.id) : projectSelected.delete(p.id));
    syncProjectSelection();
  } else if (el.dataset.projectCheck !== undefined) {
    const projectId = Number(el.dataset.projectCheck);
    if (el.checked) projectSelected.add(projectId); else projectSelected.delete(projectId);
    syncProjectSelection();
  } else if (el.id === 'readerAuto') {
    setAutoRead(el.checked);
  } else if (el.dataset.chapterCheck !== undefined) {
    const id = Number(el.dataset.chapterCheck);
    if (el.checked) selected.add(id); else selected.delete(id);
    syncSelection();
  } else if (el.dataset.chapterNumber !== undefined) {
    const id = Number(el.dataset.chapterNumber), position = Number(el.value);
    const current = state.chapters.findIndex(c => c.id === id) + 1;
    if (!Number.isInteger(position) || position < 1 || position > state.chapters.length) {
      el.value = current;
      toast(`请输入 1 到 ${state.chapters.length} 之间的序号`);
      return;
    }
    if (position !== current) moveToPosition(id, position).catch(error => toast(error.message));
  }
});
document.addEventListener('click', async event => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  event.preventDefault();
  const action = el.dataset.action, id = Number(el.dataset.id);
  try {
    switch (action) {
      case 'menu': $('#sidebar').classList.toggle('open'); break;
      case 'home': await goHome(); break;
      case 'toggle-manage': state.manage = !state.manage; if (!state.manage) projectSelected.clear(); renderHome(); break;
      case 'changelog': openChangelog(); break;
      case 'theme-settings': themeForm(); break;
      case 'pick-accent': saveTheme({ ...themeSettings(), accent: el.dataset.accent }); themeForm(); break;
      case 'pick-mode': saveTheme({ ...themeSettings(), mode: el.dataset.mode }); themeForm(); break;
      case 'project-clear': projectSelected.clear(); syncProjectSelection(); break;
      case 'projects-delete': confirmDeleteProjects([...projectSelected]); break;
      case 'edit-project-manage': projectForm(true, state.projects.find(p => p.id === id)); break;
      case 'delete-project-manage': confirmDeleteProjects([id]); break;
      case 'open-project': await openProject(id); break;
      case 'new-project': projectForm(); break;
      case 'edit-project': projectForm(true); break;
      case 'close': dialog.close(); break;
      case 'tab-chapters': state.tab = 'chapters'; renderProject(); break;
      case 'tab-logs': state.tab = 'logs'; renderProject(); break;
      case 'new-chapter': chapterForm(); break;
      case 'edit-chapter': chapterForm(id); break;
      case 'read': readChapter(id); break;
      case 'reader': await openReader(); break;
      case 'reader-close': await closeReader(); break;
      case 'reader-jump': jumpToChapter(Number(el.dataset.index)); break;
      case 'reader-toc-toggle': $('#readerOverlay')?.classList.toggle('toc-hidden'); break;
      case 'reader-settings-toggle': $('#readerOverlay')?.classList.toggle('settings-hidden'); break;
      case 'import': importForm(); break;
      case 'web-import': webForm(); break;
      case 'inbox-refresh': await refreshInbox(); break;
      case 'inbox-import': {
        const result = await api(chapterPath() + '/web-import', 'POST', { inboxId: id, authorized: true });
        dialog.close(); await reloadProject(); toast(`已导入 ${result.count} 章`);
        break;
      }
      case 'inbox-cover': {
        const result = await api('/projects/' + state.project.id + '/cover/from-inbox', 'POST', { inboxId: id });
        state.project = result;
        dialog.close(); await reloadProject(); toast('封面已更新');
        break;
      }
      case 'inbox-delete': {
        await api('/inbox/' + id, 'DELETE');
        state.inbox = state.inbox.filter(item => item.id !== id);
        $('#inboxList').innerHTML = inboxRows();
        break;
      }
      case 'copy-bookmarklet': {
        await navigator.clipboard.writeText(bookmarkletCode());
        toast('书签代码已复制');
        break;
      }
      case 'web-direct-import': {
        const form = new FormData($('#modalForm'));
        const url = String(form.get('url') || '').trim();
        if (!url) throw new Error('请填写网页地址，或使用上方书签取页');
        if (!form.has('authorized')) throw new Error('请确认已获准使用此网页内容');
        const result = await api(chapterPath() + '/web-import', 'POST', { url, authorized: true });
        dialog.close(); await reloadProject(); toast(`已导入 ${result.count} 章`);
        break;
      }
      case 'clean': cleanForm(); break;
      case 'clear-selection': selected.clear(); syncSelection(); break;
      case 'clean-selected': cleanForm(true); break;
      case 'delete-selected': deleteSelected(); break;
      case 'export-selected': await exportSelected(); break;
      case 'delete-project': confirmDeleteProjects([id || state.project?.id].filter(Boolean)); break;
      case 'delete-chapter': confirmDelete(id); break;
      case 'export': exportForm(); break;
      case 'export-txt':
      case 'export-epub': {
        const epub = action === 'export-epub';
        dialog.close();
        const a = document.createElement('a');
        a.href = '/api/export/' + state.project.id + (epub ? '/epub' : '');
        a.download = ''; document.body.append(a); a.click(); a.remove();
        toast(`已开始导出 ${epub ? 'EPUB' : 'TXT'}`);
        break;
      }
    }
  } catch (error) { toast(error.message); }
});
goHome().catch(error => { $('#main').innerHTML = '<div class="empty-state">无法加载书库，请刷新页面重试。</div>'; toast(error.message); });
