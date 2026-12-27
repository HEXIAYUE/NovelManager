const express = require('express');
const path = require('node:path');
const { openDatabase, createStore } = require('./database/db');
const projectRoutes = require('./routes/projects');
const chapterRoutes = require('./routes/chapters');
const exportRoutes = require('./routes/export');
const inboxRoutes = require('./routes/inbox');
const storageRoutes = require('./routes/storage');
const backupRoutes = require('./routes/backups');
const shareRoutes = require('./routes/share');

function createApp({ database = openDatabase(), exportDir = path.join(__dirname, 'data', 'exports') } = {}) {
  const app = express();
  const store = createStore(database);
  app.use(express.json({ limit: '15mb' }));
  app.use('/api/inbox', inboxRoutes(store));
  app.use('/api/storage', storageRoutes(store, { dataDir: path.join(__dirname, 'data'), exportDir }));
  app.use('/api/backups', backupRoutes(store, { backupDir: path.join(__dirname, 'data', 'backups'), exportDir }));
  app.use('/api/projects', projectRoutes(store));
  app.use('/api/projects/:projectId/chapters', chapterRoutes(store));
  app.use('/api/export', exportRoutes(store));
  app.use('/api/share', shareRoutes(store));
  app.get('/vendor/bootstrap.min.css', (_req, res) => res.sendFile(path.join(__dirname, 'node_modules', 'bootstrap', 'dist', 'css', 'bootstrap.min.css')));
  app.use(express.static(path.join(__dirname, 'public')));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/vendor') || path.extname(req.path)) return next();
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });
  app.use('/api', (_req, res) => res.status(404).json({ error: '接口不存在' }));
  app.use((error, _req, res, _next) => {
    const status = error.status || (error.type === 'entity.too.large' ? 413 : 500);
    if (status >= 500) console.error(error);
    res.status(status).json({ error: status >= 500 ? '服务器处理失败' : error.message });
  });
  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || '0.0.0.0';
  createApp().listen(port, host, () => {
    console.log(`小说整理工具已启动：http://localhost:${port}`);
    if (host === '0.0.0.0') {
      for (const address of shareRoutes.lanAddresses()) console.log(`手机同步（同一局域网）：http://${address}:${port}`);
    }
  });
}
module.exports = { createApp };
