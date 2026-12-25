import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

test('workspace directories exist', () => {
  const requiredDirs = [
    'docs',
    'src/contracts',
    'src/fixtures',
    'src/modules',
    'src/modules/_template',
    'tests',
  ];

  for (const dir of requiredDirs) {
    const fullPath = path.join(root, dir);
    assert.equal(fs.existsSync(fullPath), true, `Missing directory: ${dir}`);
    assert.equal(
      fs.statSync(fullPath).isDirectory(),
      true,
      `Expected directory: ${dir}`,
    );
  }
});

test('README preserves original header and documents workspace boundaries', () => {
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  assert.match(readme, /^# Y-FORMS-PARALLEL-DEVELOPMENT/m);
  assert.match(
    readme,
    /Parallel AI development workspace for Y-FORMS\. Google AI Studio component development, independent testing, and controlled integration with Claude\./,
  );
  assert.match(readme, /not\*\* the production Y-FORMS application repository/i);
  assert.match(readme, /Unverified compatibility/i);
});

test('synthetic JSON fixtures are explicitly marked synthetic and use reserved email domains', () => {
  const fixturesDir = path.join(root, 'src/fixtures');
  const jsonFiles = fs
    .readdirSync(fixturesDir)
    .filter((file) => file.endsWith('.json'));

  assert.ok(jsonFiles.length >= 1, 'Expected at least one synthetic fixture');

  for (const file of jsonFiles) {
    const raw = fs.readFileSync(path.join(fixturesDir, file), 'utf8');
    const data = JSON.parse(raw);

    assert.equal(
      data._synthetic,
      true,
      `${file} must include "_synthetic": true`,
    );
    assert.equal(
      data._compatibility,
      'unverified-placeholder',
      `${file} must declare "_compatibility": "unverified-placeholder"`,
    );

    const emails = raw.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? [];
    for (const email of emails) {
      assert.ok(
        email.endsWith('.invalid') || email.endsWith('.example'),
        `${file} contains non-reserved email domain: ${email}`,
      );
    }
  }
});

test('contract and template module files declare draft-unverified status', () => {
  const contract = fs.readFileSync(
    path.join(root, 'src/contracts/module.contract.ts'),
    'utf8',
  );
  const template = fs.readFileSync(
    path.join(root, 'src/modules/_template/index.ts'),
    'utf8',
  );

  assert.match(contract, /draft-unverified/);
  assert.match(template, /status:\s*'draft-unverified'/);
});
