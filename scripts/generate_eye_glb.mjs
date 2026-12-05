import fs from 'node:fs';
import path from 'node:path';

/**
 * Generates a valid, 10-mesh binary glTF 2.0 (.glb) model of the human eye
 * with smooth vertex normals and PBR materials.
 */

function createShellGeometry({
  radius,
  latSteps = 32,
  lonSteps = 48,
  thetaStart = 0,
  thetaEnd = Math.PI,
  zOffset = 0,
  zScale = 1,
}) {
  const positions = [];
  const normals = [];
  const indices = [];

  for (let lat = 0; lat <= latSteps; lat++) {
    const v = lat / latSteps;
    const theta = thetaStart + v * (thetaEnd - thetaStart);
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    for (let lon = 0; lon <= lonSteps; lon++) {
      const u = lon / lonSteps;
      const phi = u * Math.PI * 2;
      const x = radius * sinT * Math.cos(phi);
      const y = radius * sinT * Math.sin(phi);
      const z = radius * cosT * zScale + zOffset;

      const nx = sinT * Math.cos(phi);
      const ny = sinT * Math.sin(phi);
      const nz = cosT / Math.max(0.2, zScale);
      const len = Math.hypot(nx, ny, nz) || 1;

      positions.push(x, y, z);
      normals.push(nx / len, ny / len, nz / len);
    }
  }

  for (let lat = 0; lat < latSteps; lat++) {
    for (let lon = 0; lon < lonSteps; lon++) {
      const a = lat * (lonSteps + 1) + lon;
      const b = a + lonSteps + 1;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, c);
      indices.push(c, b, d);
    }
  }

  return { positions, normals, indices };
}

function createAnnulusGeometry({
  innerRadius,
  outerRadius,
  z = 0,
  thickness = 0.03,
  lonSteps = 48,
}) {
  const positions = [];
  const normals = [];
  const indices = [];

  const rings = [
    { r: innerRadius, z: z + thickness / 2, nz: 1 },
    { r: outerRadius, z: z + thickness / 2, nz: 1 },
    { r: outerRadius, z: z - thickness / 2, nz: -1 },
    { r: innerRadius, z: z - thickness / 2, nz: -1 },
  ];

  for (const ring of rings) {
    for (let lon = 0; lon <= lonSteps; lon++) {
      const phi = (lon / lonSteps) * Math.PI * 2;
      positions.push(ring.r * Math.cos(phi), ring.r * Math.sin(phi), ring.z);
      normals.push(0, 0, ring.nz);
    }
  }

  const stride = lonSteps + 1;
  // Front face (ring 0 -> ring 1)
  for (let lon = 0; lon < lonSteps; lon++) {
    const a = lon;
    const b = stride + lon;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }
  // Back face (ring 2 -> ring 3)
  for (let lon = 0; lon < lonSteps; lon++) {
    const a = 2 * stride + lon;
    const b = 3 * stride + lon;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }

  return { positions, normals, indices };
}

function createOpticNerveGeometry({
  radius = 0.16,
  length = 0.95,
  zStart = -0.92,
  curveX = 0.14,
  latSteps = 20,
  lonSteps = 32,
}) {
  const positions = [];
  const normals = [];
  const indices = [];

  for (let i = 0; i <= latSteps; i++) {
    const t = i / latSteps;
    const z = zStart - t * length;
    const cx = curveX * t * t;
    const r = radius * (1 - 0.12 * t);

    for (let lon = 0; lon <= lonSteps; lon++) {
      const phi = (lon / lonSteps) * Math.PI * 2;
      const nx = Math.cos(phi);
      const ny = Math.sin(phi);
      positions.push(cx + r * nx, r * ny, z);
      normals.push(nx, ny, 0);
    }
  }

  const stride = lonSteps + 1;
  for (let i = 0; i < latSteps; i++) {
    for (let lon = 0; lon < lonSteps; lon++) {
      const a = i * stride + lon;
      const b = a + stride;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  return { positions, normals, indices };
}

const parts = [
  {
    name: 'Sclera',
    color: [0.93, 0.93, 0.91, 1.0],
    roughness: 0.45,
    metalness: 0.02,
    doubleSided: true,
    geometry: createShellGeometry({
      radius: 1.0,
      thetaStart: 0.48,
      thetaEnd: Math.PI - 0.14,
    }),
  },
  {
    name: 'Cornea',
    color: [0.80, 0.94, 1.0, 0.34],
    roughness: 0.06,
    metalness: 0.05,
    alphaMode: 'BLEND',
    doubleSided: true,
    geometry: createShellGeometry({
      radius: 0.62,
      thetaStart: 0,
      thetaEnd: 0.92,
      zOffset: 0.50,
      zScale: 1.08,
    }),
  },
  {
    name: 'Choroid',
    color: [0.46, 0.12, 0.16, 1.0],
    roughness: 0.65,
    metalness: 0.0,
    doubleSided: true,
    geometry: createShellGeometry({
      radius: 0.94,
      thetaStart: 0.56,
      thetaEnd: Math.PI - 0.15,
    }),
  },
  {
    name: 'Retina',
    color: [0.92, 0.66, 0.24, 1.0],
    roughness: 0.55,
    metalness: 0.0,
    doubleSided: true,
    geometry: createShellGeometry({
      radius: 0.89,
      thetaStart: 0.62,
      thetaEnd: Math.PI - 0.16,
    }),
  },
  {
    name: 'Vitreous_Humor',
    color: [0.68, 0.90, 0.96, 0.24],
    roughness: 0.12,
    metalness: 0.0,
    alphaMode: 'BLEND',
    doubleSided: true,
    geometry: createShellGeometry({
      radius: 0.84,
      thetaStart: 0.58,
      thetaEnd: Math.PI - 0.18,
    }),
  },
  {
    name: 'Iris',
    color: [0.16, 0.58, 0.72, 1.0],
    roughness: 0.42,
    metalness: 0.05,
    doubleSided: true,
    geometry: createAnnulusGeometry({
      innerRadius: 0.16,
      outerRadius: 0.43,
      z: 0.80,
      thickness: 0.035,
    }),
  },
  {
    name: 'Pupil',
    color: [0.03, 0.04, 0.06, 1.0],
    roughness: 0.9,
    metalness: 0.0,
    doubleSided: true,
    geometry: createAnnulusGeometry({
      innerRadius: 0.001,
      outerRadius: 0.16,
      z: 0.805,
      thickness: 0.03,
    }),
  },
  {
    name: 'Ciliary_Body',
    color: [0.74, 0.26, 0.30, 1.0],
    roughness: 0.6,
    metalness: 0.0,
    doubleSided: true,
    geometry: createAnnulusGeometry({
      innerRadius: 0.38,
      outerRadius: 0.57,
      z: 0.71,
      thickness: 0.12,
    }),
  },
  {
    name: 'Lens',
    color: [0.85, 0.95, 1.0, 0.72],
    roughness: 0.08,
    metalness: 0.02,
    alphaMode: 'BLEND',
    doubleSided: true,
    geometry: createShellGeometry({
      radius: 0.31,
      thetaStart: 0,
      thetaEnd: Math.PI,
      zOffset: 0.60,
      zScale: 0.48,
    }),
  },
  {
    name: 'Optic_Nerve',
    color: [0.94, 0.82, 0.54, 1.0],
    roughness: 0.55,
    metalness: 0.0,
    doubleSided: true,
    geometry: createOpticNerveGeometry({}),
  },
];

function computeMinMax(positions) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      if (positions[i + k] < min[k]) min[k] = positions[i + k];
      if (positions[i + k] > max[k]) max[k] = positions[i + k];
    }
  }
  return { min, max };
}

const chunks = [];
let byteOffset = 0;
const bufferViews = [];
const accessors = [];
const materials = [];
const meshes = [];
const nodes = [];

function pushBuffer(typedArray, target) {
  const raw = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
  const pad = (4 - (raw.length % 4)) % 4;
  const padded = pad > 0 ? Buffer.concat([raw, Buffer.alloc(pad)]) : raw;
  const viewIdx = bufferViews.length;
  bufferViews.push({
    buffer: 0,
    byteOffset,
    byteLength: raw.length,
    target,
  });
  byteOffset += padded.length;
  chunks.push(padded);
  return viewIdx;
}

parts.forEach((part, idx) => {
  const posArr = new Float32Array(part.geometry.positions);
  const normArr = new Float32Array(part.geometry.normals);
  const idxArr = new Uint16Array(part.geometry.indices);

  const posView = pushBuffer(posArr, 34962);
  const normView = pushBuffer(normArr, 34962);
  const idxView = pushBuffer(idxArr, 34963);

  const { min, max } = computeMinMax(part.geometry.positions);

  const posAccessor = accessors.length;
  accessors.push({
    bufferView: posView,
    componentType: 5126, // FLOAT
    count: posArr.length / 3,
    type: 'VEC3',
    min,
    max,
  });

  const normAccessor = accessors.length;
  accessors.push({
    bufferView: normView,
    componentType: 5126,
    count: normArr.length / 3,
    type: 'VEC3',
  });

  const idxAccessor = accessors.length;
  accessors.push({
    bufferView: idxView,
    componentType: 5123, // UNSIGNED_SHORT
    count: idxArr.length,
    type: 'SCALAR',
  });

  const mat = {
    name: `${part.name}_Mat`,
    doubleSided: part.doubleSided ?? true,
    pbrMetallicRoughness: {
      baseColorFactor: part.color,
      roughnessFactor: part.roughness,
      metallicFactor: part.metalness,
    },
  };
  if (part.alphaMode) {
    mat.alphaMode = part.alphaMode;
  }
  materials.push(mat);

  meshes.push({
    name: part.name,
    primitives: [
      {
        attributes: {
          POSITION: posAccessor,
          NORMAL: normAccessor,
        },
        indices: idxAccessor,
        material: idx,
      },
    ],
  });

  nodes.push({
    name: part.name,
    mesh: idx,
  });
});

const binBuffer = Buffer.concat(chunks);
const gltf = {
  asset: {
    version: '2.0',
    generator: 'BlinkChallenge Eye Anatomy GLB Generator',
  },
  scene: 0,
  scenes: [{ name: 'HumanEyeScene', nodes: nodes.map((_, i) => i) }],
  nodes,
  meshes,
  materials,
  accessors,
  bufferViews,
  buffers: [{ byteLength: binBuffer.length }],
};

const jsonRaw = Buffer.from(JSON.stringify(gltf), 'utf8');
const jsonPad = (4 - (jsonRaw.length % 4)) % 4;
const jsonBuffer =
  jsonPad > 0 ? Buffer.concat([jsonRaw, Buffer.from(' '.repeat(jsonPad))]) : jsonRaw;

const totalLength = 12 + 8 + jsonBuffer.length + 8 + binBuffer.length;
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0); // 'glTF'
header.writeUInt32LE(2, 4);
header.writeUInt32LE(totalLength, 8);

const jsonHeader = Buffer.alloc(8);
jsonHeader.writeUInt32LE(jsonBuffer.length, 0);
jsonHeader.writeUInt32LE(0x4e4f534a, 4); // 'JSON'

const binHeader = Buffer.alloc(8);
binHeader.writeUInt32LE(binBuffer.length, 0);
binHeader.writeUInt32LE(0x004e4942, 4); // 'BIN\0'

const glb = Buffer.concat([header, jsonHeader, jsonBuffer, binHeader, binBuffer]);

const outDir = path.resolve(
  'android/app/src/main/assets/eye3d',
);
fs.mkdirSync(outDir, { recursive: true });
const glbPath = path.join(outDir, 'human_eye.glb');
fs.writeFileSync(glbPath, glb);

const jsWrapperPath = path.join(outDir, 'human_eye_glb.js');
fs.writeFileSync(
  jsWrapperPath,
  `window.HUMAN_EYE_GLB_BASE64 = "${glb.toString('base64')}";\n`,
);

console.log(`Generated ${glbPath} (${glb.length} bytes) with ${parts.length} named meshes.`);
