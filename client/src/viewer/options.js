export const BACKGROUNDS = ['#15171a', '#0b0c0e', '#232220', '#1c2226', '#cfc8bd', '#f1eee8'];

export const ENVIRONMENTS = [
  { id: 'studio', label: 'Studio', ambient: '#ffffff', key: '#fff4e6', exposure: 1 },
  { id: 'warm', label: 'Warm', ambient: '#ffe2c4', key: '#ffc58a', exposure: 1 },
  { id: 'night', label: 'Night', ambient: '#9fb4d8', key: '#bcd0ff', exposure: 0.7 },
];

export const FINISHES = [
  { id: 'original', label: 'Original', color: null },
  { id: 'sand', label: 'Sand linen', color: '#c6b59a', roughness: 0.95, metalness: 0, weave: true },
  { id: 'olive', label: 'Olive weave', color: '#6f7256', roughness: 0.95, metalness: 0, weave: true },
  { id: 'terracotta', label: 'Terracotta', color: '#a4553a', roughness: 0.85, metalness: 0, weave: true },
  { id: 'graphite', label: 'Graphite', color: '#3b3e43', roughness: 0.7, metalness: 0.05 },
  { id: 'brass', label: 'Brushed brass', color: '#b8925a', roughness: 0.35, metalness: 1 },
];

export const DEFAULT_SETTINGS = {
  backgroundColor: '#15171a',
  wireframe: false,
  environment: 'studio',
  finish: 'original',
  autoRotate: false,
  ambient: 0.6,
  directional: 2.2,
  hotspots: true,
};
