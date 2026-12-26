import { connect, required } from './db.js';
import { photos } from './photos.js';
import { createApp } from './app.js';

const secret = required('JWT_SECRET');
if (Buffer.byteLength(secret) < 32)
  throw new Error('JWT_SECRET minimal 32 byte');
const images = photos();
const db = connect();
await db.query('select 1 from facilink.ulasan_perbaikan limit 1');
const app = createApp(db.query, images, secret);
const port = Number(process.env.PORT || 4000);
app.listen(port, () => console.log('API Facilink aktif di port', port));
