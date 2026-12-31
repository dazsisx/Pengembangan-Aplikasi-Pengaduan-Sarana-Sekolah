// Match category names as complete terms, including compound skills.
export function staffOptions(staff = [], category) {
  const normalize = (s) =>
    (s ?? "")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  const key = normalize(category);
  const matches = [],
    others = [];
  for (const person of staff) {
    if (!person.aktif) continue;
    const skills = normalize(person.keahlian);
    if (
      key &&
      key !== "lainnya" &&
      (" " + skills + " ").includes(" " + key + " ")
    ) {
      matches.push(person);
    } else others.push(person);
  }
  matches.sort((a, b) => (a.tugas_aktif ?? 0) - (b.tugas_aktif ?? 0));
  return {
    recommended: matches,
    options: [
      ...matches.map((p) => ({ ...p, nama: p.nama + " (Rekomendasi)" })),
      ...others,
    ],
  };
}
