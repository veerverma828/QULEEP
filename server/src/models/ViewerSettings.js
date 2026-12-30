import mongoose from 'mongoose';

export const ENVIRONMENTS = ['studio', 'warm', 'night'];
export const FINISHES = ['original', 'sand', 'olive', 'terracotta', 'graphite', 'brass'];

const viewerSettingsSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 60, default: 'Untitled view' },
    backgroundColor: {
      type: String,
      required: true,
      match: [/^#[0-9a-f]{6}$/i, 'backgroundColor must be a hex color such as #15171a'],
    },
    wireframe: { type: Boolean, required: true },
    environment: { type: String, enum: ENVIRONMENTS, default: 'studio' },
    finish: { type: String, enum: FINISHES, default: 'original' },
    modelName: { type: String, trim: true, maxlength: 120 },
    modelUrl: {
      type: String,
      default: null,
      match: [/^\/(uploads\/[\w-]+\.(glb|gltf)|models\/[\w-]+\.glb)$/, 'modelUrl must point to an uploaded or built-in model'],
    },
  },
  { timestamps: true, versionKey: false },
);

export const ViewerSettings = mongoose.model('ViewerSettings', viewerSettingsSchema);
