import { v2 as cloudinary } from 'cloudinary';
import { required } from './db.js';

export function photos() {
  cloudinary.config({
    cloud_name: required('CLOUDINARY_CLOUD_NAME'),
    api_key: required('CLOUDINARY_API_KEY'),
    api_secret: required('CLOUDINARY_API_SECRET'),
    secure: true,
  });
  const options = { type: 'authenticated', resource_type: 'image' };
  return {
    upload(buffer) {
      return new Promise((resolve, reject) => {
        cloudinary.uploader
          .upload_stream(
            {
              ...options,
              folder: 'saranaku',
              allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
            },
            (error, result) =>
              error ? reject(error) : resolve(result.public_id),
          )
          .end(buffer);
      });
    },
    url: (id) => cloudinary.url(id, { ...options, sign_url: true }),
    remove: (id) => cloudinary.uploader.destroy(id, options),
  };
}
