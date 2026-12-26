class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
function requireProject(store, id) {
  const item = store.project(id);
  if (!item) throw new HttpError(404, '项目不存在');
  return item;
}
function requireChapter(store, projectId, id) {
  requireProject(store, projectId);
  const item = store.chapter(projectId, id);
  if (!item) throw new HttpError(404, '章节不存在');
  return item;
}
function field(value, label, max, required = false) {
  if (value == null && !required) return '';
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) {
    throw new HttpError(400, `${label}不能为空或超出长度限制`);
  }
  return value;
}
function selectedChapters(store, projectId, ids) {
  requireProject(store, projectId);
  if (!Array.isArray(ids) || !ids.length || ids.some(id => !Number.isSafeInteger(id)) || new Set(ids).size !== ids.length) {
    throw new HttpError(400, '请选择有效章节');
  }
  const wanted = new Set(ids);
  const chapters = store.chapters(projectId).filter(c => wanted.has(c.id));
  if (chapters.length !== ids.length) throw new HttpError(404, '部分章节不存在，请刷新后重试');
  return chapters;
}
module.exports = { HttpError, requireProject, requireChapter, field, selectedChapters };
