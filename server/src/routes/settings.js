import { Router } from 'express';
import mongoose from 'mongoose';
import { isDatabaseReady } from '../config/db.js';
import { ViewerSettings } from '../models/ViewerSettings.js';
import { HttpError } from '../utils/HttpError.js';

const FIELDS = ['name', 'backgroundColor', 'wireframe', 'environment', 'finish', 'modelUrl', 'modelName'];

// Copy known fields only, so clients cannot set ids or timestamps.
const pickFields = (body) =>
  Object.fromEntries(FIELDS.filter((key) => body?.[key] !== undefined).map((key) => [key, body[key]]));

/** Runs a by-id query and answers 404 when the id is malformed or unknown. */
async function findOr404(id, query) {
  const view = mongoose.isValidObjectId(id) ? await query() : null;
  if (!view) throw new HttpError(404, 'Saved view not found.');
  return view;
}

export const settingsRouter = Router();

settingsRouter.use((_req, _res, next) => {
  if (!isDatabaseReady()) throw new HttpError(503, 'Database is unavailable.');
  next();
});

settingsRouter.post('/', async (req, res) => {
  const saved = await ViewerSettings.create(pickFields(req.body));
  res.status(201).json(saved);
});

settingsRouter.get('/', async (req, res) => {
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 12, 1), 50);
  const items = await ViewerSettings.find().sort({ createdAt: -1 }).limit(limit).lean();
  res.json(items);
});

settingsRouter.patch('/:id', async (req, res) => {
  const changes = pickFields(req.body);
  if (!Object.keys(changes).length) throw new HttpError(400, 'Nothing to update.');
  const view = await findOr404(req.params.id, () =>
    ViewerSettings.findByIdAndUpdate(req.params.id, changes, { returnDocument: 'after', runValidators: true }),
  );
  res.json(view);
});

settingsRouter.delete('/:id', async (req, res) => {
  await findOr404(req.params.id, () => ViewerSettings.findByIdAndDelete(req.params.id));
  res.status(204).end();
});
