import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { fromBufferPromise } from 'yauzl';
import bcrypt from 'bcryptjs';
import { fail, text } from '../middleware/checks.js';
import { checkPassword } from '../db.js';

export async function importStudents(file) {
  if (!file || !file.originalname.toLowerCase().endsWith('.xlsx'))
    fail(400, 'Gunakan file .xlsx');
  const book = new ExcelJS.Workbook();
  try {
    const archive = await fromBufferPromise(file.buffer);
    let size = 0;
    for await (const entry of archive.eachEntry()) {
      size += entry.uncompressedSize;
      if (
        size > 4 * 1024 * 1024 ||
        archive.entryCount > 100 ||
        entry.isEncrypted()
      )
        throw new Error();
    }
    await book.xlsx.load(file.buffer);
  } catch {
    fail(400, 'File Excel rusak atau terlalu besar');
  }
  const sheet = book.worksheets[0];
  if (
    !sheet ||
    book.worksheets.length !== 1 ||
    sheet.rowCount < 2 ||
    sheet.rowCount > 51 ||
    ['nis', 'nama', 'kelas', 'password'].some(
      (v, i) =>
        sheet
          .getCell(1, i + 1)
          .text.trim()
          .toLowerCase() !== v,
    )
  )
    fail(
      400,
      'Satu sheet berisi kolom nis, nama, kelas, password dan 1–50 siswa',
    );
  const rows = [],
    logins = new Set();
  for (let i = 2; i <= sheet.rowCount; i++) {
    const row = sheet.getRow(i);
    if (!row.hasValues) continue;
    const [nis, nama, kelas, password] = [1, 2, 3, 4].map(
      (n) => row.getCell(n).value,
    );
    if (typeof nis !== 'string' || typeof password !== 'string')
      fail(400, 'Format NIS dan password sebagai teks di baris ' + i);
    checkPassword(password);
    const login = text(nis).toLowerCase();
    if (logins.has(login)) fail(400, 'NIS berulang di baris ' + i);
    logins.add(login);
    rows.push({ login, nama: text(nama), kelas: text(kelas), password });
  }
  if (!rows.length) fail(400, 'Data siswa kosong');
  for (const row of rows) {
    row.password_hash = await bcrypt.hash(row.password, 12);
    delete row.password;
  }
  return { rows };
}

const columns = [
  'Nomor',
  'Tanggal WIB',
  'NIS',
  'Siswa',
  'Kelas',
  'Judul',
  'Kategori',
  'Lokasi',
  'Status',
  'Prioritas',
  'Petugas',
];
const widths = [40, 74, 64, 89, 61, 121, 69, 77, 64, 57, 78];
const wib = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  dateStyle: 'short',
  timeStyle: 'short',
});
export async function sendReport(res, rows, format, school) {
  if (rows.length > 5000)
    fail(422, 'Batasi periode hingga maksimal 5000 laporan');
  const data = rows.map((r) => [
    r.nomor,
    wib.format(new Date(r.dibuat)),
    r.nis,
    r.siswa,
    r.kelas,
    r.judul,
    r.kategori,
    r.lokasi,
    r.status,
    r.prioritas,
    r.petugas,
  ]);
  res.attachment('rekap-facilink.' + format);
  if (format === 'xlsx') {
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet('Laporan', {
      views: [{ state: 'frozen', ySplit: 1 }],
    });
    sheet.addRow(columns).font = { bold: true };
    sheet.columns.forEach((c, i) => {
      c.width = Math.ceil(widths[i] / 4);
      c.alignment = { wrapText: true };
    });
    sheet.addRows(data);
    sheet.autoFilter = 'A1:K1';
    res.type(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    return res.send(Buffer.from(await book.xlsx.writeBuffer()));
  }
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 20 });
  res.type('application/pdf');
  doc.on('error', (err) => res.destroy(err)).pipe(res);
  let page = 0,
    y;
  function line(values, header = false) {
    const labels = values.map((v) => String(v ?? '-'));
    const options = (i) => ({ width: widths[i] - 6, align: 'left' });
    doc.font(header ? 'Helvetica-Bold' : 'Helvetica').fontSize(8);
    const h =
      8 + Math.max(...labels.map((v, i) => doc.heightOfString(v, options(i))));
    if (y + h > 565) {
      doc.addPage();
      start();
      doc.font('Helvetica').fontSize(8);
    }
    let x = 22;
    labels.forEach((v, i) => {
      doc.text(v, x, y + 3, options(i));
      x += widths[i];
    });
    y += h;
    doc.moveTo(22, y).lineTo(x, y).strokeColor('#b6c9d5').stroke();
  }
  const schoolName = school.nama?.trim() || 'SMK Lentera Karya Jakarta';
  const address = school.alamat?.trim() || (schoolName === 'SMK Lentera Karya Jakarta'
    ? 'Jl. Lentera Teknologi No. 27, RT 005/RW 008, Duren Sawit, Jakarta Timur 13440'
    : '');
  function start() {
    const heading = { width: 590, height: 20, ellipsis: true };
    doc.image(import.meta.dirname + '/lentera-karya.png', 22, 19, { width: 72 });
    doc.fillColor('#102748').font('Helvetica-Bold').fontSize(15)
      .text(schoolName, 106, 20, heading);
    doc.font('Helvetica').fontSize(9)
      .text(address, 106, 39, { ...heading, height: 11 });
    doc.font('Helvetica-Bold').fontSize(10)
      .text('Rekap laporan fasilitas  /  FaciLink', 106, 55);
    doc.fontSize(9).text('Halaman ' + ++page, 710, 55, { align: 'right', width: 106 });
    doc.moveTo(22, 75).lineTo(816, 75).stroke('#102748');
    doc.fillColor('black');
    y = 80;
    line(columns, true);
  }
  start();
  for (const row of data) line(row);
  doc.end();
}
