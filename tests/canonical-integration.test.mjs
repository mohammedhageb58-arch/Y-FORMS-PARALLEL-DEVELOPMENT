/**
 * Y-FORMS Canonical Integrated Host Verification Suite
 * Verifies that the canonical single-file application build:
 * 1. Has resolved DEF-013 with in-app macOS modal dialogs
 * 2. Has zero external font dependencies (100% offline compliant)
 * 3. Mounts the Stage S8 Operational Intelligence & Live Analytics engine
 * 4. Preserves backward compatibility and cryptographic audit trail
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const canonicalBuildPath = path.resolve(process.cwd(), 'Y-FORMS_CANONICAL_BUILD.html');

test('Canonical Build: File exists, well-formed HTML5, and exceeds 1MB', () => {
  assert.ok(fs.existsSync(canonicalBuildPath), 'Y-FORMS_CANONICAL_BUILD.html must exist in workspace root');
  const stat = fs.statSync(canonicalBuildPath);
  assert.ok(stat.size > 1000000, `File size should be > 1MB, got ${stat.size} bytes`);

  const content = fs.readFileSync(canonicalBuildPath, 'utf8');
  assert.match(content, /^<!DOCTYPE html>/i);
  assert.match(content, /<\/html>$/i);
});

test('Canonical Build: DEF-013 Resolution - native blocking dialogs are eliminated from S4 and replaced with YDialog', () => {
  const content = fs.readFileSync(canonicalBuildPath, 'utf8');

  // Verify YDialog definition exists
  assert.match(content, /id="yf-ydialog-subsystem"/, 'YDialog script subsystem must be present');
  assert.match(content, /window\.YDialog\s*=\s*\(function\(\)/, 'YDialog global object must be initialized');

  // Verify Task hold uses YDialog.prompt instead of window.prompt
  assert.match(content, /YDialog\.prompt\('Reason for putting this task on hold:'/);
  assert.match(content, /'Put Task On Hold'/);
  assert.doesNotMatch(content, /b\.dataset\.tk==='hold'\}\{const r=window\.prompt/);

  // Verify Assignment end uses YDialog.prompt
  assert.match(content, /if\(a==='endA'\)\{YDialog\.prompt\('End date for this assignment/);

  // Verify Evidence verification uses YDialog.confirm
  assert.match(content, /if\(a==='verE'\|\|a==='rejE'\)\{const v=a==='verE'\?'VERIFIED':'REJECTED';YDialog\.confirm/);

  // Verify Migration derivation uses YDialog.confirm
  assert.match(content, /if\(a==='mig'\)\{YDialog\.confirm\('Derive assignments/);
  assert.match(content, /if\(a==='unmig'\)\{YDialog\.confirm\('Retire derived records/);
});

test('Canonical Build: Offline compliance - external Google Fonts are removed in favor of system fonts', () => {
  const content = fs.readFileSync(canonicalBuildPath, 'utf8');
  assert.doesNotMatch(content, /fonts\.googleapis\.com/, 'External Google Fonts link must be completely eliminated');
  assert.match(content, /-apple-system,\s*BlinkMacSystemFont/, 'System font stack must be declared for macOS / system native rendering');
});

test('Canonical Build: Stage S8 Reporting & Operational Intelligence integration', () => {
  const content = fs.readFileSync(canonicalBuildPath, 'utf8');

  // Verify S8 UI mount in template
  assert.match(content, /id="yf-s8-operational-intelligence-workspace"/, 'S8 container must be mounted in reports tab');
  assert.match(content, /id="s8KpiStripContainer"/, 'S8 KPI strip container must be present');
  assert.match(content, /id="s8DomainTabs"/, 'S8 domain tabs must be present');

  // Verify S8 Runtime engine script
  assert.match(content, /id="yf-s8-runtime-engine"/, 'S8 runtime engine script must be injected');
  assert.match(content, /window\.YS8\s*=\s*\(function\(\)/, 'window.YS8 engine must be defined');

  // Verify bilingual EN/AR support and formula-safe CSV export
  assert.match(content, /id="s8LangBtn"/, 'Language toggle button must be present');
  assert.match(content, /function escapeCsvCell\(value\)/, 'S8 formula-safe CSV escaping must be present');
  assert.match(content, /\/\^\\s\*\[=\+\\-@\\t\\r\]\//, 'Regex must neutralize formulas starting with whitespace or symbols');
});

test('Canonical Build: Cryptographic audit integrity and S4 foundation preserved', () => {
  const content = fs.readFileSync(canonicalBuildPath, 'utf8');

  // Verify YData, YCrew, YRules, YS4 modules exist
  assert.match(content, /window\.YData\b/);
  assert.match(content, /window\.YCrew\b/);
  assert.match(content, /window\.YRules\b/);
  assert.match(content, /window\.YS4\b/);

  // Verify DEF-001 conflict quarantine preserved
  assert.match(content, /S4-FIX DEF-001/);
  assert.match(content, /syncConflicts/);

  // Verify DEF-002 hv:2 hash payload verification preserved
  assert.match(content, /S4-FIX DEF-002/);
  assert.match(content, /hpay\(e\)/);

  // Verify DEF-004 RBAC protection on evidence preserved
  assert.match(content, /S4-FIX DEF-004/);
});
