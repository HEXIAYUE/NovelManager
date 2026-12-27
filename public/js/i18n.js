(() => {
  const dictionary = new Map(`
墨栈 · 小说整理工作台|Mozhan · Novel Workspace
墨栈首页|Mozhan home
工作空间|Workspace
小说书库|Novel library
空间统计|Storage
项目列表|Projects
新建项目|New project
本地工作空间|Local workspace
本地运行|Running locally
外观设置|Appearance settings
外观|Appearance
版本更新|Changelog
展开侧栏|Open sidebar
小说整理工作台|Novel workspace
可通过爬虫获取在线小说，或导入本地小说，集中管理小说项目，整理章节与文本，轻松导出完整作品。|Manage novels, organize chapters and text, and export complete books.
小说项目|Projects
章节总数|Chapters
正文字符|Characters
我的小说|My novels
勾选多个项目可批量删除，也可编辑项目信息|Select projects to delete in bulk or edit their details.
选择项目继续整理|Choose a project to continue.
完成管理|Done managing
批量管理|Manage projects
书库还没有小说|Your library is empty
创建第一个项目，然后导入或编写章节。|Create a project, then import or write chapters.
创建第一个项目|Create your first project
未填写作者|Unknown author
最近更新|Last updated
最近内容变化时间|Last content update
最近内容变化|Last content update
阅读进度|Reading progress
未开始阅读|Not started
点击进入项目编辑|Open project editor
点击编辑项目|Edit project
点击编辑|Click to edit
阅读|Read
打开|Open
编辑|Edit
删除|Delete
全选|Select all
全选当前列表|Select current list
清空选择|Clear selection
删除选中|Delete selected
清理选中|Clean selected
导出选中|Export selected
新增章节|Add chapter
新建小说项目|New novel project
项目设置|Project settings
项目名称|Project name
作者|Author
简介|Description
书本封面|Book cover
封面预览|Cover preview
移除现有封面|Remove current cover
移除封面|Remove cover
网络图片直链（可选）|Cover image URL (optional)
JPG、PNG、WebP、GIF，最大 5 MB|JPG, PNG, WebP, GIF, up to 5 MB
浏览器直接加载图片，仅保存网址。选择本地文件时优先使用本地文件。|The browser loads the image URL. A selected local file takes priority.
删除项目|Delete project
保存|Save
关闭|Close
带|With
的为必填项|marks a required field
必填|Required
章节管理|Chapters
处理记录|Activity log
网页导入|Web import
导入 HTML/TXT|Import HTML/TXT
清理|Clean
章节标题|Chapter title
正文|Text
保存章节|Save chapter
编辑章节|Edit chapter
上一章|Previous chapter
下一章|Next chapter
首页|First
上一页|Previous
下一页|Next
末页|Last
暂无章节，可新增或导入文本。|No chapters yet. Add or import text.
没有匹配的章节|No matching chapters
搜索章节标题|Search chapter titles
导出整本小说|Export novel
导出 TXT|Export TXT
导出 EPUB|Export EPUB
导出|Export
导入|Import
导入章节|Import chapters
导入本地 HTML/TXT|Import local HTML/TXT
内容格式|Content format
自动识别|Auto detect
文件编码|File encoding
选择本地文件（支持多选）|Select local files (multiple supported)
或粘贴文本 / HTML 源码|Or paste text / HTML
可多选连续网页文件，程序按文件名排序并合并跨页章节。请一次选齐同一部小说的连续页面。|Select consecutive pages together. Files are sorted by name and chapters spanning pages are merged.
新增|Added
优化|Improved
修复|Fixed
当前版本|Current version
记录墨栈每个版本的更新内容，按新增、优化、修复分类展示。|Changes by release, grouped into additions, improvements and fixes.
刷新统计|Refresh statistics
正在统计本地空间…|Calculating local storage…
统计加载失败|Could not load statistics
重新统计|Retry
本地总大小|Total local storage
数据库文件|Database files
小说数量|Novels
每本小说|Storage by novel
按占用大小排序|Sorted by size
备份与恢复|Backup and restore
备份包含小说、章节、封面、阅读进度、记录和导出文件。|Backups include novels, chapters, covers, reading progress, logs and legacy exports.
备份到本地|Save local backup
导出备份|Download backup
导入备份|Import backup
本地备份保存在 data/backups。导入会合并为新项目，重复导入会产生副本。备份内容上限为 200 MB。|Local backups are saved in data/backups. Import creates new projects, including duplicates if imported again. Backup limit is 200 MB.
下载|Download
暂无本地备份|No local backups
数据库内容|Database content
历史导出|Legacy exports
占总空间|of total storage
总大小按本地数据文件实际大小统计。每本小说按数据库中的文本、封面等数据字节数和对应导出文件估算。数据库共享页面和其他文件计入总大小。|Total storage uses actual file sizes. Per novel sizes estimate text, covers and legacy exports. Shared database pages and other files are included in the total.
查看小说数据和本地导出文件的空间占用。|View space used by novels and legacy exports.
阅读外观|Reading appearance
阅读配色|Reading colors
跟随主题|Follow theme
亮白|White
护眼米黄|Sepia
夜间|Night
字体|Font
衬线|Serif
无衬线|Sans serif
字号|Font size
行距|Line spacing
正文宽度|Text width
段首缩进|Paragraph indent
恢复外观默认值|Reset appearance
自动翻阅|Auto scroll
自动阅读|Auto reading
自动阅读速度|Auto reading speed
开启后页面按设定速度自动向下滚动，到全书末尾自动停止。|Scroll down automatically at the selected speed until the end of the book.
返回|Back
目录|Contents
设置|Settings
主题色|Accent color
显示模式|Display mode
浅色|Light
深色|Dark
跟随系统|System
设置保存在本机浏览器，下次打开自动生效。|Settings are saved in this browser.
松绿|Pine green
靛蓝|Indigo
暮紫|Purple
暖橙|Orange
玫瑰|Rose
湖蓝|Cyan
确认删除|Confirm deletion
确认清理|Confirm cleanup
清理全部章节|Clean all chapters
广告关键词（每行一个，匹配整行删除）|Ad keywords (one per line, removes matching lines)
合并多余空行|Merge extra blank lines
删除重复行（可能影响有意重复的内容）|Remove duplicate lines (may affect intentional repetition)
网页地址|Web address
我已获准使用此网页内容|I have permission to use this content
抓取并导入|Fetch and import
刷新列表|Refresh list
复制书签代码|Copy bookmark code
设为封面|Set cover
移除|Remove
封面图片|Cover image
未命名网页|Untitled page
暂无待导入网页|No pages waiting to import
请求失败|Request failed
导出失败|Export failed
本地备份已保存|Local backup saved
项目已保存|Project saved
章节已保存|Chapter saved
封面已更新|Cover updated
已删除|Deleted
请选择不超过 200 MB 的 ZIP 备份|Select a ZIP backup up to 200 MB
导入失败|Import failed
备份格式无效或版本不受支持|Invalid or unsupported backup
统计加载失败|Could not load statistics
导入将把备份中的小说合并到书库，已有小说会保留。继续导入？|Import novels as new projects while keeping existing ones. Continue?
请先添加章节|Add chapters first
请先导入章节|Import chapters first
暂无处理记录|No activity yet
暂无项目|No projects
暂无|None
本章暂无正文|This chapter has no text
（本章暂无正文）|This chapter has no text
全书完|End of book
已到全书末尾，自动阅读已停止|End of book. Auto reading stopped.
导出 TXT 时会带前言|TXT includes the description as a preface
必填项|Required fields
按住拖动排序|Drag to reorder
输入序号后回车排序|Enter a number and press Enter to reorder
保存后按序号从小到大排列，1 表示最前面。|Chapters are sorted by sequence number on save. 1 is first.
清理会直接修改所选范围的正文。建议先导出备份。|Cleanup modifies the selected text. Export a backup first.
请选择 5 MB 以内的图片|Select an image up to 5 MB.
已开始导出选中章节|Selected chapters are downloading.
书签代码已复制，请粘贴到书签的网址栏|Bookmark code copied. Paste it into the bookmark URL field.
文件编码无法识别，请手动选择编码后重试|Could not detect the encoding. Select it manually and retry.
无法加载书库，请刷新页面重试。|Could not load the library. Refresh to retry.
有些网站有 Cloudflare 等验证，墨栈服务端抓不到。这时让你的浏览器自己打开小说页面，再用一个小书签把整本小说“寄”回墨栈解析，步骤如下：|For pages that require browser verification, open the page in your browser and use the bookmark to send the book to Mozhan. Follow these steps.
第 1 步：添加「发送到墨栈」书签（只做一次）|Step 1 · Add the “Send to Mozhan” bookmark once
点下面的「复制书签代码」按钮，出现“书签代码已复制”提示即可。|Click “Copy bookmark code” below and wait for the confirmation.
在浏览器书签栏的空白处右键，选「添加网页…」（Edge 为「添加此页…」，Firefox 为「添加书签…」）；书签栏没显示的话先按|Right-click the empty bookmark bar and add a bookmark. Press
名称填「发送到墨栈」，网址一栏粘贴|Name it “Send to Mozhan” and paste the copied code into the URL field
注意：不要用拖拽按钮的方式添加——部分浏览器会把墨栈网址存成书签，点了只会打开墨栈。如果之前这样加过，请删掉旧书签重新按上面步骤添加。|Add the bookmark manually. If an older bookmark opens Mozhan instead of sending the page, replace it using these steps.
第 2 步：在小说页面上点这个书签|Step 2 · Use the bookmark on the book page
在浏览器打开这部小说的任意章节页（或目录页），等正文显示出来。|Open a chapter or contents page and wait for the text to load.
点一下书签栏里的「发送到墨栈」，页面中央会显示抓取进度和进度条，书签会自动翻页把整本小说抓完；抓完后显示“正在发送到墨栈”，随后当前标签页跳到墨栈提示页显示“已发送到墨栈：书名”，点页面上的「返回小说页」可回到刚才的小说页面。|Click “Send to Mozhan” in the bookmark bar. The page shows collection and sending progress. After confirmation, use “Return to book page” to go back.
如果页面里找不到目录和「下一章」链接，就只发送当前页面。|If no contents or next-chapter link is found, only the current page is sent.
第 3 步：在下面列表里点「导入」|Step 3 · Click “Import” in the list below
回到墨栈这个窗口，点下面的「刷新列表」，刚发送的小说才会出现在列表里（列表不会自动刷新），再点「导入」。|Return to Mozhan, click “Refresh list” to see the book, then click “Import”.
导入会把整本小说按章节顺序加入本项目。需要封面时：打开书的详情页或封面图片地址，同样点一次书签，列表里出现“封面图片”后点「设为封面」。|Import adds chapters in order. To add a cover, send its image page with the same bookmark, then select “Set cover”.
提示：当前项目没有本地封面。只填了网络封面链接时，EPUB 会尝试由服务器下载，若被目标站点拦截（如 Cloudflare 验证）将没有封面；可在项目设置上传本地封面，或用网页导入里的书签在封面图片页抓取封面。|This project has no local cover. Online covers may be unavailable during EPUB export. Upload a cover in project settings or add one through web import.
TXT 通用，开头会带“前言”写入简介；EPUB 会把封面、书名、作者和简介写入电子书，导入阅读软件可直接显示封面。|TXT includes the description as a preface. EPUB includes the cover, title, author and description for reading apps.
点击封面右上角按钮可移除现有封面|Use the button on the cover to remove it
无法加载书库，请刷新页面重试。|Could not load the library. Refresh to retry.
已开始导出 TXT|TXT download started.
已开始导出 EPUB|EPUB download started.
Novel workspace|Novel workspace
Project workspace|Project workspace
Local storage|Local storage
Changelog|Changelog
`.trim().split('\n').map(line => {
    const i = line.indexOf('|');
    return [line.slice(0, i), line.slice(i + 1)];
  }));

  let language = 'zh';
  try { language = localStorage.getItem('mozhan-language') === 'en' ? 'en' : 'zh'; } catch {}
  const originals = new WeakMap();
  const attributes = new WeakMap();
  const skip = 'script,style,textarea,code,pre,svg,[data-no-translate],.reader-chapter,.reader,.reader-toc-list,.reader-bar strong,.book-cover,.card-book h3,.project-heading h1,.chapter-row .row-title strong,.side-project-open > span,.storage-title,.log-row .row-title';
  function translate(text) {
    if (language !== 'en') return text;
    if (dictionary.has(text)) return dictionary.get(text);
    const patterns = [
      [/^已选 (\d+) 项$/, m => 'Selected ' + m[1] + ' projects'],
      [/^已选 (\d+) 章$/, m => 'Selected ' + m[1] + ' chapters'],
      [/^(\d+) 章$/, m => m[1] + ' chapters'],
      [/^(\d+) 字符$/, m => m[1] + ' characters'],
      [/^第 (\d+) \/ (\d+) 章 · (\d+)%$/, m => 'Chapter ' + m[1] + ' / ' + m[2] + ' · ' + m[3] + '%'],
      [/^最近更新 (.+)$/, m => 'Last updated ' + m[1]],
      [/^编辑项目 (.+)$/, m => 'Edit project ' + m[1]],
      [/^选择 (.+)$/, m => 'Select ' + m[1]],
      [/^已导入 (\d+) 本小说、(\d+) 章$/, m => 'Imported ' + m[1] + ' novels, ' + m[2] + ' chapters'],
      [/^已导入 (\d+) 章$/, m => 'Imported ' + m[1] + ' chapters'],
      [/^已删除 (\d+) 个项目$/, m => 'Deleted ' + m[1] + ' projects'],
      [/^已删除 (\d+) 章$/, m => 'Deleted ' + m[1] + ' chapters'],
      [/^已修改 (\d+) 章$/, m => 'Updated ' + m[1] + ' chapters'],
      [/^小说书库 \/ (.+)$/, m => 'Novel library / ' + m[1]],
      [/^第 (\d+) \/ (\d+) 章 · (.*)$/, m => 'Chapter ' + m[1] + ' / ' + m[2] + ' · ' + m[3]],
      [/^第 (\d+)–(\d+) 章，共 (\d+) 章 · 第 (\d+) \/ (\d+) 页$/, m => 'Chapters ' + m[1] + '–' + m[2] + ' of ' + m[3] + ' · Page ' + m[4] + ' / ' + m[5]],
      [/^已开始导出 (TXT|EPUB)$/, m => m[1] + ' download started.'],
      [/^清理选中的 (\d+) 章$/, m => 'Clean ' + m[1] + ' selected chapters'],
      [/^整本 · (\d+) 章$/, m => 'Full book · ' + m[1] + ' chapters'],
      [/^(.+) 的序号$/, m => m[1] + ' sequence number'],
      [/^请输入 1 到 (\d+) 之间的序号$/, m => 'Enter a sequence number between 1 and ' + m[1]],
      [/^最近内容变化：(.+) · 阅读进度：(.*)$/, m => 'Last content update: ' + m[1] + ' · Reading progress: ' + translate(m[2])],
      [/^确定永久删除选中的 (\d+) 章吗？此操作无法撤销。$/, m => 'Permanently delete ' + m[1] + ' selected chapters? This cannot be undone.'],
      [/^确定删除“(.+)”吗？此操作无法撤销。$/, m => 'Delete “' + m[1] + '”? This cannot be undone.']
    ];
    for (const [pattern, format] of patterns) {
      const match = text.match(pattern);
      if (match) return format(match);
    }
    return text;
  }
  function updateText(node) {
    const current = node.nodeValue;
    let record = originals.get(node);
    if (!record || current !== record.rendered) record = { source: current, rendered: current };
    const match = record.source.match(/^(\s*)([\s\S]*?)(\s*)$/);
    const rendered = match[1] + translate(match[2]) + match[3];
    record.rendered = rendered;
    originals.set(node, record);
    if (current !== rendered) node.nodeValue = rendered;
  }
  function updateAttributes(el) {
    let saved = attributes.get(el);
    if (!saved) { saved = new Map(); attributes.set(el, saved); }
    for (const key of ['title', 'aria-label', 'placeholder', 'alt']) {
      if (!el.hasAttribute(key)) continue;
      const current = el.getAttribute(key);
      let record = saved.get(key);
      if (!record || current !== record.rendered) record = { source: current, rendered: current };
      const rendered = translate(record.source);
      record.rendered = rendered;
      saved.set(key, record);
      if (current !== rendered) el.setAttribute(key, rendered);
    }
  }
  const observer = new MutationObserver(() => schedule());
  let pending = false;
  function observe() {
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });
  }
  function render() {
    observer.disconnect();
    document.documentElement.lang = language === 'en' ? 'en' : 'zh-CN';
    document.title = language === 'en' ? 'Mozhan · Novel Workspace' : '墨栈 · 小说整理工作台';
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node.nodeType === 1) return node.matches(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeType === 3) updateText(node);
      else updateAttributes(node);
    }
    observe();
  }
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; render(); });
  }
  window.uiText = translate;
  window.getUiLanguage = () => language;
  window.setUiLanguage = value => {
    language = value === 'en' ? 'en' : 'zh';
    try { localStorage.setItem('mozhan-language', language); } catch {}
    render();
    document.dispatchEvent(new CustomEvent('ui-language-change', { detail: language }));
  };
  document.getElementById('languageToggle')?.addEventListener('click', () => window.setUiLanguage(language === 'en' ? 'zh' : 'en'));
  render();
})();
