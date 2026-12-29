// Model coordinates in metres. The corridor runs along X, in front of z=-10.
const rooms = [
  [
    "RUANG_GURU",
    "FACILINK",
    "PERPUSTAKAAN",
    "STUDIO_PSPT",
    "TE_1",
    "TE_2",
    "TOILET_1",
  ],
  [
    "RPL_1",
    "RPL_2",
    "RPL_3",
    "RPL_4",
    "RPL_5",
    "TKJ_1",
    "TKJ_2",
    "TKJ_3",
    "TKJ_4",
    "SERVER",
    "TOILET_2",
  ],
  [
    "ANIMASI_1",
    "ANIMASI_2",
    "ANIMASI_3",
    "PSPT_1",
    "PSPT_2",
    "PSPT_3",
    "TOILET_3",
  ],
];
const entrance = [-12.05, 0.3, -10];
const hall = (x, y = 0.3) => [x, y, -8.5];
const start = [entrance, hall(entrance[0])];

function shortest(candidates) {
  for (const route of candidates) {
    route.distance = route.points.slice(1).reduce((sum, [x, y, z], i) => {
      const [a, b, c] = route.points[i];
      return sum + Math.hypot(x - a, y - b, z - c);
    }, 0);
  }
  return candidates.sort((a, b) => a.distance - b.distance)[0];
}

// Each stair flight returns to the corridor via a half-storey landing.
function indoor(end, level) {
  if (!level)
    return shortest([{ via: "Koridor lantai 1", points: [...start, ...end] }]);
  const y = 0.3 + level * 4;
  const candidates = [
    {
      via: "Lift",
      points: [
        ...start,
        hall(0),
        [0, 0.3, -5.3],
        [0, y, -5.3],
        hall(0, y),
        ...end,
      ],
    },
  ];
  for (const x of [-33.75, 33.75]) {
    const points = [...start, hall(x - 0.9)];
    for (let i = 0; i < level; i++) {
      const h = 0.3 + i * 4;
      if (i) points.push(hall(x - 0.9, h));
      points.push(
        [x - 0.9, h, -7],
        [x - 0.9, h + 2, -2.5],
        [x + 0.9, h + 2, -2.5],
        [x + 0.9, h + 4, -7],
        hall(x + 0.9, h + 4),
      );
    }
    candidates.push({
      via: x < 0 ? "Tangga kiri" : "Tangga kanan",
      points: [...points, ...end],
    });
  }
  return shortest(candidates);
}

// Outdoor access points stop at the public approach, not inside equipment.
function outside(code) {
  const left = [
      [-17, -8.5],
      [-17, 2],
    ],
    right = [
      [18, -8.5],
      [18, 2],
    ];
  if (code.startsWith("WUDU_"))
    return [
      ...left,
      [-17, code.includes("PUTRI") ? 11.4 : 18.6],
      [-19, code.includes("PUTRI") ? 11.4 : 18.6],
    ];
  if (code.includes("MASJID")) return [...left, [-17, 15], [-24, 15]];
  if (code.includes("KANTIN")) return [...right, [18, 15], [21, 15]];
  if (code === "LAPANGAN")
    return [
      [-12, 3],
      [-12, 5],
    ];
  const front = [...left, [-17, 22]];
  if (code.includes("PARKIR_GURU"))
    return [...right, [18, 22], [26, 22], [26, 24]];
  if (code.includes("PARKIRAN"))
    return [
      ...front,
      [code.endsWith("01") ? -38 : code.endsWith("04") ? -10 : -24, 22],
    ];
  if (code === "POS_SATPAM") return [...front, [5, 22], [5, 30], [6, 30]];
  if (code.includes("GERBANG")) return [...front, [0, 22], [0, 36]];
  if (code === "PAPAN_NAMA_SEKOLAH")
    return [...front, [-7, 22], [-7, 35], [-16, 35]];
  return null;
}

export function routeTo(code) {
  if (code === "FACILINK")
    return { via: "Di ruang yang sama", distance: 0, points: [entrance] };
  const level = rooms.findIndex((row) => row.includes(code));
  if (level >= 0) {
    const row = rooms[level],
      x = (row.indexOf(code) - (row.length - 1) / 2) * 7.5 + 2.95,
      y = 0.3 + 4 * level;
    return indoor([hall(x, y), [x, y, -10]], level);
  }
  const floor = code.match(/^(?:LANTAI_|LIFT_|CCTV_\w+_LT)([123])/);
  if (floor) {
    const n = Number(floor[1]) - 1,
      y = 0.3 + 4 * n;
    if (code.startsWith("LIFT"))
      return shortest([
        {
          via: "Lift",
          points: [
            ...start,
            hall(0),
            [0, 0.3, -5.3],
            ...(n ? [[0, y, -5.3]] : []),
          ],
        },
      ]);
    const x = code.startsWith("LANTAI")
      ? 0
      : code.includes("KANAN")
        ? 27.3
        : code.endsWith("06")
          ? 39.4
          : -39.4;
    return indoor([hall(x, y)], n);
  }
  const garden = code.match(
    /^(PERGOLA_TAMAN|BANGKU_TAMAN|MEJA_PIKNIK|LAMPU_TAMAN)_0([1-4])$/,
  );
  if (garden || code === "TALANG_GEDUNG_UTAMA") {
    const x = !garden
      ? 0
      : {
          PERGOLA_TAMAN: [-30, 18],
          BANGKU_TAMAN: [-14, 2],
          MEJA_PIKNIK: [-30, 18],
          LAMPU_TAMAN: [-32, -16, 0, 16],
        }[garden[1]][+garden[2] - 1];
    if (x == null) return null;
    return shortest(
      [-42, 42].map((side) => ({
        via: side < 0 ? "Sisi kiri gedung" : "Sisi kanan gedung",
        points: [
          ...start,
          hall(side),
          [side, 0.3, -19],
          [x, 0.3, -19],
          [x, 0.3, garden ? -20 : -18.5],
        ],
      })),
    );
  }
  const path = outside(code);
  return path
    ? shortest([
        {
          via: "Halaman sekolah",
          points: [...start, ...path.map(([x, z]) => [x, 0.3, z])],
        },
      ])
    : null;
}
