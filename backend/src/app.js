import { administration } from './admin/routes.js';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { accounts } from './routes/accounts.js';
import { explore } from './routes/explore.js';
import { support } from './routes/support.js';
import { impact } from './routes/impact.js';
import { compare } from './routes/compare.js';
import { reports } from './routes/reports.js';
export function createApp(query, images, secret) {
  const app = express();
  app.disable('x-powered-by');
  app.use(
    cors({ origin: process.env.WEB_ORIGIN || 'http://localhost:3000' }),
    express.json({ limit: '32kb' }),
  );
  app.use((req, res, next) => {
    req.body ??= {};
    res.set('Cache-Control', 'no-store');
    next();
  });
  const one = async (...args) => (await query(...args))[0];

  const deps = { query, one, images, secret };
  accounts(app, deps);
  administration(app, deps);
  explore(app, deps);
  support(app, deps);
  impact(app, deps);
  compare(app, deps);
  reports(app, deps);
  app.use((err, req, res, next) => {
    if (err.exposeMessage)
      return res.status(err.status).json({ error: err.message });
    if (err.code === 'P0002')
      return res
        .status(409)
        .json({ error: 'Periksa status laporan atau tugas aktif petugas' });
    if (err.code === '23505')
      return res.status(409).json({ error: 'Data sudah ada' });
    if (
      err instanceof multer.MulterError ||
      err.status === 400 ||
      err.status === 413 ||
      err.code === '23514' ||
      err.code === '23503' ||
      String(err.code).startsWith('22')
    )
      return res.status(400).json({ error: 'Periksa data atau ukuran file' });
    console.error('Kesalahan layanan', err.code || err.name);
    res.status(500).json({ error: 'Layanan gagal memproses permintaan' });
  });
  return app;
}
