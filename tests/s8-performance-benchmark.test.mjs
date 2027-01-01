import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('T12 synthetic 1,200-crew S8 benchmark completes and verifies print CSS', () => {
  const run = spawnSync(process.execPath, ['scripts/s8-performance-benchmark.mjs'], {
    cwd: process.cwd(),
    encoding: 'utf8',
  });
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  const result = JSON.parse(run.stdout.slice(run.stdout.indexOf('{')));
  assert.equal(result.syntheticCrew, 1200);
  assert.ok(result.crewRows >= 1200);
  assert.ok(result.elapsedMs < 10000);
  assert.equal(result.printCssPresent, true);
});
