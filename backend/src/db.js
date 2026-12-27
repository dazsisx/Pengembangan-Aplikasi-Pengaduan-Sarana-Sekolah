import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';

export function required(name) {
  const value = process.env[name];
  if (!value?.trim()) throw new Error(name + ' belum diisi');
  return value;
}

export function connect() {
  const key = required('SUPABASE_SECRET_KEY');
  if (!key.startsWith('sb_secret_'))
    throw new Error('Gunakan Secret Key server Supabase');
  const client = createClient(required('SUPABASE_URL'), key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  return { query: rpcQuery(client) };
}

export function rpcQuery(client) {
  return async (operation, args = []) => {
    const { data, error } = await client.rpc('facilink_api', {
      operation,
      params: args,
    });
    if (error)
      throw Object.assign(
        new Error('Periksa Supabase URL, Secret Key dan migrasi 007'),
        { code: error.code },
      );
    return data;
  };
}

export function checkPassword(password) {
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
}
export async function createUser(
  query,
  { login, nama, kelas, password },
  role,
  actor = null,
) {
  checkPassword(password);
  const [user] = await query('create_user', [
    login.trim().toLowerCase(),
    nama,
    kelas ?? null,
    await bcrypt.hash(password, 12),
    role,
    { actor },
  ]);
  return user;
}
