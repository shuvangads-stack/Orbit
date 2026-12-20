import {
  DEFAULT_CONFIG,
  FORMA_ENVIRONMENTS,
  FORMA_PALETTES,
  FORMA_SCULPTURES,
  type EnvironmentId,
  type FormId,
  type PaletteId,
  type SavedPreset,
  type SculptureConfig,
} from '../data/formaData';

export const STORAGE_KEY = 'forma_saved_presets_v1';

const VALID_FORMS = new Set<FormId>(FORMA_SCULPTURES.map((s) => s.id));
const VALID_PALETTES = new Set<PaletteId>(FORMA_PALETTES.map((p) => p.id));
const VALID_ENVS = new Set<EnvironmentId>(FORMA_ENVIRONMENTS.map((e) => e.id));

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

/**
 * Safely normalizes any untrusted sculpture configuration object, clamping
 * numeric ranges and validating enum IDs so imported JSON can never break rendering.
 */
export function sanitizeConfig(raw: unknown): SculptureConfig {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const formation = typeof src.formation === 'string' && VALID_FORMS.has(src.formation as FormId)
    ? (src.formation as FormId)
    : DEFAULT_CONFIG.formation;
  const palette = typeof src.palette === 'string' && VALID_PALETTES.has(src.palette as PaletteId)
    ? (src.palette as PaletteId)
    : DEFAULT_CONFIG.palette;
  const environment = typeof src.environment === 'string' && VALID_ENVS.has(src.environment as EnvironmentId)
    ? (src.environment as EnvironmentId)
    : DEFAULT_CONFIG.environment;

  return {
    formation,
    palette,
    environment,
    particleCount: Math.round(clampNumber(src.particleCount, 2000, 24000, DEFAULT_CONFIG.particleCount)),
    particleSize: Number(clampNumber(src.particleSize, 0.4, 2.2, DEFAULT_CONFIG.particleSize).toFixed(2)),
    particleSpeed: Number(clampNumber(src.particleSpeed, 0.1, 2.5, DEFAULT_CONFIG.particleSpeed).toFixed(2)),
    rotationSpeed: Number(clampNumber(src.rotationSpeed, 0, 1.2, DEFAULT_CONFIG.rotationSpeed).toFixed(2)),
    glowIntensity: Number(clampNumber(src.glowIntensity, 0.3, 2.0, DEFAULT_CONFIG.glowIntensity).toFixed(2)),
    waveIntensity: Number(clampNumber(src.waveIntensity, 0, 1.8, DEFAULT_CONFIG.waveIntensity).toFixed(2)),
    shapeScale: Number(clampNumber(src.shapeScale, 0.55, 1.6, DEFAULT_CONFIG.shapeScale).toFixed(2)),
  };
}

export function exportConfigJson(name: string, config: SculptureConfig): string {
  const payload = {
    schema: 'forma.sculpture.v1',
    name: name.trim().slice(0, 80) || 'Untitled Sculpture',
    exportedAt: new Date().toISOString(),
    config: sanitizeConfig(config),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportedConfigJson(
  jsonText: string,
): { ok: true; name: string; config: SculptureConfig } | { ok: false; error: string } {
  if (!jsonText.trim()) {
    return { ok: false, error: 'JSON input is empty.' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Expected a JSON object containing sculpture settings.' };
  }
  const obj = parsed as Record<string, unknown>;
  const rawConfig = obj.config && typeof obj.config === 'object' ? obj.config : obj;
  const cfgObj = rawConfig as Record<string, unknown>;

  const hasAnyRecognizedKey = [
    'formation',
    'palette',
    'environment',
    'particleCount',
    'particleSize',
    'particleSpeed',
    'rotationSpeed',
    'glowIntensity',
    'waveIntensity',
    'shapeScale',
  ].some((k) => k in cfgObj);

  if (!hasAnyRecognizedKey) {
    return { ok: false, error: 'JSON does not contain valid FORMA sculpture settings.' };
  }

  const rawName = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : 'Imported Sculpture';
  return {
    ok: true,
    name: rawName.slice(0, 80),
    config: sanitizeConfig(rawConfig),
  };
}

export function createSavedPreset(name: string, config: SculptureConfig, nowIso = new Date().toISOString()): SavedPreset {
  const cleanName = name.trim().slice(0, 80) || 'Untitled Study';
  const id = `preset_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  return {
    id,
    name: cleanName,
    createdAt: nowIso,
    updatedAt: nowIso,
    config: sanitizeConfig(config),
  };
}

export function renameSavedPreset(
  presets: SavedPreset[],
  id: string,
  newName: string,
  nowIso = new Date().toISOString(),
): SavedPreset[] {
  const clean = newName.trim().slice(0, 80);
  if (!clean) return presets;
  return presets.map((p) => (p.id === id ? { ...p, name: clean, updatedAt: nowIso } : p));
}

export function deleteSavedPreset(presets: SavedPreset[], id: string): SavedPreset[] {
  return presets.filter((p) => p.id !== id);
}

export function loadSavedPresets(): SavedPreset[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        id: typeof item.id === 'string' ? item.id : `preset_${Math.random().toString(36).slice(2, 8)}`,
        name: typeof item.name === 'string' && item.name.trim() ? item.name.trim().slice(0, 80) : 'Untitled Study',
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
        config: sanitizeConfig(item.config),
      }));
  } catch {
    return [];
  }
}

export function persistSavedPresets(presets: SavedPreset[]): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
    return true;
  } catch {
    return false;
  }
}
