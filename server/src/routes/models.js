import { unlink } from 'node:fs/promises';
import { extname } from 'node:path';
import { Router } from 'express';
import { uploadModel } from '../middleware/upload.js';
import { HttpError } from '../utils/HttpError.js';
import { persistModel } from '../utils/modelStore.js';
import { validateModel } from '../utils/validateModel.js';

export const modelsRouter = Router();

modelsRouter.post('/', uploadModel, async (req, res) => {
  const { file } = req;
  if (!file) throw new HttpError(400, 'Attach a model in the "model" field.');

  try {
    await validateModel(file.path, extname(file.filename));
  } catch (error) {
    await unlink(file.path);
    throw error;
  }

  const persisted = await persistModel(file);
  res.status(201).json({ url: `/uploads/${file.filename}`, originalName: file.originalname, size: file.size, persisted });
});
