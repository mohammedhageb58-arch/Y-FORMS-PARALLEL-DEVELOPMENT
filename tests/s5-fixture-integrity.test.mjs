import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();
const planPath = path.join(root, 'docs/S5_QA_TEST_PLAN.md');
const fixturePath = path.join(
  root,
  'src/fixtures/s5.task-generator.synthetic.json',
);

test('S5 QA test plan exists and covers all 10 required areas without claiming execution', () => {
  assert.equal(fs.existsSync(planPath), true, 'Missing docs/S5_QA_TEST_PLAN.md');
  const plan = fs.readFileSync(planPath, 'utf8');

  for (let i = 1; i <= 10; i++) {
    const reqId = `REQ-${String(i).padStart(2, '0')}`;
    assert.match(plan, new RegExp(reqId), `Missing requirement area ${reqId}`);
  }

  assert.match(plan, /formatTaskTitle\(\)/);
  assert.match(plan, /0 of 42 functional S5 test cases executed/);
  assert.match(plan, /NOT EXECUTED — BLOCKED/);
  assert.match(plan, /MISSING-01/);
  assert.match(plan, /MISSING-20/);
});

test('every S5 test case ID (S5-TC-001..S5-TC-042) maps to a synthetic fixture scenario', () => {
  const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
  const plan = fs.readFileSync(planPath, 'utf8');

  assert.equal(fixture._synthetic, true);
  assert.equal(fixture._compatibility, 'unverified-placeholder');
  assert.ok(Array.isArray(fixture.scenarios) && fixture.scenarios.length > 0);

  const coveredTests = new Set();
  const fixtureIds = new Set();

  for (const scenario of fixture.scenarios) {
    assert.ok(scenario.fixtureId, 'Scenario missing fixtureId');
    assert.equal(
      fixtureIds.has(scenario.fixtureId),
      false,
      `Duplicate fixtureId: ${scenario.fixtureId}`,
    );
    fixtureIds.add(scenario.fixtureId);

    for (const tc of scenario.linkedTests) {
      coveredTests.add(tc);
    }
  }

  for (let i = 1; i <= 42; i++) {
    const tcId = `S5-TC-${String(i).padStart(3, '0')}`;
    assert.match(plan, new RegExp(tcId), `Test plan missing ${tcId}`);
    assert.equal(
      coveredTests.has(tcId),
      true,
      `Synthetic fixture missing link for ${tcId}`,
    );
  }
});

test('S5 synthetic fixtures contain only reserved email domains', () => {
  const raw = fs.readFileSync(fixturePath, 'utf8');
  const emails =
    raw.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? [];

  assert.ok(emails.length >= 1, 'Expected placeholder email values to validate');
  for (const email of emails) {
    assert.ok(
      email.endsWith('.invalid') || email.endsWith('.example'),
      `Non-reserved email domain detected: ${email}`,
    );
  }
});
