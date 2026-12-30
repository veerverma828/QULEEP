import { fileURLToPath } from 'node:url';

const fromRoot = (relative) => fileURLToPath(new URL(`../../${relative}`, import.meta.url));

export const env = {
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI || '',
  corsOrigins: (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  maxUploadBytes: (Number(process.env.MAX_UPLOAD_MB) || 50) * 1024 * 1024,
  maxStoredBytes: (Number(process.env.MAX_STORED_MB) || 300) * 1024 * 1024,
  uploadDir: process.env.UPLOAD_DIR || fromRoot('uploads'),
  clientDist: fromRoot('../client/dist'),
};
