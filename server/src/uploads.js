import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { config } from './config.js';
import { fail, HttpError } from './http.js';

if (config.cloudinary) cloudinary.config({ ...config.cloudinary, secure: true });
const receive = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } }).single('image');

// Trust the bytes, not the browser's claimed type.
const isImage = (b) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))
  || b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  || (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP');

export const upload = [
  (_req, _res, next) => next(config.cloudinary ? undefined : new HttpError(503, 'Image upload needs Cloudinary keys in the server .env file')),
  (req, res, next) => receive(req, res, (e) => next(e ? new HttpError(400, e.code === 'LIMIT_FILE_SIZE' ? 'Use an image under 5 MB' : 'Could not read that image') : undefined)),
  async (req, res) => {
    if (!req.file || !isImage(req.file.buffer)) fail(400, 'Use a JPG, PNG or WebP image');
    const result = await new Promise((resolve, reject) => cloudinary.uploader.upload_stream(
      { folder: 'expolink', resource_type: 'image', transformation: [{ width: 1600, height: 1600, crop: 'limit' }] },
      (err, ok) => (err ? reject(err) : resolve(ok))).end(req.file.buffer))
      .catch((e) => { console.error('Cloudinary upload failed', e.message); fail(502, 'The image could not be uploaded. Try again.'); });
    res.status(201).json({ url: result.secure_url });
  },
];
// Only images we uploaded may be saved against a record.
export const isOwnImage = (url) => Boolean(config.cloudinary) && url.startsWith(`https://res.cloudinary.com/${config.cloudinary.cloud_name}/`);
