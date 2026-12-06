import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const UPLOAD_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');

const make = (folder, allowed) =>
  multer({
    storage: multer.diskStorage({
      destination: path.join(UPLOAD_ROOT, folder),
      filename: (_req, file, cb) =>
        cb(null, `${crypto.randomBytes(16).toString('hex')}${path.extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: env.maxFileSizeMb * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) =>
      allowed.includes(file.mimetype)
        ? cb(null, true)
        : cb(new ApiError(400, `Unsupported file type. Allowed: ${allowed.map((m) => m.split('/')[1]).join(', ')}`)),
  });

const IMAGES = ['image/jpeg', 'image/png', 'image/webp'];
export const uploadPhoto = make('photos', IMAGES).single('photo');
export const uploadDocument = make('documents', [...IMAGES, 'application/pdf']).single('document');
