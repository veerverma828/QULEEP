import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createDemoChair } from './demoModel.js';
import { ENVIRONMENTS, FINISHES } from './options.js';
import { createWeaveTexture } from './weaveTexture.js';

const TARGET_SIZE = 2; // every model is scaled to this many scene units
const HOME_DIRECTION = new THREE.Vector3(0.75, 0.42, 1).normalize();

/** Owns every Three.js object. React only talks to the public methods. */
export class SceneManager {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.05, 100);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.minDistance = 1.2;
    this.controls.maxDistance = 14;
    this.controls.maxPolarAngle = Math.PI * 0.52;
    this.controls.autoRotateSpeed = 1.2;
    this.controls.addEventListener('start', () => (this.userMoved = true));
    this.userMoved = false;
    this.loadId = 0;
    this.insets = { top: 0, bottom: 0 };

    this.scene.environmentIntensity = 0.7;
    this.hdris = new Map();
    this.environmentId = null;
    this.weave = createWeaveTexture();

    this.addLights();
    this.addFloor();

    this.model = null;
    this.hotspots = [];
    this.onFrame = null;
    this.look = { wireframe: false, finish: 'original' };

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
    this.resetView();
    this.renderer.setAnimationLoop(() => this.render());
  }

  addLights() {
    this.ambient = new THREE.AmbientLight('#ffffff', 0.6);
    this.sun = new THREE.DirectionalLight('#fff4e6', 2.2);
    this.sun.position.set(2.5, 4.5, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.radius = 6;
    this.sun.shadow.bias = -0.0004;
    Object.assign(this.sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5 });
    this.scene.add(this.ambient, this.sun);
  }

  addFloor() {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.32 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  showDemo() {
    this.loadId += 1; // cancels any model still downloading
    this.setModel(createDemoChair(), { normalise: false });
  }

  async loadModel(url) {
    const id = ++this.loadId;
    const draco = new DRACOLoader(); // decoder files are bundled by Vite
    const loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
    try {
      const gltf = await loader.loadAsync(url);
      // A slower, older request must not replace a newer choice.
      if (id === this.loadId) this.setModel(gltf.scene, { normalise: true });
    } finally {
      draco.dispose();
    }
  }

  setModel(object, { normalise }) {
    this.disposeModel();
    const holder = new THREE.Group();
    holder.add(object);

    // Lights baked into a file would add to ours and ignore the lighting controls.
    const bakedLights = [];
    object.traverse((node) => node.isLight && bakedLights.push(node));
    bakedLights.forEach((light) => light.removeFromParent());

    if (normalise) {
      // Centre the model on the floor and give it a predictable size.
      const box = new THREE.Box3().setFromObject(object);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const scale = TARGET_SIZE / (Math.max(size.x, size.y, size.z) || 1);
      object.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));
      holder.scale.setScalar(scale);
    }

    holder.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.receiveShadow = true;
      node.userData.originalMaterial = node.material;
    });

    this.model = holder;
    this.scene.add(holder);
    this.applyLook();
    this.resetView();
  }

  setWireframe(wireframe) {
    this.look.wireframe = wireframe;
    this.applyLook();
  }

  setFinish(finish) {
    this.look.finish = finish;
    this.applyLook();
  }

  applyLook() {
    if (!this.model) return;
    const finish = FINISHES.find((item) => item.id === this.look.finish);
    const meshes = [];
    this.model.traverse((node) => node.isMesh && meshes.push(node));
    // Recolour only the upholstery when the model marks it, otherwise everything.
    const hasUpholstery = meshes.some((mesh) => mesh.userData.upholstery);

    this.finishMaterial?.dispose();
    this.finishMaterial = finish?.color
      ? new THREE.MeshStandardMaterial({ color: finish.color, roughness: finish.roughness, metalness: finish.metalness, map: finish.weave ? this.weave : null })
      : null;

    for (const mesh of meshes) {
      const useFinish = this.finishMaterial && (!hasUpholstery || mesh.userData.upholstery);
      mesh.material = useFinish ? this.finishMaterial : mesh.userData.originalMaterial;
      for (const material of [mesh.material].flat()) material.wireframe = this.look.wireframe;
    }
  }

  setBackground(color) {
    this.scene.background = new THREE.Color(color);
  }

  setEnvironment(id) {
    const preset = ENVIRONMENTS.find((item) => item.id === id) ?? ENVIRONMENTS[0];
    this.ambient.color.set(preset.ambient);
    this.sun.color.set(preset.key);
    this.renderer.toneMappingExposure = preset.exposure;
    this.applyHdri(preset.id);
  }

  /** Lights and reflects the model with the preset's HDRI, loading each file once. */
  async applyHdri(id) {
    this.environmentId = id;
    if (!this.hdris.has(id)) {
      this.hdris.set(
        id,
        new HDRLoader().loadAsync(`/hdri/${id}.hdr`).then((texture) => {
          texture.mapping = THREE.EquirectangularReflectionMapping;
          return texture;
        }),
      );
    }
    try {
      const texture = await this.hdris.get(id);
      if (this.environmentId === id) this.scene.environment = texture;
    } catch {
      this.hdris.delete(id); // the direct lights still work, and the next click retries
    }
  }

  setLights(ambient, directional) {
    this.ambient.intensity = ambient;
    this.sun.intensity = directional;
  }

  setAutoRotate(value) {
    this.controls.autoRotate = value;
  }

  /** Pixels at the top and bottom covered by the page's own controls. */
  setInsets(top, bottom) {
    if (top === this.insets.top && bottom === this.insets.bottom) return;
    this.insets = { top, bottom };
    this.resize();
  }

  resetView() {
    const box = this.model ? new THREE.Box3().setFromObject(this.model) : null;
    const center = box?.getCenter(new THREE.Vector3()) ?? new THREE.Vector3(0, 0.8, 0);
    const radius = box?.getBoundingSphere(new THREE.Sphere()).radius ?? 1.2;
    const halfFov = THREE.MathUtils.degToRad(this.camera.fov / 2);
    // Narrow (portrait) screens need more distance to fit the same model.
    const halfWidthFov = Math.atan(Math.tan(halfFov) * this.camera.aspect);
    // Fit the model into the part of the height that no control covers.
    const { top, bottom } = this.insets;
    const height = this.container.clientHeight || 1;
    const free = Math.max(1 - (top + bottom) / height, 0.4);
    const halfFreeFov = Math.atan(Math.tan(halfFov) * free);
    const margin = top || bottom ? 1.04 : 1.16;
    const distance = (radius / Math.sin(Math.min(halfFreeFov, halfWidthFov))) * margin;
    this.controls.maxDistance = Math.max(14, distance * 2);
    this.userMoved = false;
    this.controls.target.copy(center);
    this.camera.position.copy(center).addScaledVector(HOME_DIRECTION, distance);
    this.controls.update();
  }

  snapshot() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  /** Screen position of a world point, plus whether the model hides it. */
  project(position) {
    const point = new THREE.Vector3(...position);
    const direction = point.clone().sub(this.camera.position);
    const raycaster = new THREE.Raycaster(this.camera.position, direction.clone().normalize());
    const hit = this.model && raycaster.intersectObject(this.model, true)[0];
    const hidden = Boolean(hit) && hit.distance < direction.length() - 0.12;
    point.project(this.camera);
    return {
      x: ((point.x + 1) / 2) * this.container.clientWidth,
      y: ((1 - point.y) / 2) * this.container.clientHeight,
      hidden,
    };
  }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.container;
    if (!width || !height) return;
    this.camera.aspect = width / height;
    // Move the picture so its centre sits in the middle of the uncovered area.
    this.camera.setViewOffset(width, height, 0, (this.insets.bottom - this.insets.top) / 2, width, height);
    this.renderer.setSize(width, height);
    if (this.model && !this.userMoved) this.resetView();
    // Resizing clears the canvas, so draw now instead of showing a blank frame.
    this.renderer.render(this.scene, this.camera);
  }

  render() {
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.onFrame?.();
  }

  disposeModel() {
    if (!this.model) return;
    this.scene.remove(this.model);
    this.model.traverse((node) => {
      if (!node.isMesh) return;
      node.geometry.dispose();
      for (const material of [node.userData.originalMaterial].flat()) {
        Object.values(material).forEach((value) => value?.isTexture && value.dispose());
        material.dispose();
      }
    });
    this.model = null;
  }

  dispose() {
    this.renderer.setAnimationLoop(null);
    this.resizeObserver.disconnect();
    this.disposeModel();
    this.finishMaterial?.dispose();
    this.hdris.forEach((pending) => pending.then((texture) => texture.dispose(), () => {}));
    this.weave.dispose();
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
