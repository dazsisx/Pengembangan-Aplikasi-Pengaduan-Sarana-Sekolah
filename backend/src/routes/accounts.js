import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { createUser } from '../db.js';

import { admin, text, fail } from '../middleware/checks.js';
export function accounts(app, { query, one, secret }) {
  app.post('/api/login', async (req, res) => {
    const user = await one('login', [text(req.body.login).toLowerCase()]);
    const password = req.body.password;
    if (
      !user ||
      !user.aktif ||
      typeof password !== 'string' ||
      Buffer.byteLength(password) > 72 ||
      !(await bcrypt.compare(password, user.password_hash))
    )
      fail(401, 'Login gagal');
    if (user.role === 'admin') await one('admin.login', [user.id, {}]);
    res.json({
      token: jwt.sign({ sub: user.id, ver: user.versi }, secret, {
        expiresIn: '8h',
      }),
      role: user.role,
    });
  });
  app.use('/api', async (req, res, next) => {
    let claims;
    try {
      const token = req.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
      claims = jwt.verify(token, secret, { algorithms: ['HS256'] });
    } catch {
      fail(401, 'Silakan login kembali');
    }
    req.user = await one('profile', [claims.sub, claims.ver ?? 0]);
    if (!req.user) fail(401, 'Akun tidak tersedia');
    next();
  });
  app.get('/api/me', (req, res) => res.json(req.user));
  app.post('/api/siswa', admin, async ({ body, user }, res) => {
    res.status(201).json(
      await createUser(
        query,
        {
          login: text(body.login),
          nama: text(body.nama),
          kelas: text(body.kelas),
          password: body.password,
        },
        'siswa',
        user.id,
      ),
    );
  });
}
