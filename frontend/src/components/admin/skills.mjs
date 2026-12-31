export function readSkills(value = "", categories = []) {
  const [list, ...detail] = (value || "").split(/(?:^|,\s*)Lainnya:\s*/i);
  const chosen = [];
  const extra = [];
  for (const item of list.split(/,\s*|\s+dan\s+/i)) {
    const name = item.trim();
    if (!name) continue;
    const category = categories.find(
      (c) => c.nama.toLowerCase() === name.toLowerCase(),
    );
    if (category) chosen.push(category.nama);
    else extra.push(name);
  }
  if (detail.length) extra.push(detail.join(", Lainnya: "));
  return { chosen, custom: extra.join(", ") };
}

export function writeSkills(chosen, custom) {
  return [...chosen, ...(custom.trim() ? ["Lainnya: " + custom.trim()] : [])].join(", ");
}
