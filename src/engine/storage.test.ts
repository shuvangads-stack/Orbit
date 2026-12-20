import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG } from '../data/formaData';
import {
  createSavedPreset,
  deleteSavedPreset,
  exportConfigJson,
  parseImportedConfigJson,
  renameSavedPreset,
  sanitizeConfig,
} from './storage';

test('sanitizeConfig clamps out-of-range numbers and rejects unknown IDs', () => {
  const sanitized = sanitizeConfig({
    formation: 'nonexistent',
    palette: 'invalid',
    environment: 'mars',
    particleCount: 999999,
    particleSize: -5,
    particleSpeed: 42,
    rotationSpeed: -1,
    glowIntensity: 99,
    waveIntensity: -2,
    shapeScale: 10,
  });

  assert.equal(sanitized.formation, DEFAULT_CONFIG.formation);
  assert.equal(sanitized.palette, DEFAULT_CONFIG.palette);
  assert.equal(sanitized.environment, DEFAULT_CONFIG.environment);
  assert.equal(sanitized.particleCount, 24000);
  assert.equal(sanitized.particleSize, 0.4);
  assert.equal(sanitized.particleSpeed, 2.5);
  assert.equal(sanitized.rotationSpeed, 0);
  assert.equal(sanitized.glowIntensity, 2);
  assert.equal(sanitized.waveIntensity, 0);
  assert.equal(sanitized.shapeScale, 1.6);
});

test('export and import JSON round-trip preserves valid configuration', () => {
  const custom = {
    ...DEFAULT_CONFIG,
    formation: 'crystal' as const,
    palette: 'aurora' as const,
    environment: 'arctic' as const,
    particleCount: 18000,
    shapeScale: 1.24,
  };
  const json = exportConfigJson('Arctic Quartz', custom);
  const parsed = parseImportedConfigJson(json);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.name, 'Arctic Quartz');
    assert.deepEqual(parsed.config, custom);
  }
});

test('parseImportedConfigJson rejects empty, malformed, or unrelated JSON', () => {
  assert.equal(parseImportedConfigJson('').ok, false);
  assert.equal(parseImportedConfigJson('{bad json').ok, false);
  assert.equal(parseImportedConfigJson('{"foo":"bar"}').ok, false);
  assert.equal(parseImportedConfigJson('[1,2,3]').ok, false);
});

test('preset CRUD helpers save, rename, and delete cleanly', () => {
  const p1 = createSavedPreset('Study One', DEFAULT_CONFIG, '2026-12-20T00:00:00.000Z');
  const p2 = createSavedPreset('Study Two', { ...DEFAULT_CONFIG, formation: 'vortex' }, '2026-12-20T00:00:01.000Z');
  const renamed = renameSavedPreset([p1, p2], p1.id, 'Celestial Study', '2026-12-20T00:01:00.000Z');
  assert.equal(renamed[0].name, 'Celestial Study');
  assert.equal(renamed[1].name, 'Study Two');

  const afterDelete = deleteSavedPreset(renamed, p1.id);
  assert.equal(afterDelete.length, 1);
  assert.equal(afterDelete[0].id, p2.id);
});
