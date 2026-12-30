// Writes the three HDRI environment maps used by the viewer (equirectangular Radiance .hdr).
// Run with: node client/scripts/make-hdri.mjs
import { writeFileSync } from 'node:fs';

const WIDTH = 256;
const HEIGHT = 128;

// Each light is a soft disc: direction in degrees, angular radius, linear RGB above 1.
const SCENES = {
  studio: {
    sky: [0.5, 0.5, 0.52], ground: [0.16, 0.15, 0.14],
    lights: [
      { azimuth: 40, elevation: 45, radius: 24, color: [7, 6.8, 6.4] },
      { azimuth: -100, elevation: 20, radius: 30, color: [2.4, 2.5, 2.8] },
      { azimuth: 180, elevation: 65, radius: 20, color: [3, 3, 3] },
    ],
  },
  warm: {
    sky: [0.5, 0.33, 0.22], ground: [0.14, 0.09, 0.06],
    lights: [
      { azimuth: 60, elevation: 18, radius: 22, color: [9, 5, 2.2] },
      { azimuth: -130, elevation: 35, radius: 28, color: [2.2, 1.3, 0.8] },
    ],
  },
  night: {
    sky: [0.07, 0.1, 0.18], ground: [0.02, 0.02, 0.03],
    lights: [
      { azimuth: -50, elevation: 55, radius: 12, color: [5, 6.5, 10] },
      { azimuth: 120, elevation: 8, radius: 16, color: [3.5, 1.8, 0.6] },
    ],
  },
};

const toVector = (azimuth, elevation) => {
  const a = (azimuth * Math.PI) / 180;
  const e = (elevation * Math.PI) / 180;
  return [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)];
};

/** Packs linear RGB into the four-byte shared-exponent format. */
function rgbe([r, g, b]) {
  const max = Math.max(r, g, b);
  if (max < 1e-32) return [0, 0, 0, 0];
  let exponent = Math.ceil(Math.log2(max));
  if (max >= 2 ** exponent) exponent += 1;
  const scale = 256 / 2 ** exponent;
  return [r * scale, g * scale, b * scale, exponent + 128];
}

for (const [name, { sky, ground, lights }] of Object.entries(SCENES)) {
  const sources = lights.map((light) => ({ ...light, direction: toVector(light.azimuth, light.elevation) }));
  const pixels = Buffer.alloc(WIDTH * HEIGHT * 4);
  for (let y = 0; y < HEIGHT; y += 1) {
    const elevation = 90 - ((y + 0.5) / HEIGHT) * 180;
    const mix = Math.min(Math.max((elevation + 8) / 16, 0), 1);
    for (let x = 0; x < WIDTH; x += 1) {
      const direction = toVector(((x + 0.5) / WIDTH) * 360 - 180, elevation);
      const color = sky.map((value, i) => ground[i] + (value - ground[i]) * mix);
      for (const light of sources) {
        const dot = direction.reduce((sum, value, i) => sum + value * light.direction[i], 0);
        const angle = (Math.acos(Math.min(Math.max(dot, -1), 1)) * 180) / Math.PI;
        const falloff = Math.min(Math.max((light.radius - angle) / (light.radius * 0.5), 0), 1);
        light.color.forEach((value, i) => (color[i] += value * falloff));
      }
      pixels.set(rgbe(color), (y * WIDTH + x) * 4);
    }
  }
  const header = `#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${HEIGHT} +X ${WIDTH}\n`;
  writeFileSync(new URL(`../public/hdri/${name}.hdr`, import.meta.url), Buffer.concat([Buffer.from(header), pixels]));
  console.log(`hdri/${name}.hdr`);
}
