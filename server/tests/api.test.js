import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import request from 'supertest';

let app;
let uploadDir;

before(async () => {
  uploadDir = await mkdtemp(join(tmpdir(), 'formline-'));
  process.env.UPLOAD_DIR = uploadDir;
  const { createApp } = await import('../src/app.js');
  app = createApp();
});

after(() => rm(uploadDir, { recursive: true, force: true }));

const glbHeader = () => {
  const buffer = Buffer.alloc(12);
  buffer.write('glTF', 0, 'ascii');
  buffer.writeUInt32LE(2, 4);
  buffer.writeUInt32LE(12, 8);
  return buffer;
};

const upload = (buffer, name) => request(app).post('/api/models').attach('model', buffer, name);

test('accepts a valid GLB and serves it back', async () => {
  const res = await upload(glbHeader(), 'chair.glb').expect(201);
  assert.match(res.body.url, /^\/uploads\/[\w-]+\.glb$/);
  await request(app).get(res.body.url).expect(200);
});

test('rejects other extensions', () => upload(Buffer.from('hi'), 'notes.txt').expect(415));

test('rejects a renamed non-model and removes it from disk', async () => {
  const before = (await readdir(uploadDir)).length;
  await upload(Buffer.from('not a model at all'), 'fake.glb').expect(422);
  assert.equal((await readdir(uploadDir)).length, before);
});

test('rejects a .gltf that links external files', () => {
  const gltf = JSON.stringify({ asset: { version: '2.0' }, buffers: [{ uri: 'chair.bin' }] });
  return upload(Buffer.from(gltf), 'chair.gltf').expect(422);
});

test('requires a file', () => request(app).post('/api/models').expect(400));

test('reports 503 for saved views without a database', () => request(app).get('/api/settings').expect(503));

test('guards update and delete when there is no database', async () => {
  const path = '/api/settings/000000000000000000000000';
  await request(app).patch(path).send({ name: 'x' }).expect(503);
  await request(app).delete(path).expect(503);
});
