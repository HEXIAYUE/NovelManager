const { test } = require('node:test');
const assert = require('node:assert/strict');
const { decodeNovelFile, detectNovelFormat } = require('../public/js/file-decoder');

test('根据内容识别 HTML 和 TXT', () => {
  assert.equal(detectNovelFormat('<!doctype html><html><body><p>正文</p></body></html>'), 'html');
  assert.equal(detectNovelFormat('<div><p>正文</p></div>'), 'html');
  assert.equal(detectNovelFormat('第一章 开始\n正文中有 1 < 2。'), 'txt');
});

test('识别 GBK HTML 声明和无声明文本', () => {
  const chinese = Buffer.from([0xd6, 0xd0, 0xce, 0xc4]);
  const html = Buffer.concat([Buffer.from('<meta charset="gb2312"><p>'), chinese, Buffer.from('</p>')]);
  assert.equal(decodeNovelFile(html, 'auto', true), '<meta charset="gb2312"><p>中文</p>');
  assert.equal(decodeNovelFile(chinese), '中文');
});

test('识别 UTF-8 和 UTF-16 BOM，支持手动编码', () => {
  assert.equal(decodeNovelFile(Buffer.from('小说', 'utf8'), 'auto', true), '小说');
  const utf16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('小说', 'utf16le')]);
  assert.equal(decodeNovelFile(utf16), '小说');
  assert.equal(decodeNovelFile(Buffer.from([0xd6, 0xd0, 0xce, 0xc4]), 'gb18030'), '中文');
});
