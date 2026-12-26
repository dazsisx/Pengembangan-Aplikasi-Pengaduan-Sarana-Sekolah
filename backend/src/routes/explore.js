import { admin, text, id, found } from '../middleware/checks.js';
export function explore(app, { query, one }) {
  for (const table of ['kategori', 'lokasi', 'gedung', 'lantai']) {
    app.get('/api/' + table, async (req, res) =>
      res.json(
        await query('select * from facilink.' + table + ' order by nama'),
      ),
    );
    app.post('/api/' + table, admin, async ({ body }, res) => {
      const nama = text(body.nama);
      if (table === 'gedung' || table === 'lantai') {
        const kode = text(body.kode_objek);
        const result =
          table === 'gedung'
            ? await one(
                'insert into facilink.gedung(nama,kode_objek) values($1,$2) returning *',
                [nama, kode],
              )
            : await one(
                'insert into facilink.lantai(nama,kode_objek,gedung_id) values($1,$2,$3) returning *',
                [nama, kode, id(body.gedung_id)],
              );
        return res.status(201).json(result);
      }
      const row =
        table === 'lokasi'
          ? await one(
              'insert into facilink.lokasi(nama,kode_objek,lantai_id) values($1,$2,$3) returning *',
              [
                nama,
                body.kode_objek ? text(body.kode_objek) : null,
                body.lantai_id == null ? null : id(body.lantai_id),
              ],
            )
          : await one(
              'insert into facilink.kategori(nama) values($1) returning *',
              [nama],
            );
      res.status(201).json(row);
    });
  }

  app.put('/api/lokasi/:id/peta', admin, async ({ params, body }, res) => {
    res.json(
      found(
        await one(
          'update facilink.lokasi set kode_objek=$1,lantai_id=$2 where id=$3 returning *',
          [
            text(body.kode_objek),
            body.lantai_id == null ? null : id(body.lantai_id),
            id(params.id),
          ],
        ),
      ),
    );
  });
  app.put('/api/ruang-kelas', admin, async ({ body }, res) => {
    res.json(
      await one(
        `insert into facilink.ruang_kelas(kelas,lokasi_id) values($1,$2)
on conflict(kelas) do update set lokasi_id=excluded.lokasi_id returning *`,
        [text(body.kelas), id(body.lokasi_id)],
      ),
    );
  });
  app.get('/api/peta', async ({ user, query: q }, res) => {
    res.json(
      await query(
        `select p.*, coalesce(k.lokasi_id=p.id,false) as kelas_saya,
case when diproses>0 then 'diproses' when diverifikasi>0 then 'diverifikasi'
when menunggu>0 then 'menunggu' else 'netral' end as indikator
from facilink.peta p left join facilink.ruang_kelas k on k.kelas=$1
where ($2::int is null or gedung_id=$2) and ($3::int is null or lantai_id=$3)
and strpos(lower(concat_ws(' ',gedung,lantai,nama,kode_objek)),lower($4))>0
order by gedung,lantai,nama`,
        [
          user.kelas,
          q.gedung_id ? id(q.gedung_id) : null,
          q.lantai_id ? id(q.lantai_id) : null,
          q.cari ? text(q.cari) : '',
        ],
      ),
    );
  });
}
