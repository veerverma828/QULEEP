import { existsSync } from 'node:fs';
import { join } from 'node:path';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { isDatabaseReady } from './config/db.js';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { modelsRouter } from './routes/models.js';
import { settingsRouter } from './routes/settings.js';
import { serveStoredModel } from './utils/modelStore.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          // GLTFLoader reads embedded textures and buffers through blob and data URLs.
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'", 'data:', 'blob:'],
          scriptSrc: ["'self'", "'wasm-unsafe-eval'"],
          workerSrc: ["'self'", 'blob:'],
          upgradeInsecureRequests: null,
        },
      },
    }),
  );
  if (env.corsOrigins.length) app.use(cors({ origin: env.corsOrigins }));
  app.use(express.json({ limit: '10kb' }));

  const writeLimit = rateLimit({ windowMs: 10 * 60 * 1000, limit: 60, skip: (req) => req.method === 'GET' });

  app.get('/api/health', (_req, res) => res.json({ ok: true, database: isDatabaseReady() }));
  app.use('/api/models', writeLimit, modelsRouter);
  app.use('/api/settings', writeLimit, settingsRouter);
  app.use('/api', notFound);

  app.use('/uploads', express.static(env.uploadDir, { immutable: true, maxAge: '7d' }), serveStoredModel, notFound);

  // In production the same server hosts the built React app.
  if (existsSync(env.clientDist)) {
    app.use(express.static(env.clientDist));
    app.get('/{*path}', (_req, res) => res.sendFile(join(env.clientDist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
