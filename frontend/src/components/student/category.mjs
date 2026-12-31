// Use active database names instead of assuming fixed category IDs.
const rules = [
  [
    "Elektronik",
    /\b(?:ac|a c|kipas|lampu|komputer|pc|monitor|mouse|keyboard|printer|proyektor|projektor|speaker|kabel|saklar|stop ?kontak|wifi|wi fi|internet|lift|cctv|listrik|lcd|tv|dispenser|router|pendingin)(?:nya)?\b/,
  ],
  [
    "Furnitur",
    /\b(?:bangku|kursi|meja|lemari|loker|rak|papan tulis|whiteboard|sofa|furnitur)(?:nya)?\b/,
  ],
  [
    "Sanitasi",
    /\b(?:kran|keran|wastafel|kloset|closet|saluran|pipa|air|urinoir|septic tank|flush|drainase)(?:nya)?\b/,
  ],
  [
    "Bangunan",
    /\b(?:pintu|kaca|jendela|atap|plafon|plafond|tembok|dinding|genteng|ubin|keramik|pagar|tangga|engsel|cat|kunci|kanopi)(?:nya)?\b/,
  ],
  ["Sanitasi", /\b(?:toilet|wc|kamar mandi)(?:nya)?\b/],
  ["Bangunan", /\blantai(?:nya)?\b(?! (?:\d|satu|dua|tiga))/],
];

export function categoryFor(description, categories, facility = "") {
  const detect = (text) =>
    rules.find(([, pattern]) =>
      pattern.test(text.toLowerCase().replace(/[^a-z0-9]+/g, " ")),
    )?.[0];
  const name = detect(description) ?? detect(facility || "");
  const active = categories.filter((c) => c.aktif !== false);
  const find = (label) =>
    active.find((c) => c.nama.trim().toLowerCase() === label?.toLowerCase());
  return find(name) ?? find("Lainnya");
}
