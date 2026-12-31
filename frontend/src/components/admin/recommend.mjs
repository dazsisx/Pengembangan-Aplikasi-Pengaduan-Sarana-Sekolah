const normalize = (s) =>
  (s ?? "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
export function matchesSkill(skill, category) {
  const key = normalize(category);
  return !!key && (" " + normalize(skill) + " ").includes(" " + key + " ");
}

const generic = /\b(teknisi|teknik|spesialis|ahli|tukang|jasa|perbaikan|servis|service|instalasi|pemasangan|pemeliharaan|perawatan|untuk|bidang)\b/g;

function terms(text) {
  return normalize(text)
    .replace(/\bwi fi\b/g, "wifi")
    .replace(/\ba c\b/g, "ac")
    .replace(/(\p{L}{2,})nya\b/gu, "$1")
    .split(" ");
}

function specificMatch(custom, words) {
  return custom.split(/[,;/&+]|\bdan\b/i).some((item) => {
    const keys = terms(normalize(item).replace(generic, " ")).filter(
      (key) => key.length > 1 && !/^\d+$/.test(key),
    );
    return keys.length > 0 && keys.every((key) => words.has(key));
  });
}

export function staffOptions(staff = [], category, report = {}) {
  const words = new Set(
    [report.judul, report.deskripsi, report.lokasi, report.kode_objek].flatMap(terms),
  );
  const specialists = [], general = [], others = [];
  for (const person of staff) {
    if (!person.aktif || person.hadir !== true || person.tanggal_hadir === undefined) continue;
    // Only the manual field follows the marker. "Lainnya" alone is not a match.
    const [categories, ...detail] = (person.keahlian || "").split(/(?:^|,\s*)Lainnya:\s*/i);
    if (specificMatch(detail.join(", "), words)) specialists.push(person);
    else if (matchesSkill(categories, category)) general.push(person);
    else others.push(person);
  }
  const workload = (a, b) => (a.tugas_aktif ?? 0) - (b.tugas_aktif ?? 0);
  const recommended = [...specialists.sort(workload), ...general.sort(workload)];
  return { recommended, options: [...recommended, ...others.sort(workload)] };
}
