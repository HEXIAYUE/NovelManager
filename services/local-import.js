const cheerio = require('cheerio');

const CHAPTER_HEADING = /^(?:第\s*[零〇一二三四五六七八九十百千万两\d]+\s*[章节回篇]|(?:chapter|chap\.)\s*\d+|序章|序言|楔子|引子|前言|尾声|终章|后记|番外(?:篇)?)(?:$|[\s:：、.．\-—·][^\n]{0,60})$/i;
const VOLUME_HEADING = /^(?:第\s*[零〇一二三四五六七八九十百千万两\d]+\s*[卷部集]|卷\s*[零〇一二三四五六七八九十百千万两\d]+|(?:volume|vol\.)\s*\d+|(?:正文|vip)\s*卷)(?:$|[\s:：、.．\-—·][^\n]{0,60})$/i;
const BOOK_META = /(?:^|[\s，,。；;、|｜])(?:书名|作者|类别|分类|状态|字数|更新时间|最后更新|简介|内容简介|文案|标签|主角|又名|来源|连载|出版社|最新章节|总点击|总推荐)[：:]/;
const NOISE_TAGS = 'script, style, noscript, nav, header, footer, iframe, aside, form, button, select, textarea, svg, template';
const NOISE_TOKEN = /^(?:ad|ads|advert|advertisement|banner|nav|navbar|navigation|menu|footer|sidebar|aside|comment|comments|share|recommend|recommendation|related|rank|ranking|copyright|breadcrumb|pagination|pager|toolbar|search|login|popup|modal)(?:[-_].*)?$/i;
const PROMO_LINE = /(?:一秒记住|请记住本书|记住本站|本站域名|首发域名|无弹窗|手机版阅读|手机用户请|最新章节列表|全文免费阅读|免费阅读无弹窗)/;
const DOMAIN_LINE = /[a-z0-9-]+\.(?:com|net|cc|org|info|la|tw|vip|top)\b/i;
const NAV_LINE = /^(?:上一[章页]|下一[章页]|返回目录|回目录|目录|章节目录|加入书签|投推荐票|推荐本书|首页|尾页|末页)(?:[\s|｜·,，/]+(?:上一[章页]|下一[章页]|返回目录|回目录|目录|章节目录|加入书签|投推荐票|推荐本书|首页|尾页|末页))*$/;

function isJunkLine(line) {
  if (!line || line.length > 80) return false;
  if (NAV_LINE.test(line)) return true;
  return PROMO_LINE.test(line) || (DOMAIN_LINE.test(line) && /(?:更新|阅读|记住|本站|最新|最快|首发|手机)/.test(line));
}

function isBookHeader(text) {
  return BOOK_META.test(text) || (text.length <= 40 && !/[。！？!?，,；;…]/.test(text));
}

function splitText(input, fallback = '正文') {
  const text = String(input).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  if (!text) return [];
  const result = [];
  let title = fallback, lines = [], found = false;
  const flush = leading => {
    const body = lines.join('\n').trim();
    if (!body || (leading && isBookHeader(body))) return;
    result.push({ title, content: body });
  };
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (VOLUME_HEADING.test(trimmed)) continue;
    if (CHAPTER_HEADING.test(trimmed)) {
      flush(!found);
      title = trimmed; lines = []; found = true;
    } else lines.push(line);
  }
  flush(false);
  return result;
}

function pageTitle($) {
  const heading = $('h1').first().text().trim();
  if (heading) return heading;
  const raw = $('title').text().trim();
  return raw.split(/\s*[_|｜]\s*|\s+[-—–]\s+/)[0].trim() || raw;
}

function isNoiseElement(node) {
  const tokens = `${node.attr('id') || ''} ${node.attr('class') || ''}`.split(/\s+/).filter(Boolean);
  return tokens.some(token => NOISE_TOKEN.test(token));
}

function pickContent($) {
  const scored = [];
  $('article, main, div, section, td, body').each((_, el) => {
    const node = $(el);
    let source = node;
    if (node.find('h1, h2, h3, h4, h5, h6').length) {
      source = node.clone();
      source.find('h1, h2, h3, h4, h5, h6').remove();
    }
    const text = source.text().replace(/\s+/g, '');
    const linkText = node.find('a').text().replace(/\s+/g, '');
    const plain = text.length - linkText.length;
    if (plain < 2) return;
    const prose = (text.match(/[。！？!?…]/g) || []).length;
    scored.push({ node, length: text.length, depth: node.parents().length, score: plain - linkText.length * 0.5 + prose * 2 });
  });
  if (!scored.length) return null;
  const best = Math.max(...scored.map(item => item.score));
  const cutoff = best > 0 ? best * 0.85 : best;
  return scored.filter(item => item.score >= cutoff).sort((a, b) => a.length - b.length || b.depth - a.depth)[0].node;
}

function extractHtmlPage(html, fallback = '网页章节') {
  const $ = cheerio.load(html);
  $(NOISE_TAGS).remove();
  const bodyLength = $('body').text().replace(/\s+/g, '').length;
  $('[id], [class]').each((_, el) => {
    const node = $(el);
    if (!isNoiseElement(node)) return;
    if (node.text().replace(/\s+/g, '').length > bodyLength * 0.6) return;
    node.remove();
  });
  const title = pageTitle($) || fallback;
  const content = pickContent($);
  if (!content) throw new Error('未能识别本地 HTML 的正文区域');
  content.find('br').replaceWith('\n');
  content.find('p, div, li, tr, h1, h2, h3, h4, h5, h6, blockquote, section, article').each((_, el) => { $(el).append('\n'); });
  const text = content.text().replace(/\n[ \t　]+/g, '\n').replace(/\n{2,}/g, '\n').trim().split('\n').filter(line => !isJunkLine(line.trim())).join('\n').trim();
  if (!text) throw new Error('HTML 正文为空');
  return { title: title.slice(0, 200), text };
}

function importHtml(html, fallback = '网页章节') {
  const page = extractHtmlPage(html, fallback);
  return splitText(page.text, page.title);
}

function importHtmlPages(pages) {
  const ordered = [...pages].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true }));
  const numbers = ordered.map(p => /^(.*?第)(\d+)(章.*)$/i.exec(p.name));
  if (numbers.every(Boolean) && numbers.every(m => m[1] === numbers[0][1] && m[3] === numbers[0][3])) {
    for (let i = 1; i < numbers.length; i++) {
      if (Number(numbers[i][2]) !== Number(numbers[i - 1][2]) + 1) {
        throw new Error('文件页码不连续，请补齐缺失文件后合并');
      }
    }
  }
  const chapters = [];
  for (const file of ordered) {
    const page = extractHtmlPage(file.html, file.name);
    const lines = page.text.split('\n');
    const firstHeading = lines.findIndex(line => CHAPTER_HEADING.test(line.trim()));
    let prefix = firstHeading < 0 ? lines.join('\n').trim() : lines.slice(0, firstHeading).join('\n').trim();
    if (chapters.length) {
      if (prefix) chapters[chapters.length - 1].content += '\n\n' + prefix;
    } else if (prefix && !isBookHeader(prefix)) {
      chapters.push({ title: firstHeading < 0 ? page.title : '前段', content: prefix });
    }
    if (firstHeading < 0) continue;
    let current = null, body = [];
    const flush = () => {
      if (current) chapters.push({ title: current, content: body.join('\n').trim() });
      body = [];
    };
    for (const line of lines.slice(firstHeading)) {
      const trimmed = line.trim();
      if (CHAPTER_HEADING.test(trimmed)) { flush(); current = trimmed; }
      else if (!VOLUME_HEADING.test(trimmed)) body.push(line);
    }
    flush();
  }
  return chapters;
}

module.exports = { splitText, importHtml, importHtmlPages };
