const normalize = (s) =>
  (s ?? "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
export function matchesSkill(skill, category) {
  const key = normalize(category);
  return !!key && (" " + normalize(skill) + " ").includes(" " + key + " ");
}

// Match category names as complete terms, including compound skills.
export function staffOptions(staff = [], category) {
  const matches = [],
    others = [];
  for (const person of staff) {
    if (!person.aktif || person.hadir !== true || person.tanggal_hadir === undefined) continue;
    if (matchesSkill(person.keahlian, category)) {
      matches.push(person);
    } else others.push(person);
  }
  matches.sort((a, b) => (a.tugas_aktif ?? 0) - (b.tugas_aktif ?? 0));
  return {
    recommended: matches,
    options: [...matches, ...others],
  };
}
