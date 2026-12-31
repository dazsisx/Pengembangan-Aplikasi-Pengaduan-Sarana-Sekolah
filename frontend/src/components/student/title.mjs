const equipment =
  /\b(kaca jendela|keran toilet|papan tulis|kipas angin|stop kontak|pintu toilet|bangku|kursi|meja|ac|proyektor|lampu|kaca|jendela|keran|toilet|pintu|komputer|monitor|keyboard|mouse|printer|speaker|kabel|saklar|plafon|atap|lantai|tembok|dinding|wastafel|wifi|internet|lift|cctv|lemari|loker|jam dinding)\b/;
const issue =
  /\b(tidak dingin|kurang dingin|tidak menyala|tidak berfungsi|tidak bisa dibuka|tidak bisa ditutup|tidak bisa dikunci|tidak bisa dipakai|tidak terhubung|berkedip|rusak|patah|pecah|bocor|mati|retak|lepas|macet|hilang|tersumbat|mampet|longgar|berisik|roboh|berlubang|putus|padam|berkarat|copot|panas)\b/;

export function suggestTitle(description) {
  const text = description
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/(\w)nya\b/g, "$1")
    .replace(/\b(?:ga|gak|gk|ngga|nggak|enggak|tdk)(?=bisa|\b)/g, "tidak ")
    .replace(/ +/g, " ")
    .replace(/\btidak (?:(?:bisa|mau) )?(?:nyala|menyala|hidup)\b/g, "tidak menyala")
    .replace(/\b(?:kedap kedip|kelap kelip|kedip kedip)\b/g, "berkedip")
    .replace(/\bkran\b/g, "keran")
    .replace(/\bprojektor\b/g, "proyektor");
  const object = equipment.exec(text);
  const problem = issue.exec(text);
  let summary = text.replace(
    /^(?:(?:pak|bu|bapak|ibu|permisi|tolong|mohon|ada) )+/,
    "",
  );
  if (object && problem) summary = object[0] + " " + problem[0];
  else if (object) summary = text.slice(object.index);
  return summary
    .split(" ")
    .slice(0, 9)
    .map((word) =>
      ["ac", "cctv", "rpl", "tkj"].includes(word)
        ? word.toUpperCase()
        : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(" ")
    .slice(0, 120)
    .trim();
}
