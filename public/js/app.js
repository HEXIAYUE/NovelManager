const paths = {
  storage: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 4 16 4 16 0V5M4 12v7c0 4 16 4 16 0v-7"/>',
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
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  palette: '<path d="M12 3a9 9 0 0 0 0 18c1.4 0 2.2-.9 2.2-2 0-.9-.6-1.4-.6-2.2 0-1 .8-1.8 2-1.8H17a4 4 0 0 0 4-4c0-4.2-4-8-9-8z"/><circle cx="8" cy="11" r="1.1"/><circle cx="12" cy="8" r="1.1"/><circle cx="16" cy="11" r="1.1"/>'
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ''}</svg>`;
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const $ = selector => document.querySelector(selector);
const state = { view: 'home', manage: false, projects: [], project: null, chapters: [], logs: [], inbox: [], reading: null, tab: 'chapters', search: '', page: 1 };
const selected = new Set();
const projectSelected = new Set();
const VERSION_SECTIONS = [['added', '新增'], ['improved', '优化'], ['fixed', '修复']];
const VERSIONS = [
  {
    version: '1.2.3', date: '2026-12-27', title: '手机同步与网页导入增强',
    added: [
      '新增“同步到手机（阅读 App）”：导出弹窗里生成局域网 TXT / EPUB 固定链接和二维码，并显示章节数；手机与电脑连接同一 Wi-Fi 后，用手机浏览器扫码下载或在阅读软件里填链接即可导入，修改章节或重新导出后手机端再次打开会自动获取最新内容'
    ],
    improved: [
      '网页导入整本小说时自动识别封面、作者、简介并写入项目（项目里已有的内容不会被覆盖）；封面识别支持 og:image、常见封面图 class/id 特征和懒加载图片属性',
      '网页整本抓取改为限速并自动退避：识别登录 / 验证 / 访问频繁等拦截页后等待重试，连续被拦截时自动停止并提示',
      '手机同步下载加固：导出链接带书名与 .txt / .epub 后缀，支持断点续传（Range）、EPUB 结果缓存加快响应，服务端记录导出请求日志'
    ],
    fixed: [
      '修复网页整本导入大量章节变成“会员登陆”等拦截页的问题：导入时过滤登录框、验证码等噪声章节，结果页注明跳过的页数',
      '修复「阅读」App 网络导入失败的问题：同步链接改为带 .txt / .epub 后缀的下载地址，便于阅读软件识别文件类型'
    ]
  },
  {
    version: '1.2.2', date: '2026-12-26T22:46:53Z', title: '阅读外观、空间统计与备份',
    added: [
      '阅读设置支持配色、字体、字号、行距、正文宽度和段首缩进，并保存本机设置',
      '新增空间统计页面：在侧栏点“空间统计”，查看各小说项目的数据占用和本地导出文件占用',
      '新增数据备份：空间统计页可一键备份到本地 data/backups、导出备份 zip 文件、导入备份（合并为新项目），备份列表支持下载和恢复，单个备份上限 200 MB',
      '新增中英文界面切换：右上角“中文 / EN”按钮可切换界面语言并记住选择'
    ],
    improved: [
      '书库和侧栏提供独立阅读入口，项目按最近操作排序',
      '网站时间按系统时区显示',
      '导出 TXT / EPUB 改为浏览器直接下载，不再在服务端导出目录留存副本，处理记录改为显示导出章数'
    ],
    fixed: ['统一图标与按钮对齐']
  },
  {
    version: '1.2.1', date: '2026-12-27', title: '路由与细节优化',
    added: [
      '新增前端路由：书库 /、项目 /projects/:id、版本更新 /changelog，浏览器与鼠标侧键前进后退可用，刷新和直接打开地址也能恢复页面',
      '章节管理新增分页：每页显示 50 章，支持首页 / 上一页 / 下一页 / 末页切换，搜索时自动回到第 1 页'
    ],
    improved: [
      '项目设置中移除现有封面改为点击封面图右上角的删除按钮，可撤销，保存后生效',
      '新增章节与编辑章节弹窗支持填写序号，保存后自动按序号重新排序',
      '网页导入弹窗的操作说明改写为分步指引：复制书签代码后在书签栏手动添加书签（不再用拖拽，避免浏览器把墨栈网址存成书签），再在小说页点书签发送、列表导入与抓取封面',
      '网页导入支持导入整本小说：在任意章节页或目录页点书签后，书签会自动翻页抓取全部章节并发回墨栈，在列表里点「导入」即可按章节顺序导入整本；找不到目录或「下一章」链接时仍只发送当前页',
      '网页导入的抓取进度改为页面居中显示（带进度条），抓取完成后显示“正在发送到墨栈”的加载状态，直到结果页出现',
      '修复在部分小说站点（如 trxs.cc）点书签提示“发送失败”的问题：书签改为弹出一个墨栈小窗口回传页面内容，不再受小说站点的内容安全策略（CSP）或本地网络限制影响；旧书签需重新复制代码更新',
      '书库卡片的时间标签由“最近操作”改为“最近更新”，显示最近内容变化时间；书库列表改为按最近阅读时间排序（读过的按最后阅读时间排在前面），未读过的小说按最近更新时间排序',
      '阅读页接入路由 /projects/:id/read：鼠标侧键后退会保存进度并关闭阅读返回项目页，前进可重新打开阅读，直接打开该地址也能恢复阅读位置'
    ],
    fixed: [
      'EPUB 封面页不再放入正文阅读顺序，导入阅读后目录里不再多出 cover 一项（封面图片仍正常显示）',
      '单章阅读弹窗：第一章不再显示「上一章」，最后一章不再显示「下一章」，只有一章时两个按钮都不显示',
      '修复整本抓取完成后浏览器拦截弹出窗口、导致内容没有发到墨栈（刷新列表看不到）的问题：改为在当前标签页跳转到墨栈提示页，并提供「返回小说页」按钮',
      '修复网页导入整本小说后章节标题和正文乱码的问题：抓取章节页时自动识别 GBK / GB2312 / GB18030 等页面编码再解析'
    ]
  },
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
function fmtTime(value, includeSeconds = false) {
  if (!value) return '暂无';
  // SQLite 的 CURRENT_TIMESTAMP 为 UTC。带时区的 ISO 时间保留原偏移。
  let timestamp = String(value).trim().replace(' ', 'T');
  if (!/^\d{4}-\d{2}-\d{2}T/.test(timestamp)) return String(value);
  if (!/(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp)) timestamp += 'Z';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return String(value);
  const pad = n => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}` + (includeSeconds ? ':' + pad(date.getSeconds()) : '');
}
function versionTime(value) {
  if (!value) return '更新时间未记录';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value + '（时分秒未记录）';
  return fmtTime(value, true);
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
async function api(path, method = 'GET', body, options = {}) {
  const response = await fetch('/api' + path, { ...options, method, headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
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
    <div class="dialog-content">${content}</div><div class="dialog-error" id="dialogError" role="alert" hidden></div><div class="dialog-actions">${hasRequired ? '<span class="subtle required-note"><em class="req">*</em> <span>必填项</span></span>' : ''}${btn('关闭', 'close', '', 'btn-soft')}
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
  $('#storageLink')?.classList.toggle('active', state.view === 'storage');
  $('#changelogLink')?.classList.toggle('active', state.view === 'changelog');
  $('#sideProjects').innerHTML = state.projects.length ? state.projects.map(p =>
    `<div class="side-project ${state.project?.id === p.id ? 'active' : ''}" data-action="open-project" data-id="${p.id}" title="点击编辑项目"><button class="side-project-open" data-action="open-project" data-id="${p.id}" aria-label="编辑项目 ${esc(p.title)}">${icon('book')}<span>${esc(p.title)}</span><small>编辑</small></button>
    ${btn('阅读', 'open-project-reader', 'book', 'side-read', `data-id="${p.id}" ${p.chapter_count ? '' : 'disabled'}`)}</div>`).join('') : '<div class="side-empty">暂无项目</div>';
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
  delete preview.dataset.remove;
  preview.replaceChildren(image);
});
function projectCard(p) {
  const info = `<div class="card-meta"><span>${p.chapter_count} 章</span><span>${p.word_count.toLocaleString('zh-CN')} 字符</span></div><div class="card-info"><span title="最近内容变化时间">${icon('clock')}最近更新 ${fmtTime(p.content_updated_at || p.updated_at)}</span><span title="阅读进度">${icon('book')}${progressText(p)}</span></div>`;
  if (!state.manage) {
    return `<div class="project-card" data-action="open-project" data-id="${p.id}" title="点击进入项目编辑">
      <button class="card-open" data-action="open-project" data-id="${p.id}" aria-label="编辑项目 ${esc(p.title)}"><div class="card-book">${coverVisual(p)}<div class="row-title"><h3>${esc(p.title)}</h3><p class="subtle" ${p.author ? 'data-no-translate' : ''}>${esc(p.author || '未填写作者')}</p></div></div></button>
      ${info}<div class="card-actions"><span class="card-edit-hint">${icon('edit')}点击编辑</span>
      ${btn('阅读', 'open-project-reader', 'book', 'btn-main', `data-id="${p.id}" ${p.chapter_count ? '' : 'disabled'}`)}</div></div>`;
  }
  return `<div class="project-card manage ${projectSelected.has(p.id) ? 'selected' : ''}" data-project-row="${p.id}">
    <label class="manage-check"><input class="form-check-input" type="checkbox" data-project-check="${p.id}" aria-label="选择 ${esc(p.title)}" ${projectSelected.has(p.id) ? 'checked' : ''}></label>
    <div class="card-book">${coverVisual(p)}<div class="row-title"><h3>${esc(p.title)}</h3><p class="subtle" ${p.author ? 'data-no-translate' : ''}>${esc(p.author || '未填写作者')}</p></div></div>${info}
    <div class="row-actions card-actions">${btn('阅读', 'open-project-reader', 'book', 'mini', `data-id="${p.id}" ${p.chapter_count ? '' : 'disabled'}`)}${btn('打开', 'open-project', '', 'mini', `data-id="${p.id}"`)}${btn('编辑', 'edit-project-manage', '', 'mini', `data-id="${p.id}"`)}${btn('删除', 'delete-project-manage', 'trash', 'mini', `data-id="${p.id}"`)}</div></div>`;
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
async function goHome(push = true) {
  selected.clear(); projectSelected.clear();
  state.view = 'home'; state.manage = false; state.project = null; state.reading = null; state.tab = 'chapters'; state.search = ''; state.page = 1;
  await refreshProjects(); renderHome(); $('#sidebar').classList.remove('open');
  setRoute('/', push);
}
async function openProject(id, push = true) {
  selected.clear();
  await api('/projects/' + id + '/activity', 'POST');
  const [project, chapters, logs, reading] = await Promise.all([api('/projects/' + id), api('/projects/' + id + '/chapters'), api('/projects/' + id + '/logs'), api('/projects/' + id + '/reading')]);
  state.view = 'project'; state.manage = false; state.project = project; state.chapters = chapters; state.logs = logs; state.reading = reading; state.tab = 'chapters'; state.search = ''; state.page = 1;
  await refreshProjects(); renderProject(); $('#sidebar').classList.remove('open');
  setRoute('/projects/' + id, push);
}
function parseRoute(pathname) {
  const read = /^\/projects\/(\d+)\/read\/?$/.exec(pathname || '');
  if (read) return { view: 'project', id: Number(read[1]), read: true };
  const match = /^\/projects\/(\d+)\/?$/.exec(pathname || '');
  if (match) return { view: 'project', id: Number(match[1]) };
  if (/^\/changelog\/?$/.test(pathname || '')) return { view: 'changelog' };
  if (/^\/storage\/?$/.test(pathname || '')) return { view: 'storage' };
  return { view: 'home' };
}
function setRoute(path, push = true) {
  if (typeof history === 'undefined' || typeof location === 'undefined' || location.pathname === path) return;
  if (push) history.pushState({}, '', path); else history.replaceState({}, '', path);
}
async function applyRoute() {
  const route = parseRoute(location.pathname);
  try {
    if (route.view === 'project') {
      if (!route.read) await closeReader(false);
      await openProject(route.id, false);
      if (route.read && !reader) await openReader(false);
    } else {
      await closeReader(false);
      if (route.view === 'changelog') openChangelog(false);
      else if (route.view === 'storage') await openStorage(false);
      else await goHome(false);
    }
  } catch (error) {
    toast(error.message);
    setRoute('/', false);
    await goHome(false).catch(() => {});
  }
}
async function openProjectReader(id) {
  await openProject(id);
  await openReader();
}
async function reloadProject() {
  const id = state.project.id;
  const [chapters, logs] = await Promise.all([api('/projects/' + id + '/chapters'), api('/projects/' + id + '/logs')]);
  state.chapters = chapters; state.logs = logs;
  const existing = new Set(chapters.map(c => c.id));
  for (const id of selected) if (!existing.has(id)) selected.delete(id);
  await refreshProjects(); renderProject();
}
const PAGE_SIZE = 50;
function visibleChapters() {
  const query = state.search.trim().toLowerCase();
  return state.chapters.filter(c => c.title.toLowerCase().includes(query));
}
function chapterPageCount() { return Math.max(1, Math.ceil(visibleChapters().length / PAGE_SIZE)); }
function clampPage() { state.page = Math.min(Math.max(1, state.page || 1), chapterPageCount()); }
function pageChapters() {
  clampPage();
  const start = (state.page - 1) * PAGE_SIZE;
  return visibleChapters().slice(start, start + PAGE_SIZE);
}
function chapterPager() {
  const total = visibleChapters().length, pages = chapterPageCount();
  if (pages <= 1) return '';
  const from = (state.page - 1) * PAGE_SIZE + 1, to = Math.min(total, state.page * PAGE_SIZE);
  return `<div class="chapter-pager"><span class="subtle">第 ${from}–${to} 章，共 ${total} 章 · 第 ${state.page} / ${pages} 页</span><div class="actions">
    ${btn('首页', 'page-first', '', 'mini', state.page <= 1 ? 'disabled' : '')}${btn('上一页', 'page-prev', '', 'mini', state.page <= 1 ? 'disabled' : '')}${btn('下一页', 'page-next', '', 'mini', state.page >= pages ? 'disabled' : '')}${btn('末页', 'page-last', '', 'mini', state.page >= pages ? 'disabled' : '')}</div></div>`;
}
function renderChapterList() {
  const rows = $('#chapterRows');
  if (rows) rows.innerHTML = chapterRows();
  const pager = $('#chapterPager');
  if (pager) pager.innerHTML = chapterPager();
  syncSelection();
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
  const rows = pageChapters();
  return rows.length ? rows.map(c => {
    const i = state.chapters.indexOf(c);
    return `<div class="chapter-row" data-chapter-row="${c.id}"><span class="drag-handle" data-drag-handle title="按住拖动排序" aria-hidden="true">${icon('grip')}</span><input class="form-check-input chapter-check" type="checkbox" data-chapter-check="${c.id}" aria-label="选择 ${esc(c.title)}" ${selected.has(c.id) ? 'checked' : ''}><input class="chapter-number" type="number" min="1" max="${state.chapters.length}" value="${i + 1}" data-chapter-number="${c.id}" aria-label="${esc(c.title)} 的序号" title="输入序号后回车排序"><div class="row-title"><strong>${esc(c.title)}</strong><span class="subtle">${c.content.length.toLocaleString('zh-CN')} 字符</span></div>
      <div class="row-actions"><button class="mini" data-action="read" data-id="${c.id}">阅读</button><button class="mini" data-action="edit-chapter" data-id="${c.id}">编辑</button><button class="mini" data-action="delete-chapter" data-id="${c.id}">删除</button></div></div>`;
  }).join('') : `<div class="panel-empty">${query ? '没有匹配的章节' : '暂无章节，可新增或导入文本。'}</div>`;
}
function renderProject() {
  const p = state.project;
  $('#crumb').textContent = '小说书库 / ' + p.title;
  $('#main').innerHTML = `<div class="page-head"><div class="project-heading">${coverVisual(p, 'detail-cover')}<div><div class="eyebrow">Project workspace</div><h1>${esc(p.title)}</h1><p class="subtle"><span ${p.author ? 'data-no-translate' : ''}>${esc(p.author || '未填写作者')}</span> · <span>${state.chapters.length} 章</span></p><p class="subtle project-meta">最近内容变化：${fmtTime(p.content_updated_at)} · 阅读进度：${projectReadingText(state.chapters, state.reading)}</p>${p.description ? `<p class="subtle" data-no-translate>${esc(p.description)}</p>` : ''}</div></div>
    <div class="actions">${btn('项目设置', 'edit-project', 'edit')}${btn('阅读', 'reader', 'eye', 'btn-main')}${btn('导出', 'export', 'download')}</div></div>
    <div class="panel"><div class="tabs"><button class="tab ${state.tab === 'chapters' ? 'active' : ''}" data-action="tab-chapters">章节管理</button><button class="tab ${state.tab === 'logs' ? 'active' : ''}" data-action="tab-logs">处理记录</button></div>
    ${state.tab === 'chapters' ? `<div class="toolbar"><input class="form-control search" id="chapterSearch" placeholder="搜索章节标题" value="${esc(state.search)}"><div class="actions">
      ${btn('网页导入', 'web-import', 'link')}${btn('导入 HTML/TXT', 'import', 'upload')}${btn('清理', 'clean', 'clean')}${btn('新增章节', 'new-chapter', 'plus', 'btn-main')}</div></div><div class="bulk-bar" id="bulkBar">${selectionBar()}</div><div id="chapterRows">${chapterRows()}</div><div id="chapterPager">${chapterPager()}</div>` :
      (state.logs.length ? state.logs.map(l => `<div class="log-row"><span class="log-action">${esc(l.action)}</span><div class="row-title">${esc(l.detail)}</div><span class="subtle">${esc(fmtTime(l.created_at))}</span></div>`).join('') : '<div class="panel-empty">暂无处理记录</div>') }</div>`;
  if (state.tab === 'chapters') syncSelection();
}
function projectForm(edit = false, target = null) {
  const p = edit ? (target || state.project) : {};
  let savedId = edit ? p.id : null;
  const coverPreview = p.has_cover ? `${coverVisual(p)}<button type="button" class="cover-remove" data-action="remove-cover-preview" title="移除封面" aria-label="移除封面">${icon('close')}</button>` : '';
  const content = input('title', '项目名称', p.title, 'required maxlength="200"') + input('author', '作者', p.author, 'maxlength="100"') + area('description', '简介', p.description, 'maxlength="5000"') +
    `<div class="field"><label class="form-label" for="coverFile">书本封面</label><input class="form-control" id="coverFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif"><p class="subtle">JPG、PNG、WebP、GIF，最大 5 MB${p.has_cover ? '，点击封面右上角按钮可移除现有封面' : ''}</p>
    <div id="coverPreview" class="cover-preview">${coverPreview}</div></div>` +
    input('coverUrl', '网络图片直链（可选）', p.cover_url || '', 'type="url" placeholder="https://example.com/cover.jpg"') +
    '<p class="subtle" style="margin-bottom:12px">浏览器直接加载图片，仅保存网址。选择本地文件时优先使用本地文件。</p>';
  modal(edit ? '项目设置' : '新建小说项目', content + (edit ? `<div class="actions">${btn('删除项目', 'delete-project', 'trash', 'btn-plain', `data-id="${p.id}"`)}</div>` : ''), '保存', async form => {
    const cover = await readCoverFile($('#coverFile').files[0]);
    const coverUrl = String(form.get('coverUrl') || '').trim();
    const data = { title: form.get('title'), author: form.get('author'), description: form.get('description') };
    let result = await api(savedId ? '/projects/' + savedId : '/projects', savedId ? 'PUT' : 'POST', data);
    savedId = result.id;
    if (cover) result = await api('/projects/' + savedId + '/cover', 'PUT', { data: cover });
    else if ($('#coverPreview')?.dataset.remove === '1') result = await api('/projects/' + savedId + '/cover', 'DELETE');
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
function openChangelog(push = true) {
  selected.clear(); projectSelected.clear();
  state.view = 'changelog'; state.manage = false; state.project = null; state.reading = null;
  $('#crumb').textContent = '版本更新';
  renderSidebar();
  setRoute('/changelog', push);
  const groups = v => VERSION_SECTIONS.filter(([key]) => (v[key] || []).length).map(([key, label]) =>
    `<div class="version-group"><span class="version-cat ${key}">${label}</span><ul class="version-items">${v[key].map(item => `<li>${esc(item)}</li>`).join('')}</ul></div>`).join('');
  $('#main').innerHTML = `<div class="section-head"><div><div class="eyebrow">Changelog</div><h2>版本更新</h2><p class="subtle">记录墨栈每个版本的更新内容，按新增、优化、修复分类。</p></div></div>
    <div class="version-list">${VERSIONS.map(v => window.localizeVersion?.(v) || v).map((v, i) => `<article class="panel version-card"><div class="version-head"><span class="version-tag ${i === 0 ? 'latest' : ''}">V${v.version}</span>${i === 0 ? '<span class="version-badge">当前版本</span>' : ''}<span class="subtle">${esc(versionTime(v.date))}</span><strong>${esc(v.title)}</strong></div>${groups(v)}</article>`).join('')}</div>`;
  $('#sidebar').classList.remove('open');
}
function formatBytes(bytes) {
  const n = Math.max(0, Number(bytes) || 0);
  if (n < 1024) return n + ' B';
  const units = ['KB', 'MB', 'GB', 'TB'];
  const index = Math.min(Math.floor(Math.log(n) / Math.log(1024)) - 1, units.length - 1);
  return (n / Math.pow(1024, index + 1)).toFixed(2) + ' ' + units[index];
}
let storageRequest = 0;
async function openStorage(push = true) {
  const request = ++storageRequest;
  selected.clear(); projectSelected.clear();
  state.view = 'storage'; state.manage = false; state.project = null; state.reading = null;
  $('#crumb').textContent = '空间统计';
  renderSidebar();
  setRoute('/storage', push);
  $('#sidebar').classList.remove('open');
  $('#main').innerHTML = '<div class="panel-empty">正在统计本地空间…</div>';
  let data, backups;
  try {
    [data, backups] = await Promise.all([
      api('/storage', 'GET', undefined, { cache: 'no-store' }),
      api('/backups', 'GET', undefined, { cache: 'no-store' })
    ]);
  }
  catch (error) {
    if (state.view === 'storage' && request === storageRequest) $('#main').innerHTML = `<div class="empty-state"><h3>统计加载失败</h3><p class="subtle">${esc(error.message)}</p>${btn('重新统计', 'storage', 'clock', 'btn-main')}</div>`;
    return;
  }
  if (state.view !== 'storage' || request !== storageRequest) return;
  const rows = data.projects.map(p => {
    const percent = data.total_bytes ? Math.min(100, p.total_bytes / data.total_bytes * 100) : 0;
    return `<div class="storage-row">
      <div class="storage-row-head"><button class="storage-title" data-action="open-project" data-id="${p.id}">${esc(p.title)}</button>
      <strong title="${p.total_bytes} B">${formatBytes(p.total_bytes)}</strong></div>
      <div class="storage-track" aria-hidden="true"><span style="width:${percent}%"></span></div>
      <p class="subtle">数据库内容 ${formatBytes(p.data_bytes)} · 历史导出 ${formatBytes(p.export_bytes)} · 占总空间 ${percent.toFixed(1)}%</p>
    </div>`;
  }).join('');
  $('#main').innerHTML = `<div class="section-head"><div><div class="eyebrow">Local storage</div><h2>空间统计</h2><p class="subtle">查看小说数据和本地导出文件的空间占用。</p></div>
    ${btn('刷新统计', 'storage', 'clock', 'btn-soft')}</div>
    <div class="stats storage-stats">${stat('本地总大小', formatBytes(data.total_bytes), 'storage')}${stat('数据库文件', formatBytes(data.database_bytes), 'file')}${stat('小说数量', data.projects.length, 'book')}</div>
    <section class="panel backup-panel">
      <div class="storage-section-head"><div><h3>备份与恢复</h3><p class="subtle">备份包含小说、章节、封面、阅读进度、记录和导出文件。</p></div></div>
      <div class="actions backup-actions">
        ${btn('备份到本地', 'backup-local', 'storage', 'btn-main')}
        ${btn('导出备份', 'backup-export', 'download', 'btn-soft')}
        ${btn('导入备份', 'backup-import', 'upload', 'btn-soft')}
        <input type="file" id="backupFile" accept=".zip,application/zip" hidden>
      </div>
      <p class="subtle backup-help">本地备份保存在 data/backups。导入会合并为新项目，重复导入会产生副本。备份内容上限为 200 MB。</p>
      <div class="backup-list">${backups.length ? backups.map(b => `<div class="backup-row">
        <div><strong>${esc(fmtTime(b.createdAt, true))}</strong><p class="subtle">${formatBytes(b.bytes)}</p></div>
        <div class="actions"><a class="mini" href="/api/backups/${encodeURIComponent(b.name)}/download" download>${icon('download')}下载</a>
        ${btn('导入', 'backup-restore-local', 'upload', 'mini', `data-name="${esc(b.name)}"`)}</div></div>`).join('') : '<p class="subtle backup-help">暂无本地备份</p>'}</div>
    </section>
    <section class="panel"><div class="storage-section-head"><h3>每本小说</h3><span class="subtle">按占用大小排序</span></div>
      ${rows || '<div class="panel-empty">暂无小说项目</div>'}</section>
    <p class="subtle storage-note">总大小按本地数据文件实际大小统计。每本小说按数据库中的文本、封面等数据字节数和对应导出文件估算。数据库共享页面和其他文件计入总大小。</p>`;
}
async function restoreBackup(file, name) {
  if (!window.confirm(window.uiText?.('导入将把备份中的小说合并到书库，已有小说会保留。继续导入？') || '导入将把备份中的小说合并到书库，已有小说会保留。继续导入？')) return;
  let result;
  if (name) result = await api('/backups/' + encodeURIComponent(name) + '/import', 'POST');
  else {
    if (!file || file.size > 200 * 1024 * 1024) throw new Error('请选择不超过 200 MB 的 ZIP 备份');
    const response = await fetch('/api/backups/import', { method: 'POST', headers: { 'Content-Type': 'application/zip' }, body: file });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || '导入失败');
    result = body;
  }
  await refreshProjects();
  if (state.view === 'storage') await openStorage(false);
  toast(`已导入 ${result.projects} 本小说、${result.chapters} 章`);
}
document.addEventListener('change', async event => {
  if (event.target.id !== 'backupFile') return;
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try { await restoreBackup(file); } catch (error) { toast(error.message); }
});
function chapterForm(id) {
  const index = state.chapters.findIndex(x => x.id === id);
  const c = index >= 0 ? state.chapters[index] : {};
  const total = state.chapters.length;
  const max = index >= 0 ? total : total + 1;
  const position = index >= 0 ? index + 1 : total + 1;
  modal(id ? '编辑章节' : '新增章节', input('title', '章节标题', c.title, 'required maxlength="200"') +
    input('position', '序号', position, `type="number" min="1" max="${max}" step="1" required`) +
    `<p class="subtle" style="margin:-8px 0 14px">保存后按序号从小到大排列，1 表示最前面。</p>` +
    area('content', '正文', c.content, 'rows="14"'), '保存章节', async form => {
    const payload = Object.fromEntries(form);
    payload.position = Number(payload.position);
    await api(chapterPath(id), id ? 'PUT' : 'POST', payload);
    dialog.close(); await reloadProject(); toast('章节已保存');
  }, true);
}
function chapterPath(id) { return '/projects/' + state.project.id + '/chapters' + (id ? '/' + id : ''); }
function readChapter(id) {
  const i = state.chapters.findIndex(c => c.id === id), c = state.chapters[i];
  if (!c) return;
  const nav = [
    i > 0 ? btn('上一章', 'read', '', 'btn-soft', `data-id="${state.chapters[i - 1].id}"`) : '',
    i < state.chapters.length - 1 ? btn('下一章', 'read', '', 'btn-soft', `data-id="${state.chapters[i + 1].id}"`) : ''
  ].join('');
  modal(c.title, `<div class="reader">${esc(c.content || '（本章暂无正文）')}</div>${nav ? `<div class="actions" style="margin-top:16px">${nav}</div>` : ''}`, '', null, true);
  $('#dialogTitle').setAttribute('data-no-translate', '');
}
let reader = null;
const READER_DEFAULTS = { fontSize: 16, lineHeight: 1.9, width: 760, font: 'sans', palette: 'default', indent: true };
function readerSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem('novel-reader-settings') || '{}');
    const a = saved.appearance || {};
    const appearance = {
      fontSize: Math.min(28, Math.max(14, Number(a.fontSize) || 16)),
      lineHeight: Math.min(2.6, Math.max(1.4, Number(a.lineHeight) || 1.9)),
      width: Math.min(1200, Math.max(480, Number(a.width) || 760)),
      font: a.font === 'serif' ? 'serif' : 'sans',
      palette: ['default', 'white', 'sepia', 'dark'].includes(a.palette) ? a.palette : 'default',
      indent: a.indent !== false
    };
    return { auto: saved.auto === true, speed: Math.min(200, Math.max(10, Number(saved.speed) || 60)), appearance };
  } catch { return { auto: false, speed: 60, appearance: { ...READER_DEFAULTS } }; }
}
function saveReaderSettings() {
  try { localStorage.setItem('novel-reader-settings', JSON.stringify({ auto: reader.auto, speed: reader.speed, appearance: reader.appearance })); } catch {}
}
function appearanceControls(a) {
  const range = (key, label, min, max, step, unit) => `<div class="reader-setting"><label for="appearance-${key}">${label}<output id="value-${key}">${a[key]}${unit}</output></label>
    <input type="range" class="form-range" id="appearance-${key}" data-appearance="${key}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${a[key]}"></div>`;
  return `<div class="reader-setting"><label for="appearance-palette">阅读配色</label><select class="form-select" id="appearance-palette" data-appearance="palette">
    ${[['default','跟随主题'],['white','亮白'],['sepia','护眼米黄'],['dark','夜间']].map(([v,l]) => `<option value="${v}" ${a.palette === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="reader-setting"><label for="appearance-font">字体</label><select class="form-select" id="appearance-font" data-appearance="font">
    <option value="serif" ${a.font === 'serif' ? 'selected' : ''}>衬线</option><option value="sans" ${a.font === 'sans' ? 'selected' : ''}>无衬线</option></select></div>
    ${range('fontSize','字号',14,28,1,'px')}${range('lineHeight','行距',1.4,2.6,0.1,'')}${range('width','正文宽度',480,1200,20,'px')}
    <label class="reader-setting-check"><input type="checkbox" class="form-check-input" data-appearance="indent" ${a.indent ? 'checked' : ''}> 段首缩进</label>`;
}
function applyReaderAppearance() {
  if (!reader) return;
  const overlay = $('#readerOverlay'), a = reader.appearance;
  if (!overlay) return;
  overlay.dataset.palette = a.palette;
  overlay.dataset.font = a.font;
  overlay.dataset.indent = String(a.indent);
  overlay.style.setProperty('--read-size', a.fontSize + 'px');
  overlay.style.setProperty('--read-leading', a.lineHeight);
  overlay.style.setProperty('--read-width', a.width + 'px');
}
function relayoutReader() {
  if (!reader) return;
  const current = readerState(), scroll = $('#readerScroll');
  if (!current || !scroll) return;
  reader.heights.fill(0);
  reader.force = true;
  applyReaderAppearance();
  layoutReader();
  scroll.scrollTop = reader.offsets[current.index] + reader.heights[current.index] * current.position;
  renderReaderWindow();
  scroll.scrollTop = reader.offsets[current.index] + reader.heights[current.index] * current.position;
  onReaderScroll();
}
function readerParagraphs(text) {
  return String(text ?? '').split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => `<p>${esc(line)}</p>`).join('') || '<p>（本章暂无正文）</p>';
}
function estimateChapterHeight(chapter, charsPerLine) {
  const paragraphs = chapter.content.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  let height = 64;
  if (!paragraphs.length) return height + 42;
  for (const p of paragraphs) height += Math.max(1, Math.ceil(p.length / charsPerLine)) * reader.appearance.fontSize * reader.appearance.lineHeight + 12;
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
  const charsPerLine = Math.max(10, Math.floor(width / reader.appearance.fontSize));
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
  if (reader.saved && reader.saved.chapterId === current.chapterId && reader.saved.position === current.position) return reader.pendingSave;
  reader.saved = current;
  reader.pendingSave = api('/projects/' + state.project.id + '/reading', 'PUT', { chapterId: current.chapterId, position: current.position }).catch(() => {});
  return reader.pendingSave;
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
  if (event.code !== 'Space' || !reader || !reader.auto || event.target?.closest?.('input, select, button, textarea')) return;
  event.preventDefault();
  if (!event.repeat) pauseAutoRead();
});
document.addEventListener('keyup', event => {
  if (event.code !== 'Space' || !reader || !reader.auto || !reader.autoPaused) return;
  event.preventDefault();
  resumeAutoRead();
});
if (typeof window !== 'undefined') window.addEventListener('blur', () => { if (reader && reader.autoPaused) resumeAutoRead(); });
async function openReader(push = true) {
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
    saved: null, saveTimer: null, auto: false, autoPaused: false, speed: settings.speed, appearance: settings.appearance, raf: null, lastTick: 0, autoPos: 0, autoPx: 0, autoLast: null
  };
  const overlay = document.createElement('div');
  overlay.id = 'readerOverlay';
  overlay.className = 'reader-overlay';
  if (typeof window !== 'undefined' && window.matchMedia?.('(max-width: 650px)').matches) {
    overlay.classList.add('toc-hidden', 'settings-hidden');
  }
  overlay.innerHTML = `<div class="reader-bar"><button class="mini" data-action="reader-close">返回</button><button class="mini" data-action="reader-toc-toggle">目录</button><strong>${esc(state.project.title)}</strong><span class="subtle" id="readerProgress"></span><button class="mini" data-action="language-toggle" data-no-translate>中文 / EN</button><button class="mini" data-action="reader-settings-toggle">设置</button></div>
    <div class="reader-body"><aside class="reader-toc"><div class="reader-panel-head">目录</div><div class="reader-toc-list" id="readerTocList">${state.chapters.map((c, i) => `<button class="reader-toc-item" data-action="reader-jump" data-index="${i}">${i + 1}. ${esc(c.title)}</button>`).join('')}</div></aside>
    <div class="reader-scroll" id="readerScroll"><div class="reader-flow" id="readerFlow"><div id="readerWindow"></div></div></div>
    <aside class="reader-settings"><div class="reader-panel-head">设置</div>
      <div class="reader-settings-section"><h3>阅读外观</h3><div id="readerAppearanceControls">${appearanceControls(settings.appearance)}</div>
      <button type="button" class="mini" data-action="reader-appearance-reset">恢复外观默认值</button></div>
      <div class="reader-settings-section"><h3>自动翻阅</h3>
      <label class="form-check"><input class="form-check-input" type="checkbox" id="readerAuto" ${settings.auto ? 'checked' : ''}> <span class="form-check-label">自动阅读</span></label>
      <div class="field" style="margin-top:14px"><label class="form-label" for="readerSpeed">自动阅读速度：<span id="readerSpeedValue">${settings.speed}</span></label>
      <input type="range" class="form-range" id="readerSpeed" min="10" max="200" step="10" value="${settings.speed}"></div>
      <p class="subtle">开启后页面按设定速度自动向下滚动，到全书末尾自动停止。</p></div>
    </aside></div>`;
  document.body.append(overlay);
  applyReaderAppearance();
  document.body.style.overflow = 'hidden';
  setRoute('/projects/' + state.project.id + '/read', push);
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
if (typeof window !== 'undefined') {
  let readerResizeTimer;
  window.addEventListener('resize', () => {
    if (!reader) return;
    clearTimeout(readerResizeTimer);
    readerResizeTimer = setTimeout(relayoutReader, 150);
  });
}
async function closeReader(popHistory = true) {
  if (!reader) return;
  clearTimeout(reader.saveTimer);
  if (reader.raf) cancelAnimationFrame(reader.raf);
  await saveReaderProgress();
  const overlay = $('#readerOverlay');
  if (overlay) overlay.remove();
  document.body.style.overflow = '';
  reader = null;
  const readPath = state.project ? '/projects/' + state.project.id + '/read' : '';
  if (popHistory && typeof history !== 'undefined' && typeof location !== 'undefined' && location.pathname === readPath) {
    history.back();
    return;
  }
  if (!popHistory) return;
  await refreshProjects();
  if (state.view === 'project' && state.project) {
    state.reading = await api('/projects/' + state.project.id + '/reading').catch(() => null);
    renderProject();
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
  return String.raw`javascript:(async()=>{try{const origin='${origin}';const pack=async obj=>{const bytes=new TextEncoder().encode(JSON.stringify(obj));const toB64=u8=>{let s='';for(let i=0;i<u8.length;i+=32768)s+=String.fromCharCode.apply(null,u8.subarray(i,i+32768));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};if(typeof CompressionStream==='function'){const z=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());return 'gz.'+toB64(z)}return 'raw.'+toB64(bytes)};const b64img=async s=>{const r=await fetch(s);if(!r.ok)throw 0;const b=await r.blob();if(!/^image\//.test(b.type)||b.size>5242880)throw 0;return new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok({mime:b.type,data:String(f.result).split(',')[1]});f.onerror=no;f.readAsDataURL(b)})};if((document.contentType||'').startsWith('image/')){const payload={url:location.href,title:(document.title||'封面图片').slice(0,200),kind:'image',coverUrl:location.href};try{payload.cover=await b64img(location.href)}catch{}const code=await pack(payload);const w=window.open(origin+'/inbox-receive.html#'+code,'novel_inbox','width=460,height=420');if(!w)alert('浏览器拦截了弹出窗口，请允许墨栈弹出窗口后再点一次书签');return}const abs=u=>{try{return new URL(u,location.href).href}catch{return ''}};const same=u=>{try{return new URL(u).origin===location.origin}catch{return false}};const cleanUrl=u=>{const x=new URL(u);x.hash='';return x.href};const cur=cleanUrl(location.href);const atxt=a=>(a.textContent||'').replace(/\s+/g,' ').trim();const NAVTXT=/^(上一[章页节回话]|下一[章页节回话]|返回目录|回目录|目录|章节目录|加入书签|投推荐票|推荐本书|首页|尾页|末页|开始阅读|最新章节|查看目录|全部章节|点击阅读|阅读)$/;const CHTXT=/^(第\s*[0-9零〇一二三四五六七八九十百千万两]+\s*[章节回卷篇集话]|chapter\s*\d+|楔子|序章|序言|引子|前言|尾声|终章|后记|番外)/i;const linksFrom=doc=>{const seen=new Set(),out=[];for(const a of doc.querySelectorAll('a[href]')){const raw=a.getAttribute('href');if(!raw||raw.startsWith('javascript:'))continue;const h=abs(raw);if(!h||!same(h))continue;const x=cleanUrl(h);if(x===cur||seen.has(x))continue;const t=atxt(a);if(!t||t.length>80||NAVTXT.test(t)||!CHTXT.test(t))continue;seen.add(x);out.push({url:x,title:t})}return out};const decodeRes=async r=>{const buf=new Uint8Array(await r.arrayBuffer());const head=new TextDecoder('latin1').decode(buf.subarray(0,2048)).toLowerCase();let cs=(head.match(/charset=["']?([a-z0-9_-]+)/)||[])[1]||((r.headers.get('content-type')||'').toLowerCase().match(/charset=([a-z0-9_-]+)/)||[])[1]||'utf-8';if(cs==='gb2312'||cs==='gbk')cs='gb18030';try{return new TextDecoder(cs).decode(buf)}catch{return new TextDecoder('utf-8').decode(buf)}};const getDoc=async u=>{const r=await fetch(u,{credentials:'include'});if(!r.ok)throw new Error('HTTP '+r.status);return new DOMParser().parseFromString(await decodeRes(r),'text/html')};const wait=ms=>new Promise(r=>setTimeout(r,ms));const blocked=doc=>{const ti=doc.title||'';const t=(doc.body?doc.body.textContent:'').replace(/\s+/g,'');if(/登录|登陆|验证|安全检测|访问受限|访问频繁|请求过于频繁|稍后再试|人机验证|Cloudflare|Just a moment/i.test(ti))return true;if(t.length<600&&/(会员登陆|会员登录|用户登录|立即登录|登录后查看|请输入密码|用户名)/.test(t))return true;return false};let pace=350;const getChapter=async u=>{let last;for(let k=0;k<3;k++){try{const d=await getDoc(u);if(blocked(d))throw new Error('blocked');pace=Math.max(300,pace-50);return d}catch(e){last=e;pace=Math.min(3000,pace*2);await wait(1800*(k+1)+Math.random()*600)}}throw last};const cleanHtml=doc=>{doc.querySelectorAll('script,style,noscript,iframe,svg,template,canvas,video,audio,object,embed').forEach(n=>n.remove());return '<!doctype html>'+doc.documentElement.outerHTML};const cleanTxt=s=>String(s||'').replace(/\s+/g,' ').trim();const absAt=(u,base)=>{try{return new URL(u,base||location.href).href}catch{return ''}};const pickCover=(doc,base)=>{for(const sel of ['meta[property="og:image"]','meta[name="og:image"]','meta[property="twitter:image"]','meta[name="twitter:image"]']){const m=doc.querySelector(sel);if(m&&m.content)return {src:absAt(m.content,base),rank:2}}let best='',bs=0;for(const i of doc.images){const raw=i.currentSrc||i.src||i.getAttribute('data-src')||i.getAttribute('data-original')||'';if(!raw)continue;const hint=((i.className||'')+' '+(i.id||'')+' '+(i.alt||'')+' '+((i.parentElement&&((i.parentElement.className||'')+' '+(i.parentElement.id||'')))||''));let s=0;if(/cover|封面|fm/i.test(hint))s+=10;if(/book[-_]?(img|pic|cover|info)|封面/i.test(hint))s+=8;if(/cover|book|fm/i.test(raw))s+=4;const w=i.naturalWidth||i.width||0;if(w&&w<60)s-=10;if(s>bs){bs=s;best=raw}}return best&&bs>=4?{src:absAt(best,base),rank:1}:null};const extractInfo=doc=>{const out={author:'',authorRank:0,description:'',descriptionRank:0};const txt=doc.body?(doc.body.textContent||''):'';const ma=txt.match(/作\s*者\s*[：:]\s*([^\s|｜,，。\/、]{1,40})/);const metaA=doc.querySelector('meta[name="author"],meta[property="book:author"]');if(ma&&ma[1]){out.author=cleanTxt(ma[1]).slice(0,100);out.authorRank=2}else if(metaA&&metaA.content){out.author=cleanTxt(metaA.content).slice(0,100);out.authorRank=1}let desc='',rank=0;for(const sel of ['#intro','.intro','[id*="intro" i]','[class*="intro" i]','[id*="desc" i]','[class*="desc" i]','[class*="summary" i]','[class*="brief" i]','[class*="jianjie" i]']){for(const n of doc.querySelectorAll(sel)){const t=cleanTxt(n.textContent).replace(/^(内容)?简介\s*[：:]?\s*/,'');if(t.length>=15&&t.length<=3000){desc=t;rank=2;break}}if(desc)break}if(!desc){const m=txt.match(/(?:内容)?简介\s*[：:]\s*([\s\S]{10,3000}?)(?=\s*(?:最新章节|章节目录|目录|开始阅读|加入书架|章节列表|版权|Copyright)|$)/);if(m){desc=cleanTxt(m[1]);rank=2}}if(!desc){const md=doc.querySelector('meta[name="description"],meta[property="og:description"]');if(md&&cleanTxt(md.content).length>=10){desc=cleanTxt(md.content);rank=1}}out.description=desc.slice(0,5000);out.descriptionRank=rank;return out};const info={cover:'',coverRank:0,author:'',authorRank:0,description:'',descriptionRank:0};const absorb=(doc,base)=>{try{const c=pickCover(doc,base);if(c&&c.rank>info.coverRank){info.cover=c.src;info.coverRank=c.rank}const m=extractInfo(doc);if(m.author&&m.authorRank>info.authorRank){info.author=m.author;info.authorRank=m.authorRank}if(m.description&&m.descriptionRank>info.descriptionRank){info.description=m.description;info.descriptionRank=m.descriptionRank}}catch{}};const tip=document.createElement('div');tip.style.cssText='position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:rgba(10,20,16,.45)';const card=document.createElement('div');card.style.cssText='background:#203e34;color:#fff;padding:18px 24px;border-radius:12px;font:14px/1.7 sans-serif;box-shadow:0 12px 32px rgba(0,0,0,.35);max-width:80vw;min-width:240px;text-align:center';const label=document.createElement('div');label.textContent='准备抓取整本小说…';const bar=document.createElement('div');bar.style.cssText='margin-top:10px;height:6px;border-radius:3px;background:rgba(255,255,255,.2);overflow:hidden';const fill=document.createElement('div');fill.style.cssText='height:100%;width:0%;background:#7fd0a6;border-radius:3px;transition:width .2s';bar.appendChild(fill);card.appendChild(label);card.appendChild(bar);tip.appendChild(card);document.body.appendChild(tip);const setProgress=(text,percent)=>{label.textContent=text;fill.style.width=Math.max(0,Math.min(100,percent))+'%'};absorb(document,cur);const pages=[];let list=linksFrom(document);if(list.length<3){const cat=[...document.querySelectorAll('a[href]')].map(a=>({a,t:atxt(a)})).find(x=>/^(目录|章节目录|返回目录|查看目录|全部章节|正文目录|目录列表|查看全部章节|查看目录列表)$/.test(x.t)||(x.t.length<=8&&x.t.includes('目录')));if(cat){const cu=cleanUrl(abs(cat.a.getAttribute('href')));if(cu!==cur&&same(cu)){try{const cd=await getDoc(cu);absorb(cd,cu);list=linksFrom(cd)}catch{}}}}let skipped=0,aborted=false;if(list.length>=3){const results=new Array(list.length);let next=0,done=0,failed=0,streak=0;const worker=async()=>{for(;;){if(aborted)return;const i=next++;if(i>=list.length)return;const u=list[i].url;try{const d=await getChapter(u);absorb(d,u);results[i]={url:u,title:list[i].title,html:cleanHtml(d)};streak=0}catch{failed++;streak++;if(streak>=6)aborted=true}done++;setProgress('正在抓取整本小说：'+done+' / '+list.length+' 章'+(failed?'（失败 '+failed+' 页）':''),done/list.length*100);await wait(pace+Math.random()*250)}};await Promise.all(Array.from({length:Math.min(2,list.length)},worker));for(const r of results)if(r)pages.push(r);skipped=failed}if(!pages.length&&!aborted){let u=cur,doc=document;const seen=new Set([cur]);for(let n=0;n<1500;n++){if(n>0&&linksFrom(doc).length>=3)break;pages.push({url:u,title:atxt(doc.querySelector('h1')||{textContent:''})||document.title||'网页章节',html:cleanHtml(doc===document?document.cloneNode(true):doc)});const na=[...doc.querySelectorAll('a[href]')].find(a=>/^下一[章节页回话]|^下章$/.test(atxt(a)));let nu='';if(na){const h=abs(na.getAttribute('href'));if(h&&same(h)&&!seen.has(cleanUrl(h)))nu=cleanUrl(h)}if(!nu)break;seen.add(nu);setProgress('正在抓取：已抓 '+pages.length+' 章',Math.min(95,pages.length*2));try{doc=await getChapter(nu);u=nu;absorb(doc,u)}catch{break}}}if(!pages.length){try{tip.remove()}catch{}alert(aborted?'抓取失败：站点要求登录或限制了访问，请稍后重新点书签再试':'没有抓取到章节，请确认当前页面是小说章节页或目录页');return}window.__bmTimer=setInterval(()=>{window.__bmDot=(window.__bmDot||0)+1;setProgress('正在发送到墨栈'+'.'.repeat(window.__bmDot%4),100)},400);setProgress('正在发送到墨栈',100);const meta=p=>{const m=document.querySelector('meta[property="'+p+'"]');return m?m.content:''};const bookTitle=(meta('og:novel:book_name')||meta('og:book:name')||meta('og:title')||document.title||'网页小说').replace(/\s*[_|｜].*$/,'').trim().slice(0,200)||'网页小说';const src=info.cover;const payload={url:cur,title:bookTitle,pages,author:info.author,description:info.description,skipped};if(src){payload.coverUrl=src;try{payload.cover=await b64img(src)}catch{}}let code=await pack(payload);if(code.length>1400000&&payload.cover){delete payload.cover;code=await pack(payload)}if(code.length>48000000){clearInterval(window.__bmTimer);tip.remove();alert('小说内容过大，无法通过书签发送');return}const form=document.createElement('form');form.method='POST';form.action=origin+'/api/inbox/book';const input=document.createElement('input');input.type='hidden';input.name='data';input.value=code;form.appendChild(input);document.body.appendChild(form);form.submit();setTimeout(()=>form.remove(),2000)}catch{try{clearInterval(window.__bmTimer);tip.remove()}catch{}alert('发送失败：请确认墨栈已启动并允许本地访问')}})()`;
}
function inboxRows() {
  return state.inbox.length ? state.inbox.map(item => {
    const label = item.kind === 'image' ? '封面图片' : item.kind === 'book' ? `整本 · ${item.chapter_count || 0} 章` : Math.max(1, Math.round(item.size / 1024)) + ' KB';
    return `<div class="log-row"><div class="row-title"><strong>${esc(item.title || (item.kind === 'image' ? '封面图片' : '未命名网页'))}</strong><span class="subtle">${esc(item.url)}</span></div>
    <span class="subtle">${label}</span>
    <div class="row-actions">${item.kind === 'image' ? `<button class="mini" type="button" data-action="inbox-cover" data-id="${item.id}">设为封面</button>` : `<button class="mini" type="button" data-action="inbox-import" data-id="${item.id}">导入</button>`}<button class="mini" type="button" data-action="inbox-delete" data-id="${item.id}">移除</button></div></div>`;
  }).join('')
    : '<div class="panel-empty">暂无待导入网页</div>';
}
async function refreshInbox() {
  state.inbox = await api('/inbox');
  const list = $('#inboxList');
  if (list) list.innerHTML = inboxRows();
}
function webForm() {
  modal('网页导入', `<p class="subtle" style="margin-bottom:12px">有些网站有 Cloudflare 等验证，墨栈服务端抓不到。这时让你的浏览器自己打开小说页面，再用一个小书签把整本小说“寄”回墨栈解析，步骤如下：</p>
    <div class="field"><label class="form-label">第 1 步：添加「发送到墨栈」书签（只做一次）</label>
      <ol class="subtle" style="margin:6px 0 8px;padding-left:18px;line-height:1.8">
        <li>点下面的「复制书签代码」按钮，出现“书签代码已复制”提示即可。</li>
        <li>在浏览器书签栏的空白处右键，选「添加网页…」（Edge 为「添加此页…」，Firefox 为「添加书签…」）；书签栏没显示的话先按 <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>B</kbd> 打开。</li>
        <li>名称填「发送到墨栈」，网址一栏粘贴（<kbd>Ctrl</kbd> + <kbd>V</kbd>）刚复制的代码，点保存。</li>
      </ol>
      <p class="subtle" style="margin:0 0 8px">注意：不要用拖拽按钮的方式添加——部分浏览器会把墨栈网址存成书签，点了只会打开墨栈。如果之前这样加过，请删掉旧书签重新按上面步骤添加。</p>
      <div class="actions">${btn('复制书签代码', 'copy-bookmarklet', 'copy', 'btn-main')}</div></div>
    <div class="field"><label class="form-label">第 2 步：在小说页面上点这个书签</label>
      <ol class="subtle" style="margin:6px 0 0;padding-left:18px;line-height:1.8">
        <li>在浏览器打开这部小说的任意章节页（或目录页），等正文显示出来。</li>
        <li>点一下书签栏里的「发送到墨栈」，页面中央会显示抓取进度和进度条，书签会自动翻页把整本小说抓完；抓完后显示“正在发送到墨栈”，随后当前标签页跳到墨栈提示页显示“已发送到墨栈：书名”，点页面上的「返回小说页」可回到刚才的小说页面。</li>
        <li>如果页面里找不到目录和「下一章」链接，就只发送当前页面。</li>
      </ol></div>
    <div class="field"><label class="form-label">第 3 步：在下面列表里点「导入」</label>
      <p class="warn-text" style="margin:0 0 8px">回到墨栈这个窗口，点下面的「刷新列表」，刚发送的小说才会出现在列表里（列表不会自动刷新），再点「导入」。</p>
      <p class="subtle" style="margin:0 0 8px">导入会把整本小说按章节顺序加入本项目；抓取时会自动识别书籍的封面、作者和简介并写入项目（项目里已有的内容不会被覆盖）。如果封面没有识别到，可打开书的详情页或封面图片地址，同样点一次书签，列表里出现“封面图片”后点「设为封面」。</p>
      <div id="inboxList">${inboxRows()}</div>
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
  const key = event.target.dataset?.appearance;
  if (reader && key && event.target.type === 'range') {
    const output = $('#value-' + key);
    if (output) output.textContent = event.target.value + (event.target.dataset.unit || '');
  }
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
    <div class="export-options">${btn('导出 TXT', 'export-txt', 'download', 'btn-soft')}${btn('导出 EPUB', 'export-epub', 'download', 'btn-soft')}</div>
    <p class="subtle" style="margin:14px 0 8px">手机上用「阅读」等阅读软件：可生成局域网链接和二维码，手机扫码或在阅读软件里填链接即可直接导入，重新导出后自动获取最新内容。</p>
    <div class="actions">${btn('同步到手机', 'share-phone', 'link', 'btn-main')}</div>`, '', null, true);
}
async function shareForm() {
  if (!state.chapters.length) { toast('请先添加章节'); return; }
  let data;
  try { data = await api('/share/' + state.project.id); } catch (error) { toast(error.message); return; }
  const blocks = data.links.map(l => `
    <div class="share-block">
      ${data.links.length > 1 ? `<p class="subtle share-note">网络地址：${esc(l.base)}</p>` : ''}
      <div class="share-grid">
        <div class="share-item"><strong>TXT（${data.chapter_count} 章）</strong><img class="share-qr" src="${esc(l.txtQr)}" alt="TXT 二维码"><code>${esc(l.txt)}</code>${btn('复制 TXT 链接', 'copy-share', 'copy', 'mini', `data-url="${esc(l.txt)}"`)}</div>
        <div class="share-item"><strong>EPUB（${data.chapter_count} 章）</strong><img class="share-qr" src="${esc(l.epubQr)}" alt="EPUB 二维码"><code>${esc(l.epub)}</code>${btn('复制 EPUB 链接', 'copy-share', 'copy', 'mini', `data-url="${esc(l.epub)}"`)}</div>
      </div>
    </div>`).join('');
  const lanNote = data.lan ? '' : '<p class="warn-text" style="margin-bottom:10px">未检测到局域网地址（电脑可能没连 Wi-Fi / 有线网络），手机暂时无法访问，请检查网络后重新打开本窗口。</p>';
  modal('同步到手机（阅读 App）', `${lanNote}
    <p class="subtle" style="margin-bottom:10px">让手机和电脑连接同一 Wi-Fi：用「阅读」书库右上角的导入 / 添加网络书籍功能填写下面任意一个链接，或用手机浏览器扫二维码下载后选「阅读」打开。链接固定不变，修改章节或重新导出后，手机端再次打开会自动获取最新内容。</p>
    <p class="subtle" style="margin-bottom:12px">首次连接若手机打不开，请在电脑上允许 Windows 防火墙放行 Node.js（专用网络）。</p>
    ${blocks}`, '', null, true);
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
    if (state.project && ids.includes(state.project.id)) { await goHome(false); }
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
  if (event.target.id === 'chapterSearch') { state.search = event.target.value; state.page = 1; renderChapterList(); }
  else if (event.target.id === 'readerSpeed' && reader) {
    reader.speed = Math.min(200, Math.max(10, Number(event.target.value) || 60));
    const label = $('#readerSpeedValue');
    if (label) label.textContent = reader.speed;
    saveReaderSettings();
  }
});
document.addEventListener('change', event => {
  const el = event.target;
  if (reader && el.dataset?.appearance) {
    const key = el.dataset.appearance;
    if (!(key in READER_DEFAULTS)) return;
    reader.appearance[key] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value;
    relayoutReader();
    saveReaderSettings();
  } else if (el.id === 'selectAll') {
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
      case 'language-toggle': window.setUiLanguage?.(window.getUiLanguage() === 'en' ? 'zh' : 'en'); break;
      case 'home': await goHome(); break;
      case 'toggle-manage': state.manage = !state.manage; if (!state.manage) projectSelected.clear(); renderHome(); break;
      case 'changelog': openChangelog(); break;
      case 'storage': await openStorage(state.view !== 'storage'); break;
      case 'backup-local': {
        el.disabled = true;
        try {
          await api('/backups/local', 'POST');
          if (state.view === 'storage') await openStorage(false);
          toast('本地备份已保存');
        } finally { el.disabled = false; }
        break;
      }
      case 'backup-export': {
        const link = document.createElement('a');
        link.href = '/api/backups/export'; link.download = 'mozhan-library.zip';
        document.body.append(link); link.click(); link.remove();
        break;
      }
      case 'backup-import': $('#backupFile')?.click(); break;
      case 'backup-restore-local':
        el.disabled = true;
        try { await restoreBackup(null, el.dataset.name); } finally { el.disabled = false; }
        break;
      case 'theme-settings': themeForm(); break;
      case 'pick-accent': saveTheme({ ...themeSettings(), accent: el.dataset.accent }); themeForm(); break;
      case 'pick-mode': saveTheme({ ...themeSettings(), mode: el.dataset.mode }); themeForm(); break;
      case 'project-clear': projectSelected.clear(); syncProjectSelection(); break;
      case 'projects-delete': confirmDeleteProjects([...projectSelected]); break;
      case 'edit-project-manage': projectForm(true, state.projects.find(p => p.id === id)); break;
      case 'delete-project-manage': confirmDeleteProjects([id]); break;
      case 'open-project': await openProject(id); break;
      case 'open-project-reader': await openProjectReader(id); break;
      case 'new-project': projectForm(); break;
      case 'edit-project': projectForm(true); break;
      case 'remove-cover-preview': {
        const preview = $('#coverPreview');
        if (!preview) break;
        preview.dataset.original = preview.innerHTML;
        preview.dataset.remove = '1';
        preview.innerHTML = `<div class="cover-removed"><span>保存后将移除封面</span><button type="button" class="mini" data-action="undo-remove-cover">撤销</button></div>`;
        break;
      }
      case 'undo-remove-cover': {
        const preview = $('#coverPreview');
        if (!preview) break;
        delete preview.dataset.remove;
        preview.innerHTML = preview.dataset.original || '';
        delete preview.dataset.original;
        break;
      }
      case 'close': dialog.close(); break;
      case 'tab-chapters': state.tab = 'chapters'; renderProject(); break;
      case 'page-first': state.page = 1; renderChapterList(); break;
      case 'page-prev': state.page -= 1; renderChapterList(); break;
      case 'page-next': state.page += 1; renderChapterList(); break;
      case 'page-last': state.page = chapterPageCount(); renderChapterList(); break;
      case 'tab-logs': state.tab = 'logs'; renderProject(); break;
      case 'new-chapter': chapterForm(); break;
      case 'edit-chapter': chapterForm(id); break;
      case 'read': readChapter(id); break;
      case 'reader': await openReader(); break;
      case 'reader-close': await closeReader(); break;
      case 'reader-jump': jumpToChapter(Number(el.dataset.index)); break;
      case 'reader-toc-toggle': $('#readerOverlay')?.classList.toggle('toc-hidden'); relayoutReader(); break;
      case 'reader-settings-toggle': $('#readerOverlay')?.classList.toggle('settings-hidden'); relayoutReader(); break;
      case 'reader-appearance-reset':
        if (reader) {
          reader.appearance = { ...READER_DEFAULTS };
          relayoutReader();
          $('#readerAppearanceControls').innerHTML = appearanceControls(reader.appearance);
          saveReaderSettings();
        }
        break;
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
      case 'share-phone': await shareForm(); break;
      case 'copy-share': {
        const url = el.dataset.url || '';
        try { await navigator.clipboard.writeText(url); toast('链接已复制'); } catch { toast('复制失败，请手动复制链接'); }
        break;
      }
      case 'copy-bookmarklet': {
        await navigator.clipboard.writeText(bookmarkletCode());
        toast('书签代码已复制，请粘贴到书签的网址栏');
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
document.addEventListener('ui-language-change', () => {
  if (state.view === 'changelog') openChangelog(false);
  if (reader) onReaderScroll();
});
if (typeof location !== 'undefined' && typeof window !== 'undefined') {
  window.addEventListener('popstate', () => { if (dialog.open) dialog.close(); applyRoute(); });
  applyRoute();
} else {
  goHome().catch(error => { $('#main').innerHTML = '<div class="empty-state">无法加载书库，请刷新页面重试。</div>'; toast(error.message); });
}
