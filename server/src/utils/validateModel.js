import { open, readFile } from 'node:fs/promises';
import { HttpError } from './HttpError.js';

const GLB_MAGIC = 'glTF';

async function assertGlb(path) {
  const handle = await open(path, 'r');
  try {
    const header = Buffer.alloc(12);
    const { bytesRead } = await handle.read(header, 0, 12, 0);
    if (bytesRead < 12 || header.toString('ascii', 0, 4) !== GLB_MAGIC || header.readUInt32LE(4) !== 2) {
      throw new HttpError(422, 'File is not a valid glTF 2.0 binary (.glb).');
    }
  } finally {
    await handle.close();
  }
}

async function assertGltf(path) {
  let document;
  try {
    document = JSON.parse(await readFile(path, 'utf8'));
  } catch {
    throw new HttpError(422, 'File is not valid glTF JSON.');
  }
  if (!document?.asset?.version?.startsWith('2')) {
    throw new HttpError(422, 'Only glTF 2.0 models are supported.');
  }
  const resources = [...(document.buffers ?? []), ...(document.images ?? [])];
  if (resources.some((item) => item.uri && !item.uri.startsWith('data:'))) {
    throw new HttpError(422, 'This .gltf links to external files. Export it as a single .glb instead.');
  }
}

/** Checks file contents, so a renamed file cannot pass on its extension alone. */
export const validateModel = (path, extension) => (extension === '.glb' ? assertGlb(path) : assertGltf(path));
