/**
 * The built-in collection. `url: null` is the lounge chair built in code.
 * The two .glb files come from KhronosGroup/glTF-Sample-Assets; keep their credits.
 */
export const PRODUCTS = [
  { url: null, name: 'Halden Lounge Chair', label: 'Halden' },
  {
    url: '/models/sheen-chair.glb',
    name: 'Sheen Lounge Chair',
    label: 'Sheen',
    credit: 'Model: Sheen Chair by Eric Chadwick for Wayfair, CC0',
  },
  {
    url: '/models/velvet-sofa.glb',
    name: 'Velvet Sofa',
    label: 'Sofa',
    credit: 'Model: © 2021 Wayfair, LLC, by Eric Chadwick, CC BY 4.0',
  },
];

export const findProduct = (url) => PRODUCTS.find((product) => product.url === url);
