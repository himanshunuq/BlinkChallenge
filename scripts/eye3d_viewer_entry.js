/* eslint-env browser */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function postToRN(payload) {
  if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
    window.ReactNativeWebView.postMessage(JSON.stringify(payload));
  }
}

const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#0B0F17');

const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / Math.max(1, window.innerHeight),
  0.1,
  50,
);
camera.position.set(0.4, 0.25, 3.35);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.localClippingEnabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.enablePan = true;
controls.minDistance = 1.65;
controls.maxDistance = 6.2;
controls.target.set(0, 0, -0.05);

// Lighting
const ambient = new THREE.AmbientLight(0xdbeafe, 0.85);
scene.add(ambient);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
keyLight.position.set(3.5, 4.0, 4.5);
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
fillLight.position.set(-4.0, -1.5, 2.5);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0x2dd4bf, 0.55);
rimLight.position.set(0.0, 3.0, -4.0);
scene.add(rimLight);

// Sagittal clipping plane (x <= constant)
const clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1.35);
let targetClipConstant = 1.35;
let isCrossSection = false;

const meshMap = new Map();
const originalEmissive = new Map();
let selectedName = null;
let activeAnimation = 'none';
let animTime = 0;

// Camera tween state
let camTween = null;

// Vision light-path group (animated rays + neural pulse)
const visionGroup = new THREE.Group();
visionGroup.visible = false;
scene.add(visionGroup);

const rayLines = [];
const rayOffsets = [-0.14, 0, 0.14];
rayOffsets.forEach((yOff) => {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, yOff, 2.1),
    new THREE.Vector3(0.02, yOff * 0.72, 1.12), // Cornea
    new THREE.Vector3(0.02, yOff * 0.48, 0.60), // Lens
    new THREE.Vector3(0.02, 0.0, -0.86), // Focal point on Retina
  ]);
  const geo = new THREE.TubeGeometry(curve, 36, 0.012, 8, false);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.85,
  });
  const tube = new THREE.Mesh(geo, mat);
  visionGroup.add(tube);

  const photonGeo = new THREE.SphereGeometry(0.028, 12, 12);
  const photonMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf });
  const photon = new THREE.Mesh(photonGeo, photonMat);
  visionGroup.add(photon);
  rayLines.push({ curve, photon });
});

const nervePulseGeo = new THREE.SphereGeometry(0.036, 12, 12);
const nervePulseMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa });
const nervePulse = new THREE.Mesh(nervePulseGeo, nervePulseMat);
visionGroup.add(nervePulse);

const loader = new GLTFLoader();
const glbBuffer = base64ToArrayBuffer(window.HUMAN_EYE_GLB_BASE64 || '');

loader.parse(
  glbBuffer,
  '',
  (gltf) => {
    const root = gltf.scene;
    root.traverse((obj) => {
      if (obj.isMesh) {
        meshMap.set(obj.name, obj);
        if (obj.material) {
          obj.material = obj.material.clone();
          obj.material.clippingPlanes = [clipPlane];
          obj.material.clipShadows = true;
          originalEmissive.set(
            obj.name,
            obj.material.emissive ? obj.material.emissive.clone() : new THREE.Color(0x000000),
          );
        }
      }
    });
    scene.add(root);
    postToRN({ type: 'modelLoaded', parts: Array.from(meshMap.keys()) });
  },
  (err) => {
    postToRN({
      type: 'modelError',
      message: err && err.message ? err.message : 'Failed to load 3D eye model',
    });
  },
);

function selectMesh(name) {
  if (selectedName && meshMap.has(selectedName)) {
    const prev = meshMap.get(selectedName);
    if (prev.material && prev.material.emissive) {
      prev.material.emissive.copy(originalEmissive.get(selectedName) || new THREE.Color(0));
      prev.material.emissiveIntensity = 1;
    }
  }
  selectedName = name || null;
  if (selectedName && meshMap.has(selectedName)) {
    const curr = meshMap.get(selectedName);
    if (curr.material && curr.material.emissive) {
      curr.material.emissive.setHex(0x2dd4bf);
      curr.material.emissiveIntensity = 0.55;
    }
  }
}

function setCameraView(view) {
  let pos;
  let target = new THREE.Vector3(0, 0, -0.05);

  if (view === 'front' || view === 'reset') {
    pos = new THREE.Vector3(0.35, 0.2, 3.35);
    if (view === 'reset') {
      isCrossSection = false;
      targetClipConstant = 1.35;
    }
  } else if (view === 'side') {
    pos = new THREE.Vector3(3.35, 0.25, 0.05);
    target = new THREE.Vector3(0, 0, -0.15);
  } else if (view === 'crossSection') {
    pos = new THREE.Vector3(2.85, 0.35, 1.45);
    target = new THREE.Vector3(0, 0, -0.1);
    isCrossSection = true;
    targetClipConstant = 0.02;
  } else {
    return;
  }

  camTween = {
    startPos: camera.position.clone(),
    endPos: pos,
    startTarget: controls.target.clone(),
    endTarget: target,
    progress: 0,
  };
}

function setLayers(layers) {
  const outer = layers.outer !== false;
  const middle = layers.middle !== false;
  const inner = layers.inner !== false;

  ['Sclera', 'Cornea'].forEach((n) => {
    if (meshMap.has(n)) meshMap.get(n).visible = outer;
  });
  ['Choroid', 'Ciliary_Body', 'Iris', 'Pupil'].forEach((n) => {
    if (meshMap.has(n)) meshMap.get(n).visible = middle;
  });
  ['Retina', 'Lens', 'Vitreous_Humor', 'Optic_Nerve'].forEach((n) => {
    if (meshMap.has(n)) meshMap.get(n).visible = inner;
  });
}

function setAnimationMode(mode) {
  activeAnimation = mode || 'none';
  animTime = 0;

  // Reset dynamic mesh transforms
  const pupil = meshMap.get('Pupil');
  if (pupil) pupil.scale.set(1, 1, 1);
  const lens = meshMap.get('Lens');
  if (lens) lens.scale.set(1, 1, 1);
  const ciliary = meshMap.get('Ciliary_Body');
  if (ciliary) ciliary.scale.set(1, 1, 1);

  visionGroup.visible = activeAnimation === 'visionPath';

  if (activeAnimation === 'visionPath' || activeAnimation === 'lensAccommodation') {
    isCrossSection = true;
    targetClipConstant = 0.02;
    setCameraView('crossSection');
  } else if (activeAnimation === 'pupilDilation') {
    isCrossSection = false;
    targetClipConstant = 1.35;
    setCameraView('front');
  }
}

// Raycast tap selection (distinguish tap from drag)
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = null;

renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (!pointerDownPos) return;
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  pointerDownPos = null;
  if (dist > 10) return; // Was a drag/orbit

  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const visibleMeshes = Array.from(meshMap.values()).filter((m) => m.visible);
  const hits = raycaster.intersectObjects(visibleMeshes, false);

  for (const hit of hits) {
    // Respect clipping plane
    if (clipPlane.distanceToPoint(hit.point) < -0.01) continue;
    selectMesh(hit.object.name);
    postToRN({ type: 'partSelected', name: hit.object.name });
    return;
  }
});

// Handle commands from React Native
window.handleEye3DCommand = function (cmd) {
  if (!cmd || !cmd.action) return;
  switch (cmd.action) {
    case 'setView':
      setCameraView(cmd.view);
      break;
    case 'setCrossSection':
      isCrossSection = Boolean(cmd.enabled);
      targetClipConstant = isCrossSection ? 0.02 : 1.35;
      break;
    case 'selectPart':
      selectMesh(cmd.name);
      break;
    case 'setAnimation':
      setAnimationMode(cmd.mode);
      break;
    case 'setLayers':
      setLayers(cmd.layers || {});
      break;
  }
};

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  animTime += dt;

  // Smooth clip plane
  clipPlane.constant += (targetClipConstant - clipPlane.constant) * Math.min(1, dt * 8);

  // Smooth camera tween
  if (camTween) {
    camTween.progress = Math.min(1, camTween.progress + dt * 2.8);
    const t = 1 - Math.pow(1 - camTween.progress, 3);
    camera.position.lerpVectors(camTween.startPos, camTween.endPos, t);
    controls.target.lerpVectors(camTween.startTarget, camTween.endTarget, t);
    if (camTween.progress >= 1) camTween = null;
  }

  // Educational animations
  if (activeAnimation === 'pupilDilation') {
    const pupil = meshMap.get('Pupil');
    if (pupil) {
      const s = 0.95 + 0.48 * Math.sin(animTime * 2.2);
      pupil.scale.set(s, s, 1);
    }
  } else if (activeAnimation === 'lensAccommodation') {
    const lens = meshMap.get('Lens');
    const ciliary = meshMap.get('Ciliary_Body');
    const focusWave = 0.5 + 0.5 * Math.sin(animTime * 2.0); // 0 = far, 1 = near
    if (lens) {
      const zScale = 0.85 + 0.60 * focusWave;
      const xyScale = 1.05 - 0.10 * focusWave;
      lens.scale.set(xyScale, xyScale, zScale);
    }
    if (ciliary) {
      const cScale = 1.02 - 0.06 * focusWave;
      ciliary.scale.set(cScale, cScale, 1);
    }
  } else if (activeAnimation === 'visionPath') {
    const t = (animTime * 0.55) % 1;
    rayLines.forEach(({ curve, photon }) => {
      const pt = curve.getPointAt(t);
      photon.position.copy(pt);
    });
    const nerveT = (animTime * 0.8) % 1;
    nervePulse.position.set(0.14 * nerveT * nerveT, 0, -0.92 - 0.90 * nerveT);
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();

window.addEventListener('beforeunload', () => {
  meshMap.forEach((m) => {
    if (m.geometry) m.geometry.dispose();
    if (m.material) m.material.dispose();
  });
  renderer.dispose();
});
