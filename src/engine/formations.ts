import type { FormId } from '../data/formaData';

export interface FormationData {
  positions: Float32Array;
  phases: Float32Array;
  seeds: Float32Array;
}

const TAU = Math.PI * 2;
const PHI = (1 + Math.sqrt(5)) / 2;

/**
 * Deterministic mulberry32 PRNG so sculpture geometries are reproducible
 * and unit-testable across runs.
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Shared unit icosahedron vertices & edges for crisp Fractal & Crystal sculptures
const ICO_RAW: [number, number, number][] = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
];
const ICO_VERTS: [number, number, number][] = ICO_RAW.map(([x, y, z]) => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
});

const ICO_EDGES: [number, number][] = [];
for (let i = 0; i < ICO_VERTS.length; i++) {
  for (let j = i + 1; j < ICO_VERTS.length; j++) {
    const d = Math.hypot(
      ICO_VERTS[i][0] - ICO_VERTS[j][0],
      ICO_VERTS[i][1] - ICO_VERTS[j][1],
      ICO_VERTS[i][2] - ICO_VERTS[j][2],
    );
    if (d < 1.15) ICO_EDGES.push([i, j]);
  }
}

const ICO_FACES: [number, number, number][] = [];
for (let i = 0; i < ICO_VERTS.length; i++) {
  for (let j = i + 1; j < ICO_VERTS.length; j++) {
    for (let k = j + 1; k < ICO_VERTS.length; k++) {
      const dij = Math.hypot(ICO_VERTS[i][0] - ICO_VERTS[j][0], ICO_VERTS[i][1] - ICO_VERTS[j][1], ICO_VERTS[i][2] - ICO_VERTS[j][2]);
      const djk = Math.hypot(ICO_VERTS[j][0] - ICO_VERTS[k][0], ICO_VERTS[j][1] - ICO_VERTS[k][1], ICO_VERTS[j][2] - ICO_VERTS[k][2]);
      const dik = Math.hypot(ICO_VERTS[i][0] - ICO_VERTS[k][0], ICO_VERTS[i][1] - ICO_VERTS[k][1], ICO_VERTS[i][2] - ICO_VERTS[k][2]);
      if (dij < 1.15 && djk < 1.15 && dik < 1.15) ICO_FACES.push([i, j, k]);
    }
  }
}

function writeEdgePoint(
  out: Float32Array,
  idx: number,
  a: [number, number, number],
  b: [number, number, number],
  t: number,
  scale: number,
  jitterX: number,
  jitterY: number,
  jitterZ: number,
) {
  out[idx] = (a[0] + (b[0] - a[0]) * t) * scale + jitterX;
  out[idx + 1] = (a[1] + (b[1] - a[1]) * t) * scale + jitterY;
  out[idx + 2] = (a[2] + (b[2] - a[2]) * t) * scale + jitterZ;
}

/**
 * Generates reproducible 3D particle coordinates, normalized color phase [0..1],
 * and per-particle random seed [0..1] for each of the 8 FORMA sculptures.
 */
export function generateFormation(id: FormId, count: number): FormationData {
  const safeCount = Math.max(200, Math.floor(count));
  const positions = new Float32Array(safeCount * 3);
  const phases = new Float32Array(safeCount);
  const seeds = new Float32Array(safeCount);
  const rng = createSeededRng(133742);

  // Build crisp hexagonal crystal bipyramid geometry once
  const crystalRing: [number, number, number][] = [];
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * TAU;
    crystalRing.push([Math.cos(a) * 0.78, 0.42, Math.sin(a) * 0.78]);
  }
  const crystalRingLow: [number, number, number][] = [];
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * TAU + Math.PI / 6;
    crystalRingLow.push([Math.cos(a) * 0.68, -0.44, Math.sin(a) * 0.68]);
  }
  const topApex: [number, number, number] = [0, 1.56, 0];
  const botApex: [number, number, number] = [0, -1.56, 0];

  const crystalEdges: [[number, number, number], [number, number, number]][] = [];
  const crystalFaces: [[number, number, number], [number, number, number], [number, number, number]][] = [];
  for (let s = 0; s < 6; s++) {
    const n = (s + 1) % 6;
    crystalEdges.push([topApex, crystalRing[s]]);
    crystalEdges.push([crystalRing[s], crystalRing[n]]);
    crystalEdges.push([crystalRing[s], crystalRingLow[s]]);
    crystalEdges.push([crystalRing[n], crystalRingLow[s]]);
    crystalEdges.push([crystalRingLow[s], crystalRingLow[n]]);
    crystalEdges.push([crystalRingLow[s], botApex]);

    crystalFaces.push([topApex, crystalRing[s], crystalRing[n]]);
    crystalFaces.push([crystalRing[s], crystalRing[n], crystalRingLow[s]]);
    crystalFaces.push([crystalRing[n], crystalRingLow[n], crystalRingLow[s]]);
    crystalFaces.push([botApex, crystalRingLow[n], crystalRingLow[s]]);
  }

  // Secondary tilted crystal shards for unmistakable museum-grade silhouette
  const shardTop: [number, number, number] = [0.95, 0.85, 0.3];
  const shardBot: [number, number, number] = [0.22, -0.95, -0.2];
  const shardPts: [number, number, number][] = [
    [0.52, 0.08, 0.25],
    [0.86, 0.14, 0.05],
    [0.64, -0.06, -0.25],
    [0.42, -0.1, 0.02],
  ];
  for (let s = 0; s < 4; s++) {
    const n = (s + 1) % 4;
    crystalEdges.push([shardTop, shardPts[s]]);
    crystalEdges.push([shardBot, shardPts[s]]);
    crystalEdges.push([shardPts[s], shardPts[n]]);
  }

  for (let i = 0; i < safeCount; i++) {
    const i3 = i * 3;
    const rnd = rng();
    seeds[i] = rnd;

    const u = TAU * ((i % 180) / 180);
    const v = TAU * (Math.floor(i / 180) / Math.max(1, safeCount / 180));

    let x = 0;
    let y = 0;
    let z = 0;
    let phase = 0.5;

    switch (id) {
      case 'orbit': {
        // Preserved original FORMA Orbit trefoil torus-knot equation
        const a = 1.02 + 0.36 * Math.cos(3 * u);
        const b = 0.19 * Math.cos(v);
        const q = 2 * u + 0.22 * Math.sin(v);
        if (i % 16 === 0) {
          // Faint celestial outer halo ring around the knot
          const ringAngle = rng() * TAU;
          const ringR = 1.52 + (rng() - 0.5) * 0.12;
          x = Math.cos(ringAngle) * ringR;
          y = (rng() - 0.5) * 0.08;
          z = Math.sin(ringAngle) * ringR;
          phase = (ringAngle / TAU) % 1;
        } else {
          x = (a + b) * Math.cos(q);
          y = 0.58 * Math.sin(3 * u) + 0.21 * Math.sin(v);
          z = (a + b) * Math.sin(q);
          phase = 0.5 + 0.48 * Math.sin(u + v * 0.32);
        }
        break;
      }

      case 'bloom': {
        // Preserved original FORMA Bloom spherical harmonic petals, refined depth
        const s = 1.04 + 0.26 * Math.sin(6 * u + 3 * v);
        const f = v * 0.5;
        x = s * Math.sin(f) * Math.cos(u);
        y = s * Math.cos(f) * 0.92;
        z = s * Math.sin(f) * Math.sin(u);
        phase = 0.5 + 0.48 * Math.sin(f * 2 + u * 0.5);
        break;
      }

      case 'wave': {
        // Flowing mathematical wave ribbon sheet + harmonic interference surface
        const uNorm = (i % 180) / 179;
        const vNorm = Math.floor(i / 180) / Math.max(1, Math.floor(safeCount / 180));
        const wx = (uNorm - 0.5) * 3.1;
        const wz = (vNorm - 0.5) * 2.1;
        const wy =
          0.52 * Math.sin(wx * 2.15 + wz * 0.9) +
          0.26 * Math.cos(wz * 3.2 - wx * 1.15) +
          0.14 * Math.sin(wx * 4.4);
        const curl = 0.14 * Math.sin(wz * 2.4);
        x = wx;
        y = wy;
        z = wz + curl;
        phase = 0.5 + 0.48 * Math.sin(wx * 1.6 + wz * 1.1);
        break;
      }

      case 'helix': {
        // Counter-woven double helix spiral with luminous base-pair rungs
        const t = i / safeCount;
        const ySpan = (t - 0.5) * 2.8;
        const twist = t * TAU * 2.75;
        const radius = 0.84 + 0.12 * Math.sin(t * TAU * 1.5);
        const bucket = i % 10;

        if (bucket < 4) {
          // Strand A (tube volume)
          const jitterA = (rng() - 0.5) * 0.16;
          const tubeR = radius + (rng() - 0.5) * 0.13;
          const a = twist + jitterA;
          x = Math.cos(a) * tubeR;
          y = ySpan + (rng() - 0.5) * 0.08;
          z = Math.sin(a) * tubeR;
          phase = 0.18 + 0.35 * t;
        } else if (bucket < 8) {
          // Strand B (opposite phase)
          const jitterB = (rng() - 0.5) * 0.16;
          const tubeR = radius + (rng() - 0.5) * 0.13;
          const a = twist + Math.PI + jitterB;
          x = Math.cos(a) * tubeR;
          y = ySpan + (rng() - 0.5) * 0.08;
          z = Math.sin(a) * tubeR;
          phase = 0.58 + 0.38 * (1 - t);
        } else {
          // Connecting harmonic rungs
          const stepIndex = Math.floor(t * 20);
          const rt = stepIndex / 20;
          const ry = (rt - 0.5) * 2.8;
          const ra = rt * TAU * 2.75;
          const mix = rng() * 2 - 1;
          x = Math.cos(ra) * radius * mix + (rng() - 0.5) * 0.03;
          y = ry + (rng() - 0.5) * 0.03;
          z = Math.sin(ra) * radius * mix + (rng() - 0.5) * 0.03;
          phase = 0.4 + 0.2 * Math.abs(mix);
        }
        break;
      }

      case 'nebula': {
        // Multi-arm cosmic spiral cloud with layered billowing dust filaments
        const armCount = 4;
        const arm = i % armCount;
        const radial = Math.pow(rng(), 0.72) * 1.9;
        const coreCloud = i % 7 === 0;

        if (coreCloud) {
          const theta = rng() * TAU;
          const phi = Math.acos(2 * rng() - 1);
          const rr = Math.pow(rng(), 1.4) * 0.65;
          x = rr * Math.sin(phi) * Math.cos(theta);
          y = rr * Math.cos(phi) * 0.55;
          z = rr * Math.sin(phi) * Math.sin(theta);
          phase = 0.48 + (rng() - 0.5) * 0.18;
        } else {
          const spiralAngle = (arm / armCount) * TAU + radial * 2.45 + (rng() - 0.5) * (0.45 + radial * 0.22);
          const spreadY = (rng() - 0.5) * (0.55 - Math.min(0.32, radial * 0.14)) + 0.22 * Math.sin(radial * 3.1 + arm);
          x = Math.cos(spiralAngle) * radial;
          y = spreadY;
          z = Math.sin(spiralAngle) * radial;
          phase = Math.min(0.99, Math.max(0.01, radial / 2.1 + (arm / armCount) * 0.22));
        }
        break;
      }

      case 'fractal': {
        // Recursive nested icosahedral shells & subdivided edge lattice
        const shellRoll = i % 12;
        if (shellRoll < 7) {
          // Outer & mid recursive wireframe edges (3 concentric rotated shells)
          const level = shellRoll < 3 ? 0 : shellRoll < 5 ? 1 : 2;
          const scale = level === 0 ? 1.42 : level === 1 ? 0.94 : 0.54;
          const edge = ICO_EDGES[Math.floor(rng() * ICO_EDGES.length)];
          const t = rng();
          writeEdgePoint(
            positions,
            i3,
            ICO_VERTS[edge[0]],
            ICO_VERTS[edge[1]],
            t,
            scale,
            (rng() - 0.5) * 0.025,
            (rng() - 0.5) * 0.025,
            (rng() - 0.5) * 0.025,
          );
          x = positions[i3];
          y = positions[i3 + 1];
          z = positions[i3 + 2];
          // Rotate middle shell for recursive depth
          if (level === 1) {
            const c = Math.cos(0.62);
            const s = Math.sin(0.62);
            const nx = x * c - z * s;
            const nz = x * s + z * c;
            x = nx;
            z = nz;
          } else if (level === 2) {
            const c = Math.cos(0.78);
            const s = Math.sin(0.78);
            const ny = y * c - z * s;
            const nz = y * s + z * c;
            y = ny;
            z = nz;
          }
          phase = level === 0 ? 0.15 + t * 0.25 : level === 1 ? 0.52 + t * 0.25 : 0.85;
        } else {
          // Sierpinski-like triangular face subdivisions on outer icosahedron
          const face = ICO_FACES[Math.floor(rng() * ICO_FACES.length)];
          let r1 = rng();
          let r2 = rng();
          if (r1 + r2 > 1) {
            r1 = 1 - r1;
            r2 = 1 - r2;
          }
          const r3 = 1 - r1 - r2;
          const v0 = ICO_VERTS[face[0]];
          const v1 = ICO_VERTS[face[1]];
          const v2 = ICO_VERTS[face[2]];
          // Push out slightly at centers for recursive faceted star appearance
          const centerPull = 1 - Math.max(r1, r2, r3);
          const sc = 1.18 + centerPull * 0.42;
          x = (v0[0] * r1 + v1[0] * r2 + v2[0] * r3) * sc;
          y = (v0[1] * r1 + v1[1] * r2 + v2[1] * r3) * sc;
          z = (v0[2] * r1 + v1[2] * r2 + v2[2] * r3) * sc;
          phase = 0.25 + centerPull * 0.7;
        }
        break;
      }

      case 'vortex': {
        // Powerful hyperbolic logarithmic spiral funnel rising from narrow throat to flared crown
        const t = Math.pow(rng(), 0.78);
        const strand = i % 6;
        const height = (t - 0.5) * 2.55;
        const radius = 0.18 + 1.48 * Math.pow(t, 1.38) + (rng() - 0.5) * (0.06 + t * 0.16);
        const angle = (strand / 6) * TAU + (1.0 - t) * 7.8 + Math.log(radius + 0.3) * 2.6 + (rng() - 0.5) * 0.25;
        x = Math.cos(angle) * radius;
        y = height + (rng() - 0.5) * 0.05;
        z = Math.sin(angle) * radius;
        phase = Math.min(0.98, Math.max(0.02, 0.9 - t * 0.78));
        break;
      }

      case 'crystal': {
        // Sharp elongated hexagonal bipyramid with twin shard & bright edge ridges
        const roll = i % 10;
        if (roll < 6) {
          // Crisp luminous dihedral ridges
          const edge = crystalEdges[Math.floor(rng() * crystalEdges.length)];
          const t = rng();
          writeEdgePoint(
            positions,
            i3,
            edge[0],
            edge[1],
            t,
            1.0,
            (rng() - 0.5) * 0.018,
            (rng() - 0.5) * 0.018,
            (rng() - 0.5) * 0.018,
          );
          x = positions[i3];
          y = positions[i3 + 1];
          z = positions[i3 + 2];
          phase = 0.48 + 0.48 * (Math.abs(y) / 1.56);
        } else if (roll < 9) {
          // Crystalline planar faces
          const face = crystalFaces[Math.floor(rng() * crystalFaces.length)];
          let r1 = rng();
          let r2 = rng();
          if (r1 + r2 > 1) {
            r1 = 1 - r1;
            r2 = 1 - r2;
          }
          const r3 = 1 - r1 - r2;
          x = face[0][0] * r1 + face[1][0] * r2 + face[2][0] * r3;
          y = face[0][1] * r1 + face[1][1] * r2 + face[2][1] * r3;
          z = face[0][2] * r1 + face[1][2] * r2 + face[2][2] * r3;
          phase = 0.08 + 0.55 * (1 - Math.abs(y) / 1.6);
        } else {
          // Suspended internal core lattice
          const a = rng() * TAU;
          const yy = (rng() - 0.5) * 1.85;
          const rr = (1 - Math.abs(yy) / 1.95) * 0.24 * rng();
          x = Math.cos(a) * rr;
          y = yy;
          z = Math.sin(a) * rr;
          phase = 0.92;
        }
        break;
      }
    }

    positions[i3] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;
    phases[i] = Math.min(1, Math.max(0, phase));
  }

  return { positions, phases, seeds };
}

export function getFormationIdIndex(id: FormId): number {
  const order: FormId[] = [
    'orbit',
    'bloom',
    'wave',
    'helix',
    'nebula',
    'fractal',
    'vortex',
    'crystal',
  ];
  return Math.max(0, order.indexOf(id));
}
