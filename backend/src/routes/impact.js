import { siswa, id } from '../middleware/checks.js';

const levels = [
  [500, 'Sarana Hero'],
  [300, 'Changemaker'],
  [150, 'Guardian'],
  [50, 'Contributor'],
  [0, 'Observer'],
];
export function impact(app, { query, one }) {
  app.get('/api/impact', siswa, async ({ user }, res) => {
    const data = await one('impact', [user.id]);
    data.level = levels.find(([min]) => data.poin >= min)[1];
    data.badge = await query('badges', [user.id]);
    res.json(data);
  });
  app.get('/api/impact/poin', siswa, async (req, res) => {
    res.json(
      await query('points', [req.user.id, (id(req.query.page ?? 1) - 1) * 30]),
    );
  });
}
