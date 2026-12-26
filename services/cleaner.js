function cleanText(input, options = {}) {
  let text = String(input).replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
  const patterns = (options.adLines || '').split('\n').map(s => s.trim()).filter(Boolean);
  let lines = text.split('\n').map(line => line.trimEnd());
  if (patterns.length) lines = lines.filter(line => !patterns.some(p => line.includes(p)));
  if (options.deduplicate) {
    const seen = new Set();
    lines = lines.filter(line => {
      const key = line.trim();
      if (!key) return true;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  text = lines.join('\n');
  if (options.blankLines !== false) text = text.replace(/\n{3,}/g, '\n\n');
  return text.trim();
}
module.exports = { cleanText };
