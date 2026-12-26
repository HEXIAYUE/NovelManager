const axios = require('axios');
const { importHtml } = require('./local-import');

async function importWebPage(url) {
  let address;
  try { address = new URL(url); } catch { throw new Error('网页地址无效'); }
  if (!['http:', 'https:'].includes(address.protocol)) throw new Error('请输入 HTTP 或 HTTPS 网页地址');

  let response;
  try {
    response = await axios.get(address.href, {
      timeout: 15000,
      maxContentLength: 5 * 1024 * 1024,
      responseType: 'arraybuffer'
    });
  } catch (error) {
    const status = error.response?.status;
    if (status === 403) throw new Error('目标网站拒绝访问（HTTP 403），请使用获准取得的本地文件');
    throw new Error(status ? `目标网站返回 HTTP ${status}` : '无法连接目标网站');
  }
  const contentType = String(response.headers['content-type'] || '');
  const charset = /charset=([^\s;]+)/i.exec(contentType)?.[1] || 'utf-8';
  let html;
  try { html = new TextDecoder(charset).decode(response.data); }
  catch { throw new Error('网页字符编码无法识别'); }
  return importHtml(html).map(item => ({ ...item, source: address.href }));
}

module.exports = { importWebPage };
