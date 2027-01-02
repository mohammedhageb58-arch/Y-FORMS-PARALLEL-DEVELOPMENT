import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  overlaps, findConflicts, remainingCapacity, validateSession, filterSessions, emptyFilters,
  weekStart, weekDays, addDays, unscheduledRequests, sessionsWithoutTrainees,
  sanitizeStoredSessions, nextSessionId, sortSessions,
} from '../src/modules/crew-planning/engine.ts';

const data = JSON.parse(fs.readFileSync('src/fixtures/s5.training-planner.synthetic.json', 'utf8'));
const base = { id: 'a', courseId: 'crm', className: 'X', date: '2027-01-04', start: '09:00', end: '12:00', status: 'Planned', instructorId: 'i-01', resourceId: 'room-01', traineeIds: ['c-001'], capacity: 4 };
const S = (o) => ({ ...base, ...o });

// ---- fixture integrity ----
test('fixture is synthetic, and every reference resolves to the roster', () => {
  assert.equal(data._synthetic, true);
  const has = (list, id) => list.some((x) => x.id === id);
  for (const s of data.sessions) {
    assert.ok(has(data.courses, s.courseId) && has(data.instructors, s.instructorId) && has(data.resources, s.resourceId), s.id);
    for (const t of s.traineeIds) assert.ok(has(data.trainees, t), `${s.id}:${t}`);
    assert.equal(validateSession(s, data, data.sessions.filter((x) => x.id !== s.id)).ok, true, `${s.id} valid`);
  }
  for (const r of data.requests) assert.ok(has(data.courses, r.courseId) && has(data.trainees, r.traineeId), r.id);
  const ids = data.trainees.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
  // two different people deliberately share a display name (identity must come from ID)
  assert.equal(data.trainees.filter((t) => t.name === 'Omar A.').length, 2);
});

// ---- overlaps / conflicts ----
test('overlap: intersecting yes, adjacent no, other date no, same id no', () => {
  assert.equal(overlaps(base, S({ id: 'b', start: '11:00', end: '13:00' })), true);
  assert.equal(overlaps(base, S({ id: 'c', start: '12:00', end: '13:00' })), false);
  assert.equal(overlaps(base, S({ id: 'd', date: '2027-01-05' })), false);
  assert.equal(overlaps(base, { ...base }), false);
});
test('instructor, resource and trainee double-booking are each detected with entity IDs', () => {
  const c = findConflicts(S({ id: 'n', start: '10:00', end: '11:00' }), [S({ id: 'o' })]);
  assert.deepEqual(c.map((x) => x.type).sort(), ['instructor', 'resource', 'trainee']);
  assert.deepEqual(c.map((x) => x.entityId).sort(), ['c-001', 'i-01', 'room-01']);
});
test('each conflict type is isolated: only the shared entity is reported', () => {
  const o = S({ id: 'o' });
  assert.deepEqual(findConflicts(S({ id: 'n', resourceId: 'room-02', traineeIds: ['c-002'] }), [o]).map((x) => x.type), ['instructor']);
  assert.deepEqual(findConflicts(S({ id: 'n', instructorId: 'i-02', traineeIds: ['c-002'] }), [o]).map((x) => x.type), ['resource']);
  assert.deepEqual(findConflicts(S({ id: 'n', instructorId: 'i-02', resourceId: 'room-02' }), [o]).map((x) => x.type), ['trainee']);
  assert.equal(findConflicts(S({ id: 'n', instructorId: 'i-02', resourceId: 'room-02', traineeIds: ['c-002'] }), [o]).length, 0);
});
test('D2 regression: same display name but different ID is NOT a conflict; same ID is', () => {
  const omarA = S({ id: 'o', traineeIds: ['c-001'] });
  const omarB = S({ id: 'n', instructorId: 'i-02', resourceId: 'room-02', traineeIds: ['c-006'] });
  assert.equal(findConflicts(omarB, [omarA]).length, 0);
  assert.equal(findConflicts(S({ id: 'n', instructorId: 'i-02', resourceId: 'room-02', traineeIds: ['c-001'] }), [omarA]).length, 1);
});
test('D6: cancelled never blocks; Completed blocks by default and is configurable', () => {
  assert.equal(findConflicts(S({ id: 'n' }), [S({ id: 'o', status: 'Cancelled' })]).length, 0);
  assert.equal(findConflicts(S({ id: 'n', status: 'Cancelled' }), [S({ id: 'o' })]).length, 0);
  assert.equal(findConflicts(S({ id: 'n' }), [S({ id: 'o', status: 'Completed' })]).length, 3);
  assert.equal(findConflicts(S({ id: 'n' }), [S({ id: 'o', status: 'Completed' })], ['Cancelled', 'Completed']).length, 0);
});
test('editing an existing session does not conflict with itself; reactivating a cancelled one re-checks', () => {
  const all = [S({ id: 'a' }), S({ id: 'b', status: 'Cancelled' })];
  assert.equal(findConflicts(S({ id: 'a', end: '11:00' }), all).length, 0);
  assert.equal(findConflicts(S({ id: 'b', status: 'Planned' }), all).length, 3);
});

// ---- capacity ----
test('remainingCapacity never negative and ignores duplicate IDs', () => {
  assert.equal(remainingCapacity(base), 3);
  assert.equal(remainingCapacity(S({ traineeIds: ['a', 'b', 'c', 'd', 'e'] })), 0);
  assert.equal(remainingCapacity(S({ traineeIds: ['c-001', 'c-001'] })), 3);
});

// ---- validation (save gate / live display) ----
test('validateSession: valid session passes; each data error is reported', () => {
  assert.equal(validateSession(S({ id: 'n', date: '2027-02-01' }), data, data.sessions).ok, true);
  const bad = (o, re) => assert.ok(validateSession(S({ id: 'n', date: '2027-02-01', ...o }), data, data.sessions).errors.some((e) => re.test(e)), JSON.stringify(o));
  bad({ end: '08:00' }, /End time/);
  bad({ start: '09:00', end: '09:00' }, /End time/); // zero-length
  bad({ start: '' }, /times are required/);
  bad({ date: '2027-13-45' }, /valid date/);
  bad({ date: '2027-02-29' }, /valid date/);
  assert.equal(validateSession(S({ id: 'n', date: '2028-02-29' }), data, data.sessions).ok, true);
  bad({ date: 'x' }, /valid date/);
  bad({ className: '  ' }, /name is required/);
  bad({ courseId: 'zzz' }, /course/i);
  bad({ instructorId: 'zzz' }, /instructor/i);
  bad({ resourceId: 'zzz' }, /room/i);
  bad({ capacity: 0 }, /Capacity/);
  bad({ capacity: -2 }, /Capacity/);
  bad({ capacity: NaN }, /Capacity/);
  bad({ capacity: 1.5 }, /Capacity/);
  bad({ status: 'Bogus' }, /status/i);
  bad({ traineeIds: ['c-001', 'c-001'] }, /more than once/);
  bad({ traineeIds: ['nope'] }, /Unknown trainee/);
  bad({ capacity: 1, traineeIds: ['c-001', 'c-002'] }, /exceed capacity/);
});
test('validateSession reports live conflicts against seeded data (seeded trainee c-001 on 2027-01-04 09:00)', () => {
  const r = validateSession(S({ id: 'n', date: '2027-01-04', start: '10:00', end: '11:00', instructorId: 'i-03', resourceId: 'sim-01', traineeIds: ['c-001'] }), data, data.sessions);
  assert.equal(r.ok, false);
  assert.deepEqual(r.conflicts.map((c) => [c.type, c.entityId, c.sessionId]), [['trainee', 'c-001', 's-101']]);
});
test('create / edit / cancel flow on a session list', () => {
  let list = data.sessions;
  const created = S({ id: nextSessionId(list), date: '2027-02-02', className: 'New' });
  assert.equal(validateSession(created, data, list).ok, true);
  list = [...list, created]; assert.equal(list.length, data.sessions.length + 1);
  const edited = { ...created, end: '13:00' };
  assert.equal(validateSession(edited, data, list).ok, true);
  list = list.map((s) => (s.id === edited.id ? edited : s)); assert.equal(list.at(-1).end, '13:00');
  list = list.map((s) => (s.id === edited.id ? { ...s, status: 'Cancelled' } : s));
  assert.equal(findConflicts(S({ id: 'x', date: '2027-02-02' }), list).length, 0, 'cancelled releases resources');
  assert.equal(nextSessionId(list) !== created.id, true);
});

// ---- filters ----
test('filters: date range, course, instructor, status, combined, none', () => {
  const L = data.sessions;
  const f = (o) => filterSessions(L, { ...emptyFilters(), ...o }).map((s) => s.id);
  assert.deepEqual(f({}), ['s-101', 's-102', 's-103', 's-104']);
  assert.deepEqual(f({ dateFrom: '2027-01-05' }), ['s-103', 's-104']);
  assert.deepEqual(f({ dateTo: '2027-01-04' }), ['s-101', 's-102']);
  assert.deepEqual(f({ dateFrom: '2027-01-05', dateTo: '2027-01-05' }), ['s-103']);
  assert.deepEqual(f({ courseId: 'crm' }), ['s-102']);
  assert.deepEqual(f({ instructorId: 'i-01' }), ['s-101', 's-103']);
  assert.deepEqual(f({ status: 'Confirmed' }), ['s-101']);
  assert.deepEqual(f({ instructorId: 'i-01', status: 'Planned' }), ['s-103']);
  assert.deepEqual(f({ courseId: 'crm', status: 'Confirmed' }), []);
});
test('sortSessions orders by date then start', () => {
  assert.deepEqual(sortSessions([S({ id: 'z', start: '13:00', end: '14:00' }), S({ id: 'y', date: '2027-01-03' }), S({ id: 'x' })]).map((s) => s.id), ['y', 'x', 'z']);
});

// ---- week view ----
test('week helpers: Monday start, month/year boundaries, Sunday maps to prior Monday', () => {
  assert.equal(weekStart('2027-01-04'), '2027-01-04'); // Monday
  assert.equal(weekStart('2027-01-10'), '2027-01-04'); // Sunday
  assert.equal(weekStart('2027-01-01'), '2026-12-28'); // Friday, year boundary
  assert.deepEqual(weekDays('2027-01-04'), ['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09', '2027-01-10']);
  assert.equal(addDays('2027-02-28', 1), '2027-03-01');
  assert.equal(addDays('2027-01-04', -7), '2026-12-28');
});

// ---- unscheduled / unassigned ----
test('unscheduled requests: derived from sessions, shrink when planned, return when cancelled', () => {
  const u0 = unscheduledRequests(data, data.sessions).map((r) => r.id);
  assert.deepEqual(u0, ['r-04', 'r-07', 'r-08', 'r-09']);
  const plan = S({ id: 'p', courseId: 'a320-recurrent', traineeIds: ['c-007'] });
  assert.equal(unscheduledRequests(data, [...data.sessions, plan]).some((r) => r.id === 'r-04'), false);
  assert.equal(unscheduledRequests(data, [...data.sessions, { ...plan, status: 'Cancelled' }]).some((r) => r.id === 'r-04'), true);
  // wrong course does not satisfy the request
  assert.equal(unscheduledRequests(data, [...data.sessions, { ...plan, courseId: 'crm' }]).some((r) => r.id === 'r-04'), true);
});
test('sessions without trainees: detected, cancelled excluded', () => {
  assert.deepEqual(sessionsWithoutTrainees(data.sessions).map((s) => s.id), ['s-104']);
  assert.equal(sessionsWithoutTrainees([S({ traineeIds: [], status: 'Cancelled' })]).length, 0);
});

// ---- empty states ----
test('empty states: no sessions, no matches, no requests all handled', () => {
  assert.deepEqual(filterSessions([], emptyFilters()), []);
  assert.deepEqual(filterSessions(data.sessions, { ...emptyFilters(), courseId: 'aviation-security' }), []);
  assert.deepEqual(unscheduledRequests({ ...data, requests: [] }, []), []);
  assert.deepEqual(sessionsWithoutTrainees([]), []);
  assert.equal(nextSessionId([]), 's-101');
});

// ---- D9: stored-data validation ----
test('sanitizeStoredSessions accepts valid data (even overlapping ones) and rejects corrupt payloads', () => {
  assert.equal(sanitizeStoredSessions(data.sessions, data).length, 4);
  assert.equal(sanitizeStoredSessions([S({ id: 'p' }), S({ id: 'q' })], data).length, 2, 'stored overlaps are shown as warnings, not rejected');
  for (const bad of [null, 'x', {}, [null], [{}], [{ ...base, traineeIds: 'c-1' }], [{ ...base, status: 'Nope' }], [{ ...base, date: 'bad' }],
    [{ ...base, date: '2027-02-30' }],
    [{ ...base, capacity: '4' }], [base, base],
    [{ ...base, courseId: 'zzz' }], [{ ...base, instructorId: 'zzz' }], [{ ...base, resourceId: 'zzz' }], [{ ...base, traineeIds: ['ghost'] }],
    [{ ...base, traineeIds: ['c-001', 'c-001'] }], [{ ...base, capacity: 0 }], [{ ...base, capacity: -1 }], [{ ...base, capacity: 2.5 }], [{ ...base, capacity: NaN }],
    [{ ...base, start: '12:00', end: '09:00' }], [{ ...base, start: '09:00', end: '09:00' }], [{ ...base, className: '' }],
    [{ ...base, traineeIds: ['c-001', 'c-002'], capacity: 1 }]])
    assert.equal(sanitizeStoredSessions(bad, data), null, JSON.stringify(bad));
});

// ---- static wiring checks (source-level; NOT a browser test) ----
test('static: planner UI never derives IDs from typed names; engine is single-sourced; S8 stays mounted', () => {
  const ui = fs.readFileSync('src/modules/crew-planning/TrainingPlanner.tsx', 'utf8');
  assert.equal(/'demo-'|replaceAll\(' ', *'-'\)/.test(ui), false);
  assert.match(ui, /type="checkbox"/);
  assert.equal(fs.existsSync('src/modules/crew-planning/engine.js'), false);
  assert.equal(fs.existsSync('src/modules/crew-planning/engine.d.ts'), false);
  const app = fs.readFileSync('src/App.tsx', 'utf8');
  assert.match(app, /S8ReportingWorkspace/);
  assert.match(app, /TrainingPlanner/);
});
