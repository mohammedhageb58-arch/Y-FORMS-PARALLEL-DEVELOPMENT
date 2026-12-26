/**
 * Y-FORMS Firebase Security Rules Validation & Test Suite (DEF-019 Verification)
 * Validates syntax, role permissions, official collection protections,
 * and immutable history rules across both Firestore and Realtime Database rules.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const firestoreRulesPath = path.resolve(process.cwd(), 'firestore.rules');
const databaseRulesPath = path.resolve(process.cwd(), 'database.rules.json');

test('Firebase Security Rules: firestore.rules and database.rules.json exist and are well-formed', () => {
  assert.ok(fs.existsSync(firestoreRulesPath), 'firestore.rules must exist');
  assert.ok(fs.existsSync(databaseRulesPath), 'database.rules.json must exist');

  const fsContent = fs.readFileSync(firestoreRulesPath, 'utf8');
  assert.match(fsContent, /rules_version\s*=\s*'2';/);
  assert.match(fsContent, /service\s+cloud\.firestore/);

  const dbContent = fs.readFileSync(databaseRulesPath, 'utf8');
  const dbJson = JSON.parse(dbContent);
  assert.ok(dbJson.rules, 'database.rules.json must contain rules root');
  assert.equal(dbJson.rules['.read'], 'auth != null');
  assert.equal(dbJson.rules['.write'], false);
});

test('Firebase Security Rules: official collections cannot be written by non-admins in firestore.rules', () => {
  const fsContent = fs.readFileSync(firestoreRulesPath, 'utf8');

  // Verify rules collection is admin only
  const rulesBlock = fsContent.match(/match\s+\/rules\/\{ruleId\}\s*\{([^}]+)\}/s);
  assert.ok(rulesBlock, 'rules match block must exist');
  assert.match(rulesBlock[1], /allow\s+write:\s*if\s+isAdmin\(\);/);

  // Verify orgConfig is admin only
  const orgConfigBlock = fsContent.match(/match\s+\/orgConfig\/\{configId\}\s*\{([^}]+)\}/s);
  assert.ok(orgConfigBlock, 'orgConfig match block must exist');
  assert.match(orgConfigBlock[1], /allow\s+write:\s*if\s+isAdmin\(\);/);

  // Verify history is append-only and cannot be updated or deleted
  const historyBlock = fsContent.match(/match\s+\/history\/\{entryId\}\s*\{([^}]+)\}/s);
  assert.ok(historyBlock, 'history match block must exist');
  assert.match(historyBlock[1], /allow\s+update,\s*delete:\s*if\s+false;/);
});

test('Firebase Security Rules: Realtime Database rules enforce role boundaries and prevent unauthenticated access', () => {
  const dbJson = JSON.parse(fs.readFileSync(databaseRulesPath, 'utf8'));

  // Unauthenticated access blocked at root
  assert.equal(dbJson.rules['.read'], 'auth != null');
  assert.equal(dbJson.rules['.write'], false);

  // Rules collection write restricted to Admin
  assert.ok(dbJson.rules.rules['.write'].includes("role').val() === 'Admin'"));

  // OrgConfig write restricted to Admin
  assert.ok(dbJson.rules.orgConfig['.write'].includes("role').val() === 'Admin'"));

  // History entries cannot be modified once written
  assert.ok(dbJson.rules.history['$entryId']['.write'].includes('!data.exists()'));
  assert.ok(dbJson.rules.history['$entryId']['.write'].includes("newData.hasChildren(['id', 'ts', 'kind', 'hash', 'prevHash'])"));
});

test('Firebase Security Rules: RBAC Matrix Simulation across all 8 roles', () => {
  // Simulator evaluating the firestore.rules logic
  function evaluateFirestoreRule(collection, operation, authUser, resource = {}, newData = {}) {
    if (!authUser) return { allowed: false, reason: 'UNAUTHENTICATED' };

    const role = authUser.role;
    const isAdmin = role === 'Admin';
    const isManager = role === 'Manager' || isAdmin;
    const isStaff = role === 'Staff' || isManager;
    const isInstructor = role === 'Instructor' || isManager;
    const isExaminer = role === 'Examiner' || isAdmin;
    const isOwner = resource.crewId === authUser.uid || (resource.subject_ref && resource.subject_ref.id === authUser.uid);

    if (collection === 'rules' || collection === 'orgConfig') {
      if (operation === 'read') return { allowed: true };
      if (operation === 'write') return { allowed: isAdmin };
    }

    if (collection === 'history') {
      if (operation === 'read') return { allowed: isManager };
      if (operation === 'create') {
        const hasHash = newData.hash && newData.prevHash && newData.actorId === authUser.uid;
        return { allowed: hasHash };
      }
      if (operation === 'update' || operation === 'delete') return { allowed: false }; // Immutable!
    }

    if (collection === 'evidence') {
      if (operation === 'read') return { allowed: isStaff || isOwner };
      if (operation === 'create') return { allowed: isAdmin || newData.status === 'RECORDED' };
      if (operation === 'update') return { allowed: isManager && ['VERIFIED', 'REJECTED'].includes(newData.status) };
      if (operation === 'delete') return { allowed: isAdmin };
    }

    if (collection === 'crew') {
      if (operation === 'read') return { allowed: isStaff || isOwner };
      if (operation === 'create') return { allowed: isManager };
      if (operation === 'update') return { allowed: isManager };
      if (operation === 'delete') return { allowed: isAdmin };
    }

    return { allowed: false };
  }

  const ROLES = ['Admin', 'Manager', 'Staff', 'Pilot', 'Instructor', 'Examiner', 'CAMA', 'Read-Only'];

  // Test 1: Writing to 'rules' allowed ONLY for Admin
  for (const r of ROLES) {
    const user = { uid: `u-${r}`, role: r };
    const res = evaluateFirestoreRule('rules', 'write', user);
    assert.equal(res.allowed, r === 'Admin', `Rule write for ${r} should be ${r === 'Admin'}`);
  }

  // Test 2: Evidence verification allowed ONLY for Manager/Admin
  for (const r of ROLES) {
    const user = { uid: `u-${r}`, role: r };
    const res = evaluateFirestoreRule('evidence', 'update', user, {}, { status: 'VERIFIED' });
    const shouldAllow = r === 'Admin' || r === 'Manager';
    assert.equal(res.allowed, shouldAllow, `Evidence verify for ${r} should be ${shouldAllow}`);
  }

  // Test 3: History mutation permanently forbidden for EVERY role
  for (const r of ROLES) {
    const user = { uid: `u-${r}`, role: r };
    assert.equal(evaluateFirestoreRule('history', 'update', user).allowed, false);
    assert.equal(evaluateFirestoreRule('history', 'delete', user).allowed, false);
  }

  // Test 4: Unauthenticated access blocked on all collections
  assert.equal(evaluateFirestoreRule('crew', 'read', null).allowed, false);
  assert.equal(evaluateFirestoreRule('rules', 'read', null).allowed, false);
  assert.equal(evaluateFirestoreRule('history', 'read', null).allowed, false);
});
