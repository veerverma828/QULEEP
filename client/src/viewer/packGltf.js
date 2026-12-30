const TYPES = { bin: 'application/octet-stream', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', ktx2: 'image/ktx2' };

const extension = (name) => name.slice(name.lastIndexOf('.') + 1).toLowerCase();
const baseName = (uri) => decodeURIComponent(uri.split('/').pop()).toLowerCase();

async function toDataUri(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  // Convert in chunks: spreading a large array into one call overflows the stack.
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${TYPES[extension(file.name)] ?? 'application/octet-stream'};base64,${btoa(binary)}`;
}

/**
 * Turns a file selection into the single model file the API accepts. A .gltf that
 * points at separate .bin and texture files gets them embedded as data URIs.
 */
export async function packModel(files) {
  const list = [...files];
  const models = list.filter((file) => /\.(glb|gltf)$/i.test(file.name));
  if (models.length !== 1) {
    throw new Error('Choose one .glb or .gltf file, together with any files it needs.');
  }
  const [model] = models;
  if (extension(model.name) === 'glb') return model;

  let document;
  try {
    document = JSON.parse(await model.text());
  } catch {
    throw new Error('This .gltf file could not be read.');
  }

  const external = [...(document.buffers ?? []), ...(document.images ?? [])].filter(
    (item) => item.uri && !item.uri.startsWith('data:'),
  );
  if (external.length === 0) return model;

  const companions = new Map(list.map((file) => [file.name.toLowerCase(), file]));
  const missing = external.filter((item) => !companions.has(baseName(item.uri))).map((item) => item.uri);
  if (missing.length) {
    throw new Error(`Select these files along with the .gltf: ${[...new Set(missing)].join(', ')}`);
  }

  await Promise.all(external.map(async (item) => (item.uri = await toDataUri(companions.get(baseName(item.uri))))));
  return new File([JSON.stringify(document)], model.name, { type: 'model/gltf+json' });
}
