import test from 'node:test';
import assert from 'node:assert/strict';
import { FORMA_SCULPTURES } from '../data/formaData';
import { generateFormation } from './formations';

function bounds(arr: Float32Array) {
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < arr.length; i += 3) {
    const x = arr[i], y = arr[i + 1], z = arr[i + 2];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return {
    spanX: maxX - minX,
    spanY: maxY - minY,
    spanZ: maxZ - minZ,
  };
}

test('all 8 formations generate finite, bounded particle clouds', () => {
  assert.equal(FORMA_SCULPTURES.length, 8);
  for (const s of FORMA_SCULPTURES) {
    const data = generateFormation(s.id, 1800);
    assert.equal(data.positions.length, 1800 * 3);
    assert.equal(data.phases.length, 1800);
    assert.equal(data.seeds.length, 1800);
    for (let i = 0; i < data.positions.length; i++) {
      assert.ok(Number.isFinite(data.positions[i]), `${s.id} has non-finite coordinate`);
    }
    const b = bounds(data.positions);
    assert.ok(b.spanX > 0.8 && b.spanX < 6, `${s.id} spanX out of range: ${b.spanX}`);
    assert.ok(b.spanY > 0.6 && b.spanY < 6, `${s.id} spanY out of range: ${b.spanY}`);
    assert.ok(b.spanZ > 0.8 && b.spanZ < 6, `${s.id} spanZ out of range: ${b.spanZ}`);
  }
});

test('all 8 formations have distinct geometric signatures', () => {
  const signatures = new Set<string>();
  for (const s of FORMA_SCULPTURES) {
    const d = generateFormation(s.id, 1200);
    const sample = [
      d.positions[150].toFixed(3),
      d.positions[601].toFixed(3),
      d.positions[1202].toFixed(3),
    ].join('|');
    assert.ok(!signatures.has(sample), `Duplicate geometry signature for ${s.id}`);
    signatures.add(sample);
  }
  assert.equal(signatures.size, 8);
});

test('formation generation is deterministic for identical inputs', () => {
  const a = generateFormation('crystal', 900);
  const b = generateFormation('crystal', 900);
  assert.deepEqual(a.positions, b.positions);
  assert.deepEqual(a.phases, b.phases);
});
