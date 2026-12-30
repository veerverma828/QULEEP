import { Router } from 'express';
import { isDatabaseReady } from '../config/db.js';
import { ViewerSettings } from '../models/ViewerSettings.js';
import { HttpError } from '../utils/HttpError.js';

const FIELDS = ['name', 'backgroundColor', 'wireframe', 'environment', 'finish', 'modelUrl', 'modelName'];

export const settingsRouter = Router();

settingsRouter.use((_req, _res, next) => {
  if (!isDatabaseReady()) throw new HttpError(503, 'Database is unavailable.');
  next();
});

settingsRouter.post('/', async (req, res) => {
  // Copy known fields only, so clients cannot set ids or timestamps.
  const input = Object.fromEntries(FIELDS.filter((key) => req.body?.[key] !== undefined).map((key) => [key, req.body[key]]));
  const saved = await ViewerSettings.create(input);
  res.status(201).json(saved);
});

settingsRouter.get('/', async (req, res) => {
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 12, 1), 50);
  const items = await ViewerSettings.find().sort({ createdAt: -1 }).limit(limit).lean();
  res.json(items);
});
