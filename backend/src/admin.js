import { connect, createUser, required } from './db.js';

const db = connect();
try {
  await createUser(
    db.query,
    {
      login: required('ADMIN_EMAIL'),
      nama: 'Admin',
      password: required('ADMIN_PASSWORD'),
    },
    'admin',
  );
  console.log('Admin dibuat');
} catch (error) {
  console.error('Gagal membuat admin', error.code || error.message);
  process.exitCode = 1;
} finally {
  await db.close();
}
