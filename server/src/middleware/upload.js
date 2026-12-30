import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { extname } from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import { HttpError } from '../utils/HttpError.js';

const ALLOWED = new Set(['.glb', '.gltf']);

mkdirSync(env.uploadDir, { recursive: true });

export const uploadModel = multer({
  storage: multer.diskStorage({
    destination: env.uploadDir,
    // Never reuse the client's file name on disk.
    filename: (_req, file, done) => done(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: env.maxUploadBytes, files: 1 },
  fileFilter: (_req, file, done) => {
    if (ALLOWED.has(extname(file.originalname).toLowerCase())) return done(null, true);
    done(new HttpError(415, 'Only .glb and .gltf files are accepted.'));
  },
}).single('model');
