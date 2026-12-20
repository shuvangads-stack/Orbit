export type FormId =
  | 'orbit'
  | 'bloom'
  | 'wave'
  | 'helix'
  | 'nebula'
  | 'fractal'
  | 'vortex'
  | 'crystal';

export type PaletteId =
  | 'iris'
  | 'solar'
  | 'lagoon'
  | 'aurora'
  | 'nebula'
  | 'ocean'
  | 'inferno'
  | 'arctic';

export type EnvironmentId =
  | 'aurora'
  | 'nebula'
  | 'solar'
  | 'ocean'
  | 'inferno'
  | 'arctic';

export type AppMode = 'intro' | 'gallery' | 'studio' | 'exhibition' | 'environments' | 'experience';

export interface SculptureSpec {
  id: FormId;
  index: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  essay: string;
  formula: string;
  edition: string;
  year: string;
  featured?: boolean;
  defaultPalette: PaletteId;
  defaultEnvironment: EnvironmentId;
  defaultWave: number;
  defaultSpeed: number;
  defaultRotation: number;
  defaultScale: number;
}

export interface PaletteSpec {
  id: PaletteId;
  name: string;
  swatchA: string;
  swatchB: string;
  colors: [string, string, string, string, string];
  core?: boolean;
}

export interface EnvironmentSpec {
  id: EnvironmentId;
  name: string;
  mood: string;
  description: string;
  bgInner: string;
  bgMid: string;
  bgOuter: string;
  haloPrimary: string;
  haloSecondary: string;
  fogHex: string;
  accentHex: string;
  paletteId: PaletteId;
  starTint: string;
  shaftOpacity: number;
}

export interface SculptureConfig {
  formation: FormId;
  particleCount: number;
  particleSize: number;
  particleSpeed: number;
  rotationSpeed: number;
  palette: PaletteId;
  glowIntensity: number;
  waveIntensity: number;
  shapeScale: number;
  environment: EnvironmentId;
}

export interface StudioPreset {
  id: string;
  name: string;
  subtitle: string;
  config: SculptureConfig;
}

export interface SavedPreset {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  config: SculptureConfig;
}

export const FORMA_PALETTES: PaletteSpec[] = [
  {
    id: 'iris',
    name: 'Iris',
    swatchA: '#ad84ff',
    swatchB: '#64e5ff',
    colors: ['#8572ff', '#c091ff', '#f1caff', '#74deff', '#81acff'],
    core: true,
  },
  {
    id: 'solar',
    name: 'Solar',
    swatchA: '#ff6082',
    swatchB: '#ffcf72',
    colors: ['#ff4564', '#ff8461', '#ffeab0', '#ffbc52', '#fc668b'],
    core: true,
  },
  {
    id: 'lagoon',
    name: 'Lagoon',
    swatchA: '#4bfdbc',
    swatchB: '#498eff',
    colors: ['#388dff', '#51ffe1', '#ccfff7', '#45df9e', '#56beff'],
    core: true,
  },
  {
    id: 'aurora',
    name: 'Aurora',
    swatchA: '#10d981',
    swatchB: '#12ded0',
    colors: ['#05b86f', '#1be68a', '#b5fff6', '#12ded0', '#00b89c'],
    core: true,
  },
  {
    id: 'nebula',
    name: 'Nebula',
    swatchA: '#7a4fff',
    swatchB: '#f062d4',
    colors: ['#5a3df5', '#9d5cff', '#f4dcff', '#5798ff', '#e858c0'],
  },
  {
    id: 'ocean',
    name: 'Ocean',
    swatchA: '#0b78d1',
    swatchB: '#28e3f5',
    colors: ['#0a63b8', '#15a8e0', '#d4fbff', '#1cd6c9', '#3978ed'],
  },
  {
    id: 'inferno',
    name: 'Inferno',
    swatchA: '#e62e3d',
    swatchB: '#ff9e2c',
    colors: ['#cc1e35', '#ff5726', '#ffe9b0', '#ff981a', '#ff3b5c'],
  },
  {
    id: 'arctic',
    name: 'Arctic',
    swatchA: '#6ab8ff',
    swatchB: '#edf7ff',
    colors: ['#4b92e6', '#8ecfff', '#f5fbff', '#7ce7ff', '#6c95d6'],
  },
];

export const FORMA_ENVIRONMENTS: EnvironmentSpec[] = [
  {
    id: 'nebula',
    name: 'Nebula',
    mood: 'Cosmic purple and deep blue',
    description: 'Deep-space violet atmospheric scattering with sapphire depth fog and distant stardust drift.',
    bgInner: '#1b1438',
    bgMid: '#0b0a1d',
    bgOuter: '#04050c',
    haloPrimary: '#6d4aff',
    haloSecondary: '#477cff',
    fogHex: '#070614',
    accentHex: '#b9a6ff',
    paletteId: 'iris',
    starTint: '#d8d4ff',
    shaftOpacity: 0.16,
  },
  {
    id: 'aurora',
    name: 'Aurora',
    mood: 'Emerald green and turquoise',
    description: 'Polar night sky illuminated by emerald-green curtains and translucent turquoise mist.',
    bgInner: '#0a2b25',
    bgMid: '#051414',
    bgOuter: '#020708',
    haloPrimary: '#08b873',
    haloSecondary: '#11c9c0',
    fogHex: '#041110',
    accentHex: '#63f0c8',
    paletteId: 'aurora',
    starTint: '#c8fff0',
    shaftOpacity: 0.2,
  },
  {
    id: 'solar',
    name: 'Solar',
    mood: 'Golden and amber energy',
    description: 'Radiant coronal atmosphere radiating warm gold, rose-copper, and incandescent amber haze.',
    bgInner: '#301a0e',
    bgMid: '#150b09',
    bgOuter: '#080405',
    haloPrimary: '#ff7d3b',
    haloSecondary: '#ffb84d',
    fogHex: '#110906',
    accentHex: '#ffd182',
    paletteId: 'solar',
    starTint: '#ffe8cc',
    shaftOpacity: 0.18,
  },
  {
    id: 'ocean',
    name: 'Ocean',
    mood: 'Flowing blue and cyan',
    description: 'Pelagic midnight depths diffused with luminous cyan currents and deep marine twilight.',
    bgInner: '#0a233d',
    bgMid: '#051221',
    bgOuter: '#02070f',
    haloPrimary: '#0f82e6',
    haloSecondary: '#1fd6db',
    fogHex: '#040e1a',
    accentHex: '#70e4ff',
    paletteId: 'ocean',
    starTint: '#cceeff',
    shaftOpacity: 0.18,
  },
  {
    id: 'inferno',
    name: 'Inferno',
    mood: 'Crimson red and molten amber',
    description: 'Volcanic thermal chamber pulsing with ruby heat gradients and drifting ember glow.',
    bgInner: '#360d12',
    bgMid: '#170609',
    bgOuter: '#090304',
    haloPrimary: '#e62e3d',
    haloSecondary: '#ff7d26',
    fogHex: '#120506',
    accentHex: '#ff8a6b',
    paletteId: 'inferno',
    starTint: '#ffd4c7',
    shaftOpacity: 0.17,
  },
  {
    id: 'arctic',
    name: 'Arctic',
    mood: 'Icy blue and crystalline white',
    description: 'High-latitude glacial silence framed by crisp cerulean halos and diamond-bright air.',
    bgInner: '#13263d',
    bgMid: '#09131f',
    bgOuter: '#04080f',
    haloPrimary: '#63b4ff',
    haloSecondary: '#d6f0ff',
    fogHex: '#07101b',
    accentHex: '#c7e8ff',
    paletteId: 'arctic',
    starTint: '#f0f8ff',
    shaftOpacity: 0.19,
  },
];

export const FORMA_SCULPTURES: SculptureSpec[] = [
  {
    id: 'orbit',
    index: '01',
    name: 'Orbit',
    category: 'Kinetic studies',
    tagline: 'Rotating celestial particle system.',
    description: 'A sculpture made of light.\nChange its form, color and motion.',
    essay: 'Orbit traces a continuous (2,3) torus knot through suspended luminous dust, where harmonic modulation turns a single closed curve into a woven celestial ring.',
    formula: 'r(u,v) = (1 + 0.36 cos 3u + 0.18 cos v) · e^{i(2u + 0.22 sin v)}',
    edition: 'Permanent Collection',
    year: '2026',
    featured: true,
    defaultPalette: 'iris',
    defaultEnvironment: 'nebula',
    defaultWave: 0.55,
    defaultSpeed: 1.0,
    defaultRotation: 0.22,
    defaultScale: 1.0,
  },
  {
    id: 'bloom',
    index: '02',
    name: 'Bloom',
    category: 'Organic morphology',
    tagline: 'Expanding organic flower-like structure.',
    description: 'Radial petals breathing in slow symmetry.\nLight folded along spherical harmonics.',
    essay: 'Driven by layered spherical harmonic lobes, Bloom opens and closes like a living botanical corona suspended inside weightless light.',
    formula: 's(u,v) = 1.04 + 0.24 sin(6u + 3v) · sin(v/2)',
    edition: 'Permanent Collection',
    year: '2026',
    defaultPalette: 'solar',
    defaultEnvironment: 'solar',
    defaultWave: 0.65,
    defaultSpeed: 0.9,
    defaultRotation: 0.18,
    defaultScale: 1.0,
  },
  {
    id: 'wave',
    index: '03',
    name: 'Wave',
    category: 'Fluid mathematics',
    tagline: 'Flowing mathematical ribbon wave.',
    description: 'Standing currents carved across open space.\nInterference rendered as quiet tide.',
    essay: 'Wave translates two coupled sine fields into a rolling architectural ribbon, capturing the calm equilibrium between crest, trough, and forward drift.',
    formula: 'y(u,v) = 0.45 sin(v) + 0.56 sin(2u) · cos(v/2)',
    edition: 'Permanent Collection',
    year: '2026',
    defaultPalette: 'lagoon',
    defaultEnvironment: 'ocean',
    defaultWave: 0.85,
    defaultSpeed: 1.15,
    defaultRotation: 0.16,
    defaultScale: 1.05,
  },
  {
    id: 'helix',
    index: '04',
    name: 'Helix',
    category: 'Structural spiral',
    tagline: 'Counter-woven double-helix spiral.',
    description: 'Twin strands rising in golden tension.\nLinked by bridges of luminous resonance.',
    essay: 'Inspired by molecular geometry, Helix interleaves two opposing helical filaments joined by delicate harmonic rungs that shimmer along the vertical axis.',
    formula: 'H±(t) = (R cos(3t + φ±), t, R sin(3t + φ±))',
    edition: 'Permanent Collection',
    year: '2026',
    defaultPalette: 'aurora',
    defaultEnvironment: 'aurora',
    defaultWave: 0.4,
    defaultSpeed: 1.05,
    defaultRotation: 0.25,
    defaultScale: 0.98,
  },
  {
    id: 'nebula',
    index: '05',
    name: 'Nebula',
    category: 'Deep space field',
    tagline: 'Cloud-like cosmic spiral formation.',
    description: 'Billowing interstellar arms of glowing dust.\nVast depth sculpted from quiet gravity.',
    essay: 'Nebula layers four logarithmic spiral arms with soft volumetric dispersion and vertical turbulence, evoking a young star nursery drifting through midnight space.',
    formula: 'θ(r) = k · ln(r) + 2πn/4 + δ·sin(5r)',
    edition: 'Featured Exhibition',
    year: '2026',
    featured: true,
    defaultPalette: 'nebula',
    defaultEnvironment: 'nebula',
    defaultWave: 0.75,
    defaultSpeed: 0.68,
    defaultRotation: 0.14,
    defaultScale: 1.12,
  },
  {
    id: 'fractal',
    index: '06',
    name: 'Fractal',
    category: 'Recursive geometry',
    tagline: 'Recursive polyhedral light lattice.',
    description: 'Nested symmetries unfolding from one core.\nSelf-similar echoes suspended in depth.',
    essay: 'Fractal distributes luminous strata across recursively subdivided icosahedral shells and golden-ratio vertices, creating an architectural prism of pure order.',
    formula: 'P_{n+1} = T_s(P_n) ∪ R_φ(P_n) · r = φ^{-n/3}',
    edition: 'Featured Exhibition',
    year: '2026',
    featured: true,
    defaultPalette: 'arctic',
    defaultEnvironment: 'arctic',
    defaultWave: 0.35,
    defaultSpeed: 0.85,
    defaultRotation: 0.2,
    defaultScale: 1.02,
  },
  {
    id: 'vortex',
    index: '07',
    name: 'Vortex',
    category: 'Dynamic singularity',
    tagline: 'Swirling hyperbolic particle funnel.',
    description: 'Energy coiled around a silent center.\nAccelerating spirals drawn into ascent.',
    essay: 'Vortex compresses thousands of sweeping trajectories along a hyperbolic funnel, accelerating motion toward the central aperture while outer filaments disperse upward.',
    formula: 'r(z) = r_0 + c·e^{1.35z} · ω ∝ r^{-1.2}',
    edition: 'Featured Exhibition',
    year: '2026',
    defaultPalette: 'inferno',
    defaultEnvironment: 'inferno',
    defaultWave: 0.7,
    defaultSpeed: 1.35,
    defaultRotation: 0.38,
    defaultScale: 1.0,
  },
  {
    id: 'crystal',
    index: '08',
    name: 'Crystal',
    category: 'Faceted optics',
    tagline: 'Sharp geometric light sculpture.',
    description: 'Razor-edged facets balanced on a single axis.\nPure refraction held still in space.',
    essay: 'Crystal concentrates particle density along the vertices, dihedral ridges, and nested bipyramid planes of an elongated quartz twin, giving light unmistakable planar crispness.',
    formula: '|x| + |z| + α|y| = 1 ∪ R_{π/4}(octahedron)',
    edition: 'Permanent Collection',
    year: '2026',
    defaultPalette: 'aurora',
    defaultEnvironment: 'arctic',
    defaultWave: 0.2,
    defaultSpeed: 0.7,
    defaultRotation: 0.24,
    defaultScale: 1.02,
  },
];

export const DEFAULT_CONFIG: SculptureConfig = {
  formation: 'orbit',
  particleCount: 14000,
  particleSize: 1.0,
  particleSpeed: 1.0,
  rotationSpeed: 0.22,
  palette: 'iris',
  glowIntensity: 1.0,
  waveIntensity: 0.55,
  shapeScale: 1.0,
  environment: 'nebula',
};

export const STUDIO_PRESETS: StudioPreset[] = [
  {
    id: 'celestial-drift',
    name: 'Celestial Drift',
    subtitle: 'Orbit · Nebula',
    config: {
      formation: 'orbit',
      particleCount: 16000,
      particleSize: 1.05,
      particleSpeed: 0.9,
      rotationSpeed: 0.22,
      palette: 'iris',
      glowIntensity: 1.1,
      waveIntensity: 0.45,
      shapeScale: 1.05,
      environment: 'nebula',
    },
  },
  {
    id: 'emerald-veil',
    name: 'Emerald Veil',
    subtitle: 'Helix · Aurora',
    config: {
      formation: 'helix',
      particleCount: 14000,
      particleSize: 1.0,
      particleSpeed: 1.05,
      rotationSpeed: 0.28,
      palette: 'aurora',
      glowIntensity: 1.2,
      waveIntensity: 0.35,
      shapeScale: 1.0,
      environment: 'aurora',
    },
  },
  {
    id: 'crimson-storm',
    name: 'Crimson Storm',
    subtitle: 'Vortex · Inferno',
    config: {
      formation: 'vortex',
      particleCount: 18000,
      particleSize: 0.95,
      particleSpeed: 1.45,
      rotationSpeed: 0.44,
      palette: 'inferno',
      glowIntensity: 1.35,
      waveIntensity: 0.72,
      shapeScale: 1.02,
      environment: 'inferno',
    },
  },
  {
    id: 'quantum-lattice',
    name: 'Quantum Lattice',
    subtitle: 'Fractal · Ocean',
    config: {
      formation: 'fractal',
      particleCount: 15000,
      particleSize: 0.92,
      particleSpeed: 0.85,
      rotationSpeed: 0.19,
      palette: 'ocean',
      glowIntensity: 1.05,
      waveIntensity: 0.32,
      shapeScale: 1.06,
      environment: 'ocean',
    },
  },
  {
    id: 'glacial-spire',
    name: 'Glacial Spire',
    subtitle: 'Crystal · Arctic',
    config: {
      formation: 'crystal',
      particleCount: 12000,
      particleSize: 0.98,
      particleSpeed: 0.65,
      rotationSpeed: 0.24,
      palette: 'arctic',
      glowIntensity: 1.15,
      waveIntensity: 0.15,
      shapeScale: 1.08,
      environment: 'arctic',
    },
  },
  {
    id: 'solar-lotus',
    name: 'Solar Lotus',
    subtitle: 'Bloom · Solar',
    config: {
      formation: 'bloom',
      particleCount: 16000,
      particleSize: 1.08,
      particleSpeed: 0.95,
      rotationSpeed: 0.18,
      palette: 'solar',
      glowIntensity: 1.25,
      waveIntensity: 0.78,
      shapeScale: 1.02,
      environment: 'solar',
    },
  },
];

export function getSculptureById(id: FormId): SculptureSpec {
  return FORMA_SCULPTURES.find((s) => s.id === id) ?? FORMA_SCULPTURES[0];
}

export function getPaletteById(id: PaletteId): PaletteSpec {
  return FORMA_PALETTES.find((p) => p.id === id) ?? FORMA_PALETTES[0];
}

export function getEnvironmentById(id: EnvironmentId): EnvironmentSpec {
  return FORMA_ENVIRONMENTS.find((e) => e.id === id) ?? FORMA_ENVIRONMENTS[0];
}
