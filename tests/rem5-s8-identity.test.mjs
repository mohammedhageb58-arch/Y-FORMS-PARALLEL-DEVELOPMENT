import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

function loadEngine(sourceOverride) {
  const mockDocument = {
    documentElement: { dir: 'ltr' },
    addEventListener() {},
  };
  const context = {
    window: { YS8: undefined },
    document: mockDocument,
    localStorage: { getItem: () => null },
    console,
  };
  context.window.document = mockDocument;
  const source = sourceOverride ?? fs.readFileSync(
    new URL('../releases/wpc-rem4/source/src_v3/yf-s8.js', import.meta.url),
    'utf8',
  );
  vm.runInNewContext(source, context);
  return context.window.YS8;
}

function snapshot(overrides = {}) {
  return {
    crew: [],
    sessions: [],
    courses: [],
    rooms: [],
    tasks: [],
    departments: [],
    tests: [],
    testResults: [],
    fssReqs: [],
    fss: [],
    contacts: [],
    rules: [],
    programmes: [],
    evidence: [],
    trainingRecords: [],
    statusOf: () => 'RECORDED',
    ...overrides,
  };
}

function assertFssCrewAttribution(ys8) {
  const result = ys8.compute(snapshot({
    crew: [
      { id: 'C1', name: 'Valid Crew', staffId: 'S1', status: 'active' },
      { id: '', name: 'Empty ID Crew', staffId: 'S2', status: 'active' },
      { id: '   ', name: 'Whitespace ID Crew', staffId: 'S3', status: 'active' },
      { id: null, name: 'Null ID Crew', staffId: 'S4', status: 'active' },
      { id: undefined, name: 'Undefined ID Crew', staffId: 'S5', status: 'active' },
    ],
    fss: [{ id: 'P1', name: 'Provider A' }],
    fssReqs: [
      { providerId: 'P1', desc: 'Empty', crewId: '' },
      { providerId: 'P1', desc: 'Whitespace', crewId: '   ' },
      { providerId: 'P1', desc: 'Null', crewId: null },
      { providerId: 'P1', desc: 'Missing' },
      { providerId: 'P1', desc: 'Literal undefined', crewId: 'undefined' },
      { providerId: 'P1', desc: 'Valid', crewId: 'C1' },
    ],
  }), {});

  const fss = result.domains.resources.tables.find(table => table.id === 'fss');
  const crews = fss.rows.map(row => row.c_crew);
  assert.deepEqual(crews.slice(0, 5), ['', '', '', '', '']);
  assert.equal(crews[5], 'Valid Crew');
}

test('T16 invalid FSS crew references remain unattributed while valid IDs resolve', () => {
  assertFssCrewAttribution(loadEngine());
});

test('T17 missing and undefined crew IDs do not create credential or course legacy evidence', () => {
  const ys8 = loadEngine();
  const result = ys8.compute(snapshot({
    crew: [
      {
        name: 'Missing ID Crew',
        staffId: 'S10',
        status: 'active',
        creds: [{ name: 'Crew credential', expiry: '2030-01-01' }],
        courseRecs: [{ courseId: 'K1', expiry: '2030-02-01' }],
      },
      {
        id: undefined,
        name: 'Undefined ID Crew',
        staffId: 'S11',
        status: 'active',
        creds: [{ name: 'Undefined credential', expiry: '2030-01-01' }],
        courseRecs: [{ courseId: 'K1', expiry: '2030-02-01' }],
      },
      {
        id: 'undefined',
        name: 'Literal Undefined ID Crew',
        staffId: 'S12',
        status: 'active',
        creds: [{ name: 'Literal undefined credential', expiry: '2030-01-01' }],
        courseRecs: [{ courseId: 'K1', expiry: '2030-02-01' }],
      },
      {
        id: 'C10',
        name: 'Valid ID Crew',
        staffId: 'S13',
        status: 'active',
        creds: [{ name: 'Valid credential', expiry: '2030-01-01' }],
        courseRecs: [{ courseId: 'K1', expiry: '2030-02-01' }],
      },
    ],
    courses: [{ id: 'K1', name: 'Course K1' }],
  }), {});

  const legacyTable = result.domains.evidence_gaps.tables.find(table => table.id === 'legacy');
  assert.equal(legacyTable.rows.length, 2);
  const legacySources = Array.from(legacyTable.rows, row => row.c_source).sort();
  assert.deepEqual(legacySources, ['crew.courseRecs', 'crew.creds']);
  const legacyKpi = result.domains.evidence_gaps.kpis.find(kpi => kpi.k === 'k_legacy');
  assert.equal(legacyKpi.v, 2);
});

test('R4-08 removing the blank-ID crew guard is killed by the FSS attribution assertion', () => {
  const source = fs.readFileSync(
    new URL('../releases/wpc-rem4/source/src_v3/yf-s8.js', import.meta.url),
    'utf8',
  );
  const mutant = source
    .replace(
      'new Map(crewAll.filter(c=>okId(c.id)).map(c=>[String(c.id),c]))',
      'new Map(crewAll.map(c=>[String(c.id),c]))',
    )
    .replace(
      "c_crew:okId(r.crewId)?nz((crewById.get(String(r.crewId))||{}).name):''",
      "c_crew:nz((crewById.get(String(r.crewId))||{}).name)",
    );
  assert.notEqual(mutant, source);

  const ys8 = loadEngine(mutant);
  assert.throws(() => assertFssCrewAttribution(ys8), { name: 'AssertionError' });
});
