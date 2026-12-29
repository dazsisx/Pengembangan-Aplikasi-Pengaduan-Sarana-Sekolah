export function statusColor(r) {
  return r?.darurat
    ? "#e23739"
    : r?.aktif > 0
      ? "#ed9400"
      : r
        ? "#159478"
        : undefined;
}
