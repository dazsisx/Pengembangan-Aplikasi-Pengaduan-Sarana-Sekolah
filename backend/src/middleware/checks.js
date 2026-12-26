function fail(status, message) {
  throw Object.assign(new Error(message), { status, exposeMessage: true });
}
function text(value, max = 120) {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    value.length > max ||
    value.includes('\0')
  )
    fail(400, 'Teks kosong atau tidak valid');
  return value.trim();
}
function id(value) {
  if (
    !['number', 'string'].includes(typeof value) ||
    !/^[1-9]\d{0,8}$/.test(String(value))
  )
    fail(400, 'ID tidak valid');
  return Number(value);
}
function found(row) {
  if (!row) fail(404, 'Data tidak ditemukan');
  return row;
}
const allow = (role) => (req, res, next) => {
  if (req.user.role !== role) fail(403, 'Akses ditolak');
  next();
};
const admin = allow('admin');
const siswa = allow('siswa');
export { fail, text, id, found, admin, siswa };
