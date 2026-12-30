# Formline: 3D Product Viewer

A MERN + Three.js product viewer for furniture and home decor.

**Live demo:** https://quleep-formline.onrender.com (free hosting: the first visit after a quiet spell takes about a minute)

## Features
- Load GLB/glTF models, including multi-file .gltf (select all its files together), with rotate, zoom and pan
- Ambient and directional lights with three lighting presets
- Background colour, wireframe and auto rotate
- Material finishes, hotspots on the demo chair, PNG snapshot
- Save and re-apply viewer settings stored in MongoDB
- Uploads are stored on disk, with a copy in MongoDB (GridFS) so they survive restarts

## Run locally
Needs Node 20.19+ and a MongoDB connection string.

```bash
npm install
cp .env.example .env   # set MONGODB_URI
npm run dev            # web on http://localhost:5173, API on :4000
```

Production: `npm run build && npm start` serves the app and API on one port.

## API
| Method | Path | Purpose |
|---|---|---|
| POST | `/api/models` | Upload a `.glb`/`.gltf` (field `model`), returns its URL |
| POST | `/api/settings` | Save background colour, wireframe and related view settings |
| GET | `/api/settings` | List saved settings, newest first |
| GET | `/api/health` | Server and database status |

## Structure
```
client/src  api/  viewer/ (Three.js)  components/  styles/
server/src  config/  models/  routes/  middleware/  utils/
```

`npm test` runs the API tests.
