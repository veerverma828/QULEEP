import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * Lounge chair built in code, so the viewer has something to show without shipping
 * a third-party asset. Meshes tagged `userData.upholstery` take the chosen finish.
 */
export function createDemoChair() {
  const fabric = new THREE.MeshStandardMaterial({ color: '#b9a88f', roughness: 0.95 });
  const oak = new THREE.MeshStandardMaterial({ color: '#8a6240', roughness: 0.55 });
  const chair = new THREE.Group();

  const cushion = (size, position, tilt = 0, radius = 0.09) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(...size, 6, radius), fabric);
    mesh.position.set(...position);
    mesh.rotation.x = tilt;
    mesh.userData.upholstery = true;
    chair.add(mesh);
  };

  cushion([1.16, 0.22, 1.06], [0, 0.56, 0.04]); // seat base
  cushion([0.92, 0.2, 0.9], [0, 0.73, 0.08]); // seat pad
  cushion([1.16, 0.86, 0.22], [0, 1.08, -0.5], -0.16); // back shell
  cushion([0.9, 0.56, 0.18], [0, 1.1, -0.34], -0.16); // back pad
  cushion([0.17, 0.42, 1.02], [-0.6, 0.76, 0.02], 0, 0.08); // arms
  cushion([0.17, 0.42, 1.02], [0.6, 0.76, 0.02], 0, 0.08);

  const legGeometry = new THREE.CylinderGeometry(0.045, 0.028, 0.46, 24);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const leg = new THREE.Mesh(legGeometry, oak);
    leg.position.set(x * 0.52, 0.23, z * 0.44);
    leg.rotation.set(-z * 0.13, 0, x * 0.13);
    chair.add(leg);
  }
  return chair;
}

export const DEMO_HOTSPOTS = [
  { id: 'back', position: [0, 1.36, -0.34], title: 'Sculpted back', text: 'Angled for relaxed, all-day sitting.' },
  { id: 'seat', position: [0.22, 0.86, 0.34], title: 'Layered seat', text: 'Soft top pad over a firm supportive base.' },
  { id: 'leg', position: [0.55, 0.14, 0.49], title: 'Tapered legs', text: 'Oak finish, splayed for stability.' },
];
