import multer from 'multer';
import { fail } from '../middleware/checks.js';
export const upload = multer({
  limits: { fileSize: 5 * 1024 * 1024, files: 3, fields: 8 },
}).array('foto', 3);

export async function withPhotos(images, files, save) {
  for (const file of files) {
    const b = file.buffer;
    if (
      !(
        b.subarray(0, 3).toString('hex') === 'ffd8ff' ||
        b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ||
        (b.toString('ascii', 0, 4) === 'RIFF' &&
          b.toString('ascii', 8, 12) === 'WEBP')
      )
    )
      fail(400, 'Gunakan foto JPEG, PNG, atau WebP');
  }
  const photos = [];

  try {
    for (const file of files) photos.push(await images.upload(file.buffer));
    return await save(JSON.stringify(photos));
  } catch (err) {
    await Promise.allSettled(photos.map(images.remove));
    throw err;
  }
}
