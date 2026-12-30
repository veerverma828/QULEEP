import * as THREE from 'three';

/** A small tileable fabric weave. It is near-white so the finish colour tints it. */
export function createWeaveTexture() {
  const size = 64;
  const thread = 8;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, size, size);

  for (let row = 0; row < size / thread; row += 1) {
    for (let column = 0; column < size / thread; column += 1) {
      const horizontal = (row + column) % 2 === 0;
      context.fillStyle = horizontal ? '#ececec' : '#cfcfcf';
      context.fillRect(column * thread + 1, row * thread + 1, thread - (horizontal ? 1 : 3), thread - (horizontal ? 3 : 1));
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 5);
  texture.anisotropy = 4;
  return texture;
}
