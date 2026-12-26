import postgres from 'postgres';
import bcrypt from 'bcryptjs';

export function required(name) {
  const value = process.env[name];
  if (!value?.trim()) throw new Error(name + ' belum diisi');
  return value;
}

export function connect() {
  const sql = postgres(required('DATABASE_URL'), {
    ssl: { rejectUnauthorized: true },
    prepare: false,
    max: 5,
  });
  return {
    query: (text, params = []) => sql.unsafe(text, params),
    close: () => sql.end(),
  };
}

export async function createUser(
  query,
  { login, nama, kelas, password },
  role,
) {
  if (
    typeof password !== 'string' ||
    password.length < 10 ||
    Buffer.byteLength(password) > 72
  ) {
    throw Object.assign(
      new Error('Password minimal 10 karakter dan maksimal 72 byte'),
      { status: 400 },
    );
  }
  const [user] = await query(
    'insert into saranaku.users(login,nama,kelas,password_hash,role) values($1,$2,$3,$4,$5) returning id,login,nama,kelas,role',
    [
      login.trim().toLowerCase(),
      nama,
      kelas ?? null,
      await bcrypt.hash(password, 12),
      role,
    ],
  );
  return user;
}
