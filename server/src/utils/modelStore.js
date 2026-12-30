import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import mongoose from 'mongoose';
import { isDatabaseReady } from '../config/db.js';
import { env } from '../config/env.js';

// A second copy of each upload lives in MongoDB (GridFS), because hosts such as
// Render's free tier wipe the local disk on every restart.
const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'models' });

const CONTENT_TYPES = { '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json' };

async function usedBytes() {
  const files = await bucket().find().toArray();
  return files.reduce((total, file) => total + file.length, 0);
}

/** Returns true when the copy was stored. A failure never blocks the upload itself. */
export async function persistModel(file) {
  if (!isDatabaseReady()) return false;
  try {
    // Leave room in the database for saved views.
    if ((await usedBytes()) + file.size > env.maxStoredBytes) return false;
    await pipeline(createReadStream(file.path), bucket().openUploadStream(file.filename));
    return true;
  } catch (error) {
    console.error(`Could not copy ${file.filename} to MongoDB: ${error.message}`);
    return false;
  }
}

/** Serves a model from MongoDB when it is no longer on disk. */
export async function serveStoredModel(req, res, next) {
  const filename = req.path.slice(1);
  if (!['GET', 'HEAD'].includes(req.method) || !/^[\w-]+\.(glb|gltf)$/.test(filename) || !isDatabaseReady()) return next();

  const [stored] = await bucket().find({ filename }).limit(1).toArray();
  if (!stored) return next();

  res.set({
    'Content-Type': CONTENT_TYPES[filename.slice(filename.lastIndexOf('.'))],
    'Content-Length': String(stored.length),
    'Cache-Control': 'public, max-age=604800, immutable',
  });
  if (req.method === 'HEAD') return res.end();
  await pipeline(bucket().openDownloadStream(stored._id), res);
}
