import { items } from "../denah/catalog.json";

export function facilityTitle(rooms, id) {
  const location = rooms.find((r) => String(r.id) === String(id));
  const item = items[location?.kode_objek];
  return item && ["Fasilitas", "Lift"].includes(item.kind)
    ? location.nama?.trim() || item.name
    : null;
}
