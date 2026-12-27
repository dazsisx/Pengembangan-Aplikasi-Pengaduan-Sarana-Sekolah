import { admin, text, id, found } from '../middleware/checks.js';
export function explore(app, { query, one }) {
  for (const table of ['kategori', 'lokasi', 'gedung', 'lantai']) {
    app.get('/api/' + table, async (req, res) =>
      res.json(await query('list_' + table)),
    );
    app.post('/api/' + table, admin, async ({ body, user }, res) => {
      const nama = text(body.nama);
      if (table === 'gedung' || table === 'lantai') {
        const kode = text(body.kode_objek);
        const result =
          table === 'gedung'
            ? await one('add_building', [nama, kode, { actor: user.id }])
            : await one('add_floor', [
                nama,
                kode,
                id(body.gedung_id),
                { actor: user.id },
              ]);
        return res.status(201).json(result);
      }
      const row =
        table === 'lokasi'
          ? await one('add_room', [
              nama,
              body.kode_objek ? text(body.kode_objek) : null,
              body.lantai_id == null ? null : id(body.lantai_id),
              { actor: user.id },
            ])
          : await one('add_category', [nama, { actor: user.id }]);
      res.status(201).json(row);
    });
  }

  app.put(
    '/api/lokasi/:id/peta',
    admin,
    async ({ params, body, user }, res) => {
      res.json(
        found(
          await one('map_room', [
            text(body.kode_objek),
            body.lantai_id == null ? null : id(body.lantai_id),
            id(params.id),
            { actor: user.id },
          ]),
        ),
      );
    },
  );
  app.put('/api/ruang-kelas', admin, async ({ body, user }, res) => {
    res.json(
      await one('map_class', [
        text(body.kelas),
        id(body.lokasi_id),
        { actor: user.id },
      ]),
    );
  });
  app.get('/api/peta', async ({ user, query: q }, res) => {
    res.json(
      await query('map', [
        user.kelas,
        q.gedung_id ? id(q.gedung_id) : null,
        q.lantai_id ? id(q.lantai_id) : null,
        q.cari ? text(q.cari) : '',
      ]),
    );
  });
}
