const express = require('express');
const os = require('node:os');
const QRCode = require('qrcode');
const { requireProject } = require('./helpers');

function lanAddresses() {
  const virtual = /vmware|virtualbox|vbox|vethernet|hyper-v|wsl|docker|loopback|tailscale|zerotier|radmin/i;
  const real = [], all = [];
  for (const [name, entries] of Object.entries(os.networkInterfaces())) {
    for (const entry of entries || []) {
      if (entry.family !== 'IPv4' || entry.internal) continue;
      if (!all.includes(entry.address)) all.push(entry.address);
      if (!virtual.test(name) && !real.includes(entry.address)) real.push(entry.address);
    }
  }
  return real.length ? real : all;
}

module.exports = function shareRoutes(store) {
  const router = express.Router();
  const exportUrl = (host, port, project, type) => {
    const name = (project.title || 'book').replace(/[\\/:*?"<>|]/g, '_').slice(0, 60) || 'book';
    return `http://${host}:${port}/api/export/${project.id}/${encodeURIComponent(name)}.${type}`;
  };
  router.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  router.get('/:id', (req, res) => {
    const project = requireProject(store, req.params.id);
    const port = req.socket.localPort || Number(process.env.PORT) || 3000;
    const hosts = lanAddresses();
    const targets = hosts.length ? hosts : ['localhost'];
    const chapterCount = store.db.prepare('SELECT COUNT(*) AS n FROM chapters WHERE project_id = ?').get(project.id).n;
    res.json({
      title: project.title,
      chapter_count: chapterCount,
      lan: hosts.length > 0,
      hosts,
      links: targets.map(host => ({
        host,
        base: `http://${host}:${port}`,
        txt: exportUrl(host, port, project, 'txt'),
        epub: exportUrl(host, port, project, 'epub'),
        txtQr: `/api/share/${project.id}/qr?type=txt&host=${encodeURIComponent(host)}`,
        epubQr: `/api/share/${project.id}/qr?type=epub&host=${encodeURIComponent(host)}`
      }))
    });
  });
  router.get('/:id/qr', async (req, res) => {
    const project = requireProject(store, req.params.id);
    const port = req.socket.localPort || Number(process.env.PORT) || 3000;
    const type = req.query.type === 'epub' ? 'epub' : 'txt';
    const host = String(req.query.host || '').replace(/[^0-9a-zA-Z.:\-]/g, '') || 'localhost';
    const svg = await QRCode.toString(exportUrl(host, port, project, type), { type: 'svg', margin: 1, width: 220 });
    res.type('image/svg+xml').send(svg);
  });
  return router;
};
module.exports.lanAddresses = lanAddresses;
