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
    const data = await one(
      `select count(*)::int as laporan,
 count(*) filter(where status='selesai')::int as selesai,
 count(*) filter(where status='diproses')::int as diproses,
 (select coalesce(sum(poin),0)::int from facilink.riwayat_poin where siswa_id=$1) as poin
 from facilink.laporan where siswa_id=$1`,
      [user.id],
    );
    data.level = levels.find(([min]) => data.poin >= min)[1];
    data.badge = await query(
      `select a.*,u.dibuat as diperoleh,
 (select count(*)::int from facilink.riwayat_poin p where p.siswa_id=$1 and p.aktivitas=a.aktivitas) as progres
 from facilink.achievement a left join facilink.user_achievement u on u.nama=a.nama and u.siswa_id=$1 order by a.nama`,
      [user.id],
    );
    res.json(data);
  });
  app.get('/api/impact/poin', siswa, async (req, res) => {
    res.json(
      await query(
        'select * from facilink.riwayat_poin where siswa_id=$1 order by dibuat desc,laporan_id,aktivitas limit 30 offset $2',
        [req.user.id, (id(req.query.page ?? 1) - 1) * 30],
      ),
    );
  });
}
