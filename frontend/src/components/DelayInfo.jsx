export default function DelayInfo({ delay }) {
  if (!delay) return null;
  const date = delay.tanggal && new Date(delay.tanggal).toLocaleDateString("id-ID", {
    dateStyle: "long",
    timeZone: "Asia/Jakarta",
  });
  return (
    <div style={{ overflowWrap: "anywhere" }}>
      <strong>Alasan penundaan</strong>
      <p>{delay.alasan || "Belum dicantumkan."}</p>
      <strong>Estimasi penanganan</strong>
      <p>{date || "Belum ditentukan."}</p>
    </div>
  );
}
