const crypto = require('node:crypto');
const axios = require('axios');
const JSZip = require('jszip');

function buildText(project, chapters) {
  const header = [project.title, project.author ? `作者：${project.author}` : ''].filter(Boolean).join('\n');
  const blocks = [header];
  if ((project.description || '').trim()) blocks.push(`前言\n${project.description.trim()}`);
  blocks.push(...chapters.map(c => `${c.title}\n\n${c.content}`));
  return blocks.join('\n\n').replace(/\r?\n/g, '\r\n') + '\r\n';
}

const escapeXml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[ch]);
const COVER_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp' };

function imageType(bytes) {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes.length >= 6 && ['GIF87a', 'GIF89a'].includes(bytes.toString('ascii', 0, 6))) return 'image/gif';
  if (bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

async function fetchCoverImage(url) {
  const { origin } = new URL(url);
  const response = await axios.get(url, {
    timeout: 12000, responseType: 'arraybuffer', maxContentLength: 5 * 1024 * 1024,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
      Accept: 'image/avif,image/webp,image/png,image/*,*/*;q=0.8',
      Referer: origin + '/'
    }
  });
  const data = Buffer.from(response.data || []);
  if (!data.length || data.length > 5 * 1024 * 1024) return null;
  const type = imageType(data);
  return type ? { data, type } : null;
}

function paragraphs(text) {
  return String(text ?? '').split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => `<p>${escapeXml(line)}</p>`).join('\n');
}

function xhtmlPage(title, body) {
  return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="zh-CN" lang="zh-CN">
<head><meta http-equiv="Content-Type" content="application/xhtml+xml; charset=utf-8"/><title>${escapeXml(title)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head>
<body>
<h2>${escapeXml(title)}</h2>
${body}
</body>
</html>
`;
}

async function resolveCover(project, cover) {
  if (cover?.cover_data?.length) {
    const data = Buffer.from(cover.cover_data);
    const type = imageType(data) || (COVER_TYPES[cover.cover_mime] ? cover.cover_mime : 'image/jpeg');
    return { data, type, ext: COVER_TYPES[type] };
  }
  if (!project.cover_url) return null;
  try {
    const fetched = await fetchCoverImage(project.cover_url);
    return fetched ? { ...fetched, ext: COVER_TYPES[fetched.type] } : null;
  } catch { return null; }
}

async function buildEpub(project, chapters, cover) {
  const description = (project.description || '').trim();
  const coverInfo = await resolveCover(project, cover);
  const uuid = `urn:uuid:${crypto.randomUUID()}`;
  const zip = new JSZip();
  const manifest = ['<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>', '<item id="css" href="style.css" media-type="text/css"/>'];
  const spine = [];
  const navPoints = [];

  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
  zip.file('META-INF/container.xml', `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>
`);
  zip.file('OEBPS/style.css', 'body{margin:5%;line-height:1.8;}h2{font-size:1.3em;margin:1em 0;text-align:center;}p{text-indent:2em;margin:0.4em 0;}');

  if (coverInfo) {
    const name = `cover.${coverInfo.ext}`;
    zip.file(`OEBPS/${name}`, coverInfo.data);
    manifest.push(`<item id="cover-image" href="${name}" media-type="${coverInfo.type}"/>`, '<item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>');
    zip.file('OEBPS/cover.xhtml', xhtmlPage(project.title, `<div style="text-align:center"><img src="${name}" alt="${escapeXml(project.title)}"/></div>`));
    spine.push('<itemref idref="cover" linear="yes"/>');
  }
  if (description) {
    manifest.push('<item id="preface" href="preface.xhtml" media-type="application/xhtml+xml"/>');
    zip.file('OEBPS/preface.xhtml', xhtmlPage('前言', paragraphs(description)));
    spine.push('<itemref idref="preface"/>');
    navPoints.push(`<navPoint id="preface" playOrder="${navPoints.length + 1}"><navLabel><text>前言</text></navLabel><content src="preface.xhtml"/></navPoint>`);
  }
  chapters.forEach((chapter, index) => {
    const id = `chapter-${index + 1}`;
    const href = `${id}.xhtml`;
    manifest.push(`<item id="${id}" href="${href}" media-type="application/xhtml+xml"/>`);
    zip.file(`OEBPS/${href}`, xhtmlPage(chapter.title, paragraphs(chapter.content)));
    spine.push(`<itemref idref="${id}"/>`);
    navPoints.push(`<navPoint id="${id}" playOrder="${navPoints.length + 1}"><navLabel><text>${escapeXml(chapter.title)}</text></navLabel><content src="${href}"/></navPoint>`);
  });

  const metadata = [
    `<dc:title>${escapeXml(project.title)}</dc:title>`,
    project.author ? `<dc:creator opf:role="aut">${escapeXml(project.author)}</dc:creator>` : '',
    '<dc:language>zh-CN</dc:language>',
    `<dc:identifier id="BookId">${uuid}</dc:identifier>`,
    description ? `<dc:description>${escapeXml(description)}</dc:description>` : '',
    coverInfo ? '<meta name="cover" content="cover-image"/>' : ''
  ].filter(Boolean).join('\n    ');
  zip.file('OEBPS/content.opf', `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="BookId" version="2.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf">
    ${metadata}
  </metadata>
  <manifest>
    ${manifest.join('\n    ')}
  </manifest>
  <spine toc="ncx">
    ${spine.join('\n    ')}
  </spine>
  ${coverInfo ? '<guide><reference type="cover" title="封面" href="cover.xhtml"/></guide>' : ''}
</package>
`);
  zip.file('OEBPS/toc.ncx', `<?xml version="1.0" encoding="utf-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head><meta name="dtb:uid" content="${uuid}"/></head>
  <docTitle><text>${escapeXml(project.title)}</text></docTitle>
  <navMap>
    ${navPoints.join('\n    ')}
  </navMap>
</ncx>
`);
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

module.exports = { buildText, buildEpub, imageType, fetchCoverImage };
