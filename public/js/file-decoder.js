function decodeNovelFile(buffer, preferred = 'auto', html = false) {
  const bytes = new Uint8Array(buffer);
  const decode = (encoding, fatal = true) => new TextDecoder(encoding, { fatal }).decode(bytes).replace(/^\uFEFF/, '');
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return decode('utf-8');
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return decode('utf-16le');
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return decode('utf-16be');
  if (preferred !== 'auto') return decode(preferred);

  if (html) {
    const head = new TextDecoder('windows-1252').decode(bytes.subarray(0, 8192));
    const metas = head.match(/<meta\b[^>]*>/gi) || [];
    for (const meta of metas) {
      const charset = /charset\s*=\s*["']?\s*([a-z0-9_-]+)/i.exec(meta)?.[1];
      if (charset) {
        try { return decode(charset); } catch { /* 尝试其他可用编码 */ }
      }
    }
  }
  try { return decode('utf-8'); }
  catch { return decode('gb18030'); }
}

function detectNovelFormat(text) {
  const sample = String(text).slice(0, 16384);
  if (/<(?:!doctype\s+html\b|html\b|body\b|article\b|main\b)/i.test(sample)) return 'html';
  if (/<(?:div|p|h[1-6])(?:\s[^>]*|)>[\s\S]*?<\/(?:div|p|h[1-6])\s*>/i.test(sample)) return 'html';
  return 'txt';
}

if (typeof module !== 'undefined' && module.exports) module.exports = { decodeNovelFile, detectNovelFormat };
