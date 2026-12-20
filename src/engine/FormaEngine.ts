import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  getEnvironmentById,
  getPaletteById,
  type AppMode,
  type EnvironmentId,
  type FormId,
  type PaletteId,
  type SculptureConfig,
} from '../data/formaData';
import { generateFormation, getFormationIdIndex } from './formations';

const MAX_PARTICLES = 24000;
const STAR_COUNT = 950;

export function detectSoftwareWebGL(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const probe = document.createElement('canvas');
    const gl =
      (probe.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probe.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return { supported: false, isSoftwareGl: false };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: false };
  }
}

const BACKDROP_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

const BACKDROP_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec2 uCenter;
  uniform vec3 uBgOuter;
  uniform vec3 uBgMid;
  uniform vec3 uBgInner;
  uniform vec3 uHaloPrimary;
  uniform vec3 uHaloSecondary;
  uniform float uShaftOpacity;
  uniform float uGlow;
  uniform float uAspect;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv - uCenter;
    vec2 pAspect = vec2(p.x * uAspect, p.y);
    float dist = length(pAspect);

    vec3 col = mix(uBgInner, uBgMid, smoothstep(0.0, 0.62, dist));
    col = mix(col, uBgOuter, smoothstep(0.38, 1.18, dist));

    // Primary volumetric glow behind the active sculpture
    float halo1 = exp(-dist * dist * 4.2);
    vec2 offset2 = vec2(sin(uTime * 0.14) * 0.12, cos(uTime * 0.11) * 0.08);
    float dist2 = length(pAspect - offset2);
    float halo2 = exp(-dist2 * dist2 * 2.8);

    col += uHaloPrimary * halo1 * (0.28 + 0.14 * uGlow);
    col += uHaloSecondary * halo2 * (0.14 + 0.08 * uGlow);

    // Subtle volumetric atmospheric curtains (aurora-like light waves)
    float waveA = sin(p.x * 3.4 + uTime * 0.18 + sin(p.y * 2.2) * 1.1) * 0.5 + 0.5;
    float waveB = cos(p.x * 2.1 - uTime * 0.12 + p.y * 1.8) * 0.5 + 0.5;
    float band = exp(-pow(p.y + 0.08 - sin(p.x * 2.2 + uTime * 0.15) * 0.14, 2.0) * 10.0);
    col += mix(uHaloPrimary, uHaloSecondary, waveB) * band * waveA * uShaftOpacity * 0.55;

    // Gentle vignette for museum framing
    float vig = smoothstep(1.38, 0.35, length((vUv - 0.5) * vec2(uAspect * 0.85, 1.0)));
    col *= mix(0.68, 1.0, vig);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const PARTICLE_VERT = /* glsl */ `
  attribute vec3 aTarget;
  attribute float aSeed;
  attribute float aPhase;
  attribute float aTargetPhase;

  uniform float uTime;
  uniform float uMorph;
  uniform float uFormId;
  uniform float uPrevFormId;
  uniform float uWave;
  uniform float uScale;
  uniform float uPointSize;
  uniform float uGlow;
  uniform float uPixelRatio;

  varying float vPhase;
  varying float vAlpha;
  varying float vSeed;

  vec3 applyKineticMotion(vec3 pos, float fId, float t, float seed, float phase, float wave) {
    vec3 outP = pos;
    float w = wave;

    if (fId < 0.5) {
      // Orbit: gentle breathing & orbital harmonic drift
      float pulse = 1.0 + 0.035 * w * sin(t * 1.2 + phase * 6.28318);
      outP *= pulse;
      outP.y += 0.055 * w * sin(t * 1.3 + outP.x * 2.1 + seed * 4.0);
    } else if (fId < 1.5) {
      // Bloom: organic petal expansion and folding breath
      float breath = 1.0 + 0.095 * w * sin(t * 1.05 + length(pos.xz) * 1.6);
      outP *= breath;
      outP.y += 0.06 * w * cos(t * 0.9 + phase * 5.0);
    } else if (fId < 2.5) {
      // Wave: continuous travelling wave field
      outP.y += 0.16 * w * sin(pos.x * 2.4 - t * 1.7 + pos.z * 0.8);
      outP.z += 0.06 * w * cos(pos.x * 1.6 + t * 1.1);
    } else if (fId < 3.5) {
      // Helix: subtle counter-torsion pulse rising up the spiral
      float ang = 0.18 * w * sin(t * 1.1 + pos.y * 1.8);
      float c = cos(ang);
      float s = sin(ang);
      outP.xz = mat2(c, -s, s, c) * outP.xz;
      outP.y += 0.03 * w * sin(t * 1.4 + seed * 6.28);
    } else if (fId < 4.5) {
      // Nebula: slow differential galactic arm swirl
      float r = length(pos.xz);
      float swirl = (0.35 / (0.65 + r)) * sin(t * 0.42) * w;
      float c = cos(swirl);
      float s = sin(swirl);
      outP.xz = mat2(c, -s, s, c) * outP.xz;
      outP.y += 0.08 * w * sin(t * 0.75 + r * 2.6 + seed * 6.28);
    } else if (fId < 5.5) {
      // Fractal: crisp harmonic breathing across nested shells
      float layerPulse = 1.0 + 0.045 * w * sin(t * 1.15 + phase * 9.0);
      outP *= layerPulse;
    } else if (fId < 6.5) {
      // Vortex: rapid swirling angular motion accelerating near the narrow throat
      float r = length(pos.xz);
      float spin = t * (0.42 + 0.65 / (0.4 + r * 1.2)) * (0.45 + 0.55 * w);
      float c = cos(spin);
      float s = sin(spin);
      outP.xz = mat2(c, -s, s, c) * outP.xz;
      outP.y += 0.07 * w * sin(t * 2.1 - r * 3.0 + seed * 6.28);
    } else {
      // Crystal: minimal sharp prismatic shimmer preserving crisp geometry
      outP *= 1.0 + 0.018 * w * sin(t * 1.4 + phase * 6.28318);
    }

    return outP;
  }

  void main() {
    // Smooth eased morph with subtle staggered organic wave based on seed
    float stagger = clamp((uMorph - aSeed * 0.16) / 0.84, 0.0, 1.0);
    float ease = stagger * stagger * (3.0 - 2.0 * stagger);

    vec3 p0 = applyKineticMotion(position, uPrevFormId, uTime, aSeed, aPhase, uWave);
    vec3 p1 = applyKineticMotion(aTarget, uFormId, uTime, aSeed, aTargetPhase, uWave);

    // Subtle mid-morph radial blossom so transitions feel sculptural, never linear
    float arc = sin(ease * 3.14159265) * (0.28 + aSeed * 0.25);
    vec3 morphed = mix(p0, p1, ease);
    float len = max(0.001, length(morphed));
    morphed += (morphed / len) * arc * 0.35;
    morphed *= uScale;

    vec4 mvPosition = modelViewMatrix * vec4(morphed, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float depth = max(1.0, -mvPosition.z);
    float sparkle = aSeed > 0.90 ? 1.85 : 1.0;
    float baseSize = (1.8 + aSeed * 3.4) * uPointSize * sparkle * (0.85 + 0.2 * uGlow);
    gl_PointSize = clamp(baseSize * uPixelRatio * (5.2 / depth), 1.0, 28.0);

    float phaseAnim = 0.08 * sin(uTime * 0.45 + aSeed * 6.28318);
    vPhase = clamp(mix(aPhase, aTargetPhase, ease) + phaseAnim, 0.0, 1.0);
    vSeed = aSeed;

    float depthFade = clamp(1.38 - depth * 0.11, 0.28, 1.0);
    vAlpha = depthFade * (0.36 + aSeed * 0.48) * (0.72 + 0.35 * uGlow);
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  uniform vec3 uColor0;
  uniform vec3 uColor1;
  uniform vec3 uColor2;
  uniform vec3 uColor3;
  uniform vec3 uColor4;
  uniform float uGlow;

  varying float vPhase;
  varying float vAlpha;
  varying float vSeed;

  vec3 samplePalette(float t) {
    float p = clamp(t, 0.0, 1.0) * 4.0;
    if (p < 1.0) return mix(uColor0, uColor1, p);
    if (p < 2.0) return mix(uColor1, uColor2, p - 1.0);
    if (p < 3.0) return mix(uColor2, uColor3, p - 2.0);
    return mix(uColor3, uColor4, p - 3.0);
  }

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Sharp luminous core + soft outer aura controlled by glow intensity
    float core = smoothstep(0.24, 0.0, d);
    float halo = exp(-d * d * (15.0 - min(7.0, uGlow * 2.8)));
    float intensity = core * 0.72 + halo * (0.48 + 0.3 * uGlow);

    vec3 col = samplePalette(vPhase);
    // Subtle hot-white pinpoint only at the very core of brightest particles
    if (vSeed > 0.88) {
      col = mix(col, vec3(1.0), core * 0.55);
    }

    float alpha = clamp(intensity * vAlpha, 0.0, 0.92);
    gl_FragColor = vec4(col * intensity, alpha);
  }
`;

const STAR_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vTwinkle;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / max(4.0, -mvPos.z)), 1.0, 4.5);
    vTwinkle = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 0.8 + aPhase * 6.28318));
  }
`;

const STAR_FRAG = /* glsl */ `
  uniform vec3 uColor;
  varying float vTwinkle;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.05, d) * vTwinkle * 0.42;
    gl_FragColor = vec4(uColor, a);
  }
`;

function createCrystalWireframe(): THREE.LineSegments {
  const verts: number[] = [];
  const ringTop: [number, number, number][] = [];
  const ringLow: [number, number, number][] = [];
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2;
    ringTop.push([Math.cos(a) * 0.78, 0.42, Math.sin(a) * 0.78]);
    const aLow = a + Math.PI / 6;
    ringLow.push([Math.cos(aLow) * 0.68, -0.44, Math.sin(aLow) * 0.68]);
  }
  const top: [number, number, number] = [0, 1.56, 0];
  const bot: [number, number, number] = [0, -1.56, 0];
  const push = (p1: [number, number, number], p2: [number, number, number]) => {
    verts.push(p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
  };
  for (let s = 0; s < 6; s++) {
    const n = (s + 1) % 6;
    push(top, ringTop[s]);
    push(ringTop[s], ringTop[n]);
    push(ringTop[s], ringLow[s]);
    push(ringTop[n], ringLow[s]);
    push(ringLow[s], ringLow[n]);
    push(ringLow[s], bot);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  const mat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return new THREE.LineSegments(geo, mat);
}

function createFractalWireframe(): THREE.LineSegments {
  const geo = new THREE.IcosahedronGeometry(1.42, 0);
  const edges = new THREE.EdgesGeometry(geo);
  geo.dispose();
  const mat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return new THREE.LineSegments(edges, mat);
}

function createOrbitHaloRing(): THREE.LineLoop {
  const pts: THREE.Vector3[] = [];
  const segs = 96;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * 1.54, 0, Math.sin(a) * 1.54));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return new THREE.LineLoop(geo, mat);
}

interface FormaEngineOptions {
  container: HTMLElement;
  initialConfig: SculptureConfig;
  initialMode: AppMode;
  initialPaused: boolean;
  isSoftwareGl: boolean;
  onContextLost: () => void;
}

export class FormaEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private backdropScene: THREE.Scene;
  private backdropCamera: THREE.OrthographicCamera;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;

  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;
  private lastNow = 0;
  private elapsed = 0;
  private paused = false;
  private mode: AppMode;
  private config: SculptureConfig;

  private currentFormation: FormId;
  private prevFormation: FormId;
  private morphProgress = 1;
  private userDragging = false;
  private userMovedCamera = false;

  private formationCache = new Map<FormId, ReturnType<typeof generateFormation>>();

  private particleGeometry: THREE.BufferGeometry;
  private particleMaterial: THREE.ShaderMaterial;
  private particlePoints: THREE.Points;
  private backdropMaterial: THREE.ShaderMaterial;
  private starMaterial: THREE.ShaderMaterial;
  private starPoints: THREE.Points;

  private orbitRing: THREE.LineLoop;
  private fractalLines: THREE.LineSegments;
  private crystalLines: THREE.LineSegments;
  private sculptureGroup: THREE.Group;

  private targetPaletteColors: THREE.Color[];
  private currentPaletteColors: THREE.Color[];
  private targetEnv: ReturnType<typeof getEnvironmentById>;
  private targetCenter = new THREE.Vector2(0.5, 0.5);
  private currentCenter = new THREE.Vector2(0.5, 0.5);
  private desiredTarget = new THREE.Vector3(0, 0, 0);
  private desiredDistance = 5.4;
  private resizeObserver: ResizeObserver;
  private contextLostHandler: (e: Event) => void;
  private pointerParallax = new THREE.Vector2(0, 0);
  private smoothParallax = new THREE.Vector2(0, 0);
  private pointerMoveHandler: (e: PointerEvent) => void;

  private _tempColor = new THREE.Color();

  constructor(opts: FormaEngineOptions) {
    this.container = opts.container;
    this.isSoftwareGl = opts.isSoftwareGl;
    this.config = { ...opts.initialConfig };
    this.mode = opts.initialMode;
    this.paused = opts.initialPaused;
    this.currentFormation = opts.initialConfig.formation;
    this.prevFormation = opts.initialConfig.formation;

    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.autoClear = false;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.setAttribute('aria-label', 'Interactive rotating three-dimensional particle sculpture. Drag to rotate, scroll to zoom.');
    this.container.appendChild(this.renderer.domElement);

    this.contextLostHandler = (e: Event) => {
      e.preventDefault();
      opts.onContextLost();
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this.contextLostHandler);

    // Full-screen atmospheric backdrop pass
    this.backdropScene = new THREE.Scene();
    this.backdropCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.targetEnv = getEnvironmentById(this.config.environment);

    this.backdropMaterial = new THREE.ShaderMaterial({
      vertexShader: BACKDROP_VERT,
      fragmentShader: BACKDROP_FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uCenter: { value: new THREE.Vector2(0.5, 0.5) },
        uBgOuter: { value: new THREE.Color(this.targetEnv.bgOuter) },
        uBgMid: { value: new THREE.Color(this.targetEnv.bgMid) },
        uBgInner: { value: new THREE.Color(this.targetEnv.bgInner) },
        uHaloPrimary: { value: new THREE.Color(this.targetEnv.haloPrimary) },
        uHaloSecondary: { value: new THREE.Color(this.targetEnv.haloSecondary) },
        uShaftOpacity: { value: this.targetEnv.shaftOpacity },
        uGlow: { value: this.config.glowIntensity },
        uAspect: { value: width / height },
      },
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.backdropMaterial);
    this.backdropScene.add(quad);

    // Main 3D scene
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    this.camera.position.set(1.2, 1.0, 5.2);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 9.5;
    this.controls.rotateSpeed = 0.65;
    this.controls.zoomSpeed = 0.85;
    this.controls.addEventListener('start', () => {
      this.userDragging = true;
      this.userMovedCamera = true;
    });
    this.controls.addEventListener('end', () => {
      this.userDragging = false;
    });

    // Subtle deep parallax starfield
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(STAR_COUNT * 3);
    const starSize = new Float32Array(STAR_COUNT);
    const starPhase = new Float32Array(STAR_COUNT);
    for (let i = 0; i < STAR_COUNT; i++) {
      const r = 8 + Math.random() * 20;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      starSize[i] = 0.6 + Math.random() * 1.4;
      starPhase[i] = Math.random();
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSize, 1));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));
    this.starMaterial = new THREE.ShaderMaterial({
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uColor: { value: new THREE.Color(this.targetEnv.starTint) },
      },
    });
    this.starPoints = new THREE.Points(starGeo, this.starMaterial);
    this.scene.add(this.starPoints);

    // Sculpture group (rotates gracefully around origin)
    this.sculptureGroup = new THREE.Group();
    this.sculptureGroup.rotation.set(-0.24, 0.35, 0);
    this.scene.add(this.sculptureGroup);

    // Initialize particle buffers once for zero-allocation morphing & count scaling
    const initData = this.getFormation(this.currentFormation);
    this.particleGeometry = new THREE.BufferGeometry();
    this.particleGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(initData.positions), 3));
    this.particleGeometry.setAttribute('aTarget', new THREE.BufferAttribute(new Float32Array(initData.positions), 3));
    this.particleGeometry.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(initData.seeds), 1));
    this.particleGeometry.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(initData.phases), 1));
    this.particleGeometry.setAttribute('aTargetPhase', new THREE.BufferAttribute(new Float32Array(initData.phases), 1));
    this.particleGeometry.setDrawRange(0, Math.min(MAX_PARTICLES, Math.max(2000, this.config.particleCount)));

    const palette = getPaletteById(this.config.palette);
    this.currentPaletteColors = palette.colors.map((hex) => new THREE.Color(hex));
    this.targetPaletteColors = palette.colors.map((hex) => new THREE.Color(hex));

    this.particleMaterial = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uMorph: { value: 1 },
        uFormId: { value: getFormationIdIndex(this.currentFormation) },
        uPrevFormId: { value: getFormationIdIndex(this.currentFormation) },
        uWave: { value: this.config.waveIntensity },
        uScale: { value: this.config.shapeScale },
        uPointSize: { value: this.config.particleSize },
        uGlow: { value: this.config.glowIntensity },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uColor0: { value: this.currentPaletteColors[0].clone() },
        uColor1: { value: this.currentPaletteColors[1].clone() },
        uColor2: { value: this.currentPaletteColors[2].clone() },
        uColor3: { value: this.currentPaletteColors[3].clone() },
        uColor4: { value: this.currentPaletteColors[4].clone() },
      },
    });

    this.particlePoints = new THREE.Points(this.particleGeometry, this.particleMaterial);
    this.particlePoints.frustumCulled = false;
    this.sculptureGroup.add(this.particlePoints);

    // Subtle geometric accent overlays for signature museum silhouettes
    this.orbitRing = createOrbitHaloRing();
    this.fractalLines = createFractalWireframe();
    this.crystalLines = createCrystalWireframe();
    this.sculptureGroup.add(this.orbitRing, this.fractalLines, this.crystalLines);

    this.applyModeTargets(width, height, true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.pointerMoveHandler = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      this.pointerParallax.set(nx, ny);
    };
    window.addEventListener('pointermove', this.pointerMoveHandler, { passive: true });

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);

    this.updateDataAttributes();
    this.lastNow = performance.now();
    this.tick();
  }

  private getFormation(id: FormId) {
    let data = this.formationCache.get(id);
    if (!data) {
      data = generateFormation(id, MAX_PARTICLES);
      this.formationCache.set(id, data);
    }
    return data;
  }

  private updateDataAttributes() {
    this.container.setAttribute('data-engine', 'webgl');
    this.container.setAttribute('data-formation', this.config.formation);
    this.container.setAttribute('data-palette', this.config.palette);
    this.container.setAttribute('data-environment', this.config.environment);
    this.container.setAttribute('data-mode', this.mode);
  }

  private applyModeTargets(width: number, height: number, snap = false) {
    const mobile = width < 768;
    if (this.mode === 'intro') {
      this.desiredTarget.set(0, -0.02, 0);
      this.desiredDistance = mobile ? 6.4 : 5.65;
      this.targetCenter.set(0.5, 0.5);
    } else if (this.mode === 'gallery') {
      if (mobile) {
        this.desiredTarget.set(0, 0.55, 0);
        this.desiredDistance = 7.45;
        this.targetCenter.set(0.5, 0.56);
      } else {
        this.desiredTarget.set(-0.98, -0.05, 0);
        this.desiredDistance = 5.4;
        this.targetCenter.set(0.66, 0.49);
      }
    } else if (this.mode === 'studio') {
      if (mobile) {
        this.desiredTarget.set(0, 0.55, 0);
        this.desiredDistance = 6.4;
        this.targetCenter.set(0.5, 0.34);
      } else {
        this.desiredTarget.set(0.75, 0.0, 0);
        this.desiredDistance = 5.55;
        this.targetCenter.set(0.38, 0.5);
      }
    } else if (this.mode === 'experience') {
      this.desiredTarget.set(0, 0, 0);
      this.desiredDistance = mobile ? 5.3 : 4.45;
      this.targetCenter.set(0.5, 0.5);
    } else {
      // Exhibition / Environments backdrop
      this.desiredTarget.set(0, 0, 0);
      this.desiredDistance = 6.2;
      this.targetCenter.set(0.5, 0.5);
    }

    if (snap) {
      this.controls.target.copy(this.desiredTarget);
      this.currentCenter.copy(this.targetCenter);
      this.camera.position.set(
        this.desiredTarget.x + 0.55,
        this.desiredTarget.y + 0.9,
        this.desiredTarget.z + this.desiredDistance,
      );
      this.controls.update();
    }
  }

  public setConfig(next: SculptureConfig) {
    const formationChanged = next.formation !== this.currentFormation;
    const paletteChanged = next.palette !== this.config.palette;
    const envChanged = next.environment !== this.config.environment;

    this.config = { ...next };

    if (formationChanged) {
      this.triggerMorph(next.formation);
    }
    if (paletteChanged) {
      this.setPaletteTarget(next.palette);
    }
    if (envChanged) {
      this.setEnvironmentTarget(next.environment);
    }

    this.particleGeometry.setDrawRange(0, Math.min(MAX_PARTICLES, Math.max(2000, Math.round(next.particleCount))));
    this.particleMaterial.uniforms.uWave.value = next.waveIntensity;
    this.particleMaterial.uniforms.uScale.value = next.shapeScale;
    this.particleMaterial.uniforms.uPointSize.value = next.particleSize;
    this.particleMaterial.uniforms.uGlow.value = next.glowIntensity;
    this.backdropMaterial.uniforms.uGlow.value = next.glowIntensity;

    this.updateDataAttributes();
  }

  public setMode(mode: AppMode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.userMovedCamera = false;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.applyModeTargets(width, height, false);
    this.updateDataAttributes();
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
  }

  public resetCamera() {
    this.userMovedCamera = false;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.applyModeTargets(width, height, false);
  }

  private setPaletteTarget(paletteId: PaletteId) {
    const p = getPaletteById(paletteId);
    for (let i = 0; i < 5; i++) {
      this.targetPaletteColors[i].set(p.colors[i]);
    }
  }

  private setEnvironmentTarget(envId: EnvironmentId) {
    this.targetEnv = getEnvironmentById(envId);
  }

  private triggerMorph(nextId: FormId) {
    const posAttr = this.particleGeometry.getAttribute('position') as THREE.BufferAttribute;
    const targetAttr = this.particleGeometry.getAttribute('aTarget') as THREE.BufferAttribute;
    const phaseAttr = this.particleGeometry.getAttribute('aPhase') as THREE.BufferAttribute;
    const targetPhaseAttr = this.particleGeometry.getAttribute('aTargetPhase') as THREE.BufferAttribute;

    // Snapshot the currently visible blended state so rapid clicks never pop
    const posArr = posAttr.array as Float32Array;
    const tgtArr = targetAttr.array as Float32Array;
    const phArr = phaseAttr.array as Float32Array;
    const tgtPhArr = targetPhaseAttr.array as Float32Array;
    const m = this.morphProgress;
    const ease = m * m * (3 - 2 * m);

    for (let i = 0; i < posArr.length; i++) {
      posArr[i] = posArr[i] + (tgtArr[i] - posArr[i]) * ease;
    }
    for (let i = 0; i < phArr.length; i++) {
      phArr[i] = phArr[i] + (tgtPhArr[i] - phArr[i]) * ease;
    }

    const nextData = this.getFormation(nextId);
    tgtArr.set(nextData.positions);
    tgtPhArr.set(nextData.phases);

    posAttr.needsUpdate = true;
    targetAttr.needsUpdate = true;
    phaseAttr.needsUpdate = true;
    targetPhaseAttr.needsUpdate = true;

    this.prevFormation = this.currentFormation;
    this.currentFormation = nextId;
    this.morphProgress = 0;

    this.particleMaterial.uniforms.uPrevFormId.value = getFormationIdIndex(this.prevFormation);
    this.particleMaterial.uniforms.uFormId.value = getFormationIdIndex(this.currentFormation);
    this.particleMaterial.uniforms.uMorph.value = 0;
  }

  private resize() {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.particleMaterial.uniforms.uPixelRatio.value = dpr;
    this.starMaterial.uniforms.uPixelRatio.value = dpr;
    this.backdropMaterial.uniforms.uAspect.value = width / height;
    this.applyModeTargets(width, height, false);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 6);
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastNow) / 1000));
    this.lastNow = now;

    if (!this.paused) {
      this.elapsed += dt * this.config.particleSpeed;
      if (!this.userDragging) {
        this.sculptureGroup.rotation.y += dt * this.config.rotationSpeed;
      }
    }

    // Subtle morph interpolation (always progresses smoothly even when paused so selection updates immediately)
    if (this.morphProgress < 1) {
      this.morphProgress = Math.min(1, this.morphProgress + dt * 1.45);
      this.particleMaterial.uniforms.uMorph.value = this.morphProgress;
    }

    // Smooth palette color transitions
    const colorLerp = 1 - Math.exp(-dt * 5.8);
    for (let i = 0; i < 5; i++) {
      this.currentPaletteColors[i].lerp(this.targetPaletteColors[i], colorLerp);
    }
    this.particleMaterial.uniforms.uColor0.value.copy(this.currentPaletteColors[0]);
    this.particleMaterial.uniforms.uColor1.value.copy(this.currentPaletteColors[1]);
    this.particleMaterial.uniforms.uColor2.value.copy(this.currentPaletteColors[2]);
    this.particleMaterial.uniforms.uColor3.value.copy(this.currentPaletteColors[3]);
    this.particleMaterial.uniforms.uColor4.value.copy(this.currentPaletteColors[4]);
    this.particleMaterial.uniforms.uTime.value = this.elapsed;

    // Smooth atmosphere & environment transitions
    const envLerp = 1 - Math.exp(-dt * 4.5);
    this.backdropMaterial.uniforms.uTime.value = this.elapsed;
    this.backdropMaterial.uniforms.uBgOuter.value.lerp(this._tempColor.set(this.targetEnv.bgOuter), envLerp);
    this.backdropMaterial.uniforms.uBgMid.value.lerp(this._tempColor.set(this.targetEnv.bgMid), envLerp);
    this.backdropMaterial.uniforms.uBgInner.value.lerp(this._tempColor.set(this.targetEnv.bgInner), envLerp);
    this.backdropMaterial.uniforms.uHaloPrimary.value.lerp(this._tempColor.set(this.targetEnv.haloPrimary), envLerp);
    this.backdropMaterial.uniforms.uHaloSecondary.value.lerp(this._tempColor.set(this.targetEnv.haloSecondary), envLerp);
    this.backdropMaterial.uniforms.uShaftOpacity.value = THREE.MathUtils.lerp(
      this.backdropMaterial.uniforms.uShaftOpacity.value,
      this.targetEnv.shaftOpacity,
      envLerp,
    );
    this.currentCenter.lerp(this.targetCenter, 1 - Math.exp(-dt * 3.5));
    this.backdropMaterial.uniforms.uCenter.value.copy(this.currentCenter);

    this.starMaterial.uniforms.uTime.value = this.elapsed;
    this.starMaterial.uniforms.uColor.value.lerp(this._tempColor.set(this.targetEnv.starTint), envLerp);
    this.starPoints.rotation.y += dt * 0.012;

    // Subtle wireframe & halo accent overlays unique to Orbit / Fractal / Crystal
    const ringMat = this.orbitRing.material as THREE.LineBasicMaterial;
    const fractalMat = this.fractalLines.material as THREE.LineBasicMaterial;
    const crystalMat = this.crystalLines.material as THREE.LineBasicMaterial;

    const ringTarget = this.currentFormation === 'orbit' ? 0.16 : 0.0;
    const fractalTarget = this.currentFormation === 'fractal' ? 0.18 : 0.0;
    const crystalTarget = this.currentFormation === 'crystal' ? 0.24 : 0.0;

    ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, ringTarget, 4.0, dt);
    ringMat.color.copy(this.currentPaletteColors[3]);
    this.orbitRing.scale.setScalar(this.config.shapeScale);

    fractalMat.opacity = THREE.MathUtils.damp(fractalMat.opacity, fractalTarget, 4.0, dt);
    fractalMat.color.copy(this.currentPaletteColors[2]);
    this.fractalLines.scale.setScalar(this.config.shapeScale);

    crystalMat.opacity = THREE.MathUtils.damp(crystalMat.opacity, crystalTarget, 4.0, dt);
    crystalMat.color.copy(this.currentPaletteColors[2]);
    this.crystalLines.scale.setScalar(this.config.shapeScale);

    // Subtle parallax tilt & smooth mode camera framing
    this.smoothParallax.lerp(this.pointerParallax, 1 - Math.exp(-dt * 2.5));
    if (!this.userDragging) {
      this.sculptureGroup.rotation.x = THREE.MathUtils.damp(
        this.sculptureGroup.rotation.x,
        -0.22 + this.smoothParallax.y * 0.1 + 0.08 * Math.sin(this.elapsed * 0.45),
        2.5,
        dt,
      );
    }

    // Damp camera target per active view (Intro / Gallery / Studio / Experience)
    this.controls.target.lerp(this.desiredTarget, 1 - Math.exp(-dt * 3.8));
    if (!this.userMovedCamera && !this.userDragging) {
      const currentDist = this.camera.position.distanceTo(this.controls.target);
      const nextDist = THREE.MathUtils.damp(currentDist, this.desiredDistance, 2.8, dt);
      const dir = this.camera.position.clone().sub(this.controls.target);
      if (dir.lengthSq() > 0.0001) {
        dir.normalize().multiplyScalar(nextDist);
        this.camera.position.copy(this.controls.target).add(dir);
      }
    }

    this.controls.update();

    this.renderer.clear();
    this.renderer.render(this.backdropScene, this.backdropCamera);
    this.renderer.clearDepth();
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('pointermove', this.pointerMoveHandler);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.contextLostHandler);
    this.controls.dispose();

    this.particleGeometry.dispose();
    this.particleMaterial.dispose();
    this.starPoints.geometry.dispose();
    this.starMaterial.dispose();
    this.orbitRing.geometry.dispose();
    (this.orbitRing.material as THREE.Material).dispose();
    this.fractalLines.geometry.dispose();
    (this.fractalLines.material as THREE.Material).dispose();
    this.crystalLines.geometry.dispose();
    (this.crystalLines.material as THREE.Material).dispose();
    this.backdropMaterial.dispose();
    this.backdropScene.children.forEach((child) => {
      if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
