import { DEMO_HOTSPOTS } from './demoModel.js';

/**
 * The built-in collection. `url: null` is the lounge chair built in code.
 * Hotspot positions are in the viewer's normalised space: 2 units wide, floor at y = 0.
 * The two .glb files come from KhronosGroup/glTF-Sample-Assets; keep their credits.
 */
export const PRODUCTS = [
  { url: null, name: 'Halden Lounge Chair', label: 'Halden', hotspots: DEMO_HOTSPOTS },
  {
    url: '/models/sheen-chair.glb',
    name: 'Sheen Lounge Chair',
    label: 'Sheen',
    credit: 'Model: Sheen Chair by Eric Chadwick for Wayfair, CC0',
    hotspots: [
      { id: 'sheen-back', title: 'Cushioned back', text: 'A separate padded rest on two wooden posts.', position: [0, 1.36, -0.4] },
      { id: 'sheen-seat', title: 'Tufted seat', text: 'Stitched channels keep the filling in place.', position: [0, 0.9, 0.2] },
      { id: 'sheen-legs', title: 'Wooden legs', text: 'Slim tapered legs keep the frame light.', position: [0.78, 0.26, 0.52] },
    ],
  },
  {
    url: '/models/velvet-sofa.glb',
    name: 'Velvet Sofa',
    label: 'Sofa',
    credit: 'Model: © 2021 Wayfair, LLC, by Eric Chadwick, CC BY 4.0',
    hotspots: [
      { id: 'sofa-back', title: 'Curved back', text: 'One sweeping rest that wraps into the arm.', position: [0.25, 0.62, -0.3] },
      { id: 'sofa-seat', title: 'Velvet seat', text: 'A long rounded seat with a chaise end.', position: [-0.55, 0.44, 0.15] },
      { id: 'sofa-legs', title: 'Slim legs', text: 'Angled legs with light coloured tips.', position: [-0.67, 0.09, 0.46] },
    ],
  },
];

export const findProduct = (url) => PRODUCTS.find((product) => product.url === url);
