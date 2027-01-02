import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const htmlPath = new URL('../releases/unified-rc4/yforms_unified_rc4.html', import.meta.url);
const html = fs.readFileSync(htmlPath, 'utf8');
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)].map(match => match[1]);
const s8Source = scripts.find(source => source.includes('const DOMAINS=') && source.includes('window.YS8={'));

function loadEngine(sourceOverride) {
  assert.ok(s8Source, 'Unified RC4 inline S8 engine not found');
  const mockDocument = {
    documentElement: { dir: 'ltr' },
    addEventListener() {},
    createElement() { return { innerHTML: '', appendChild() {}, remove() {}, classList: { add() {} } }; },
  };
  const context = {
    window: { YS8: undefined, Store: undefined, YData: undefined },
    document: mockDocument,
    localStorage: { getItem: () => null, setItem() {} },
    Blob,
    URL,
    console,
  };
  context.window.document = mockDocument;
  vm.runInNewContext(sourceOverride ?? s8Source, context);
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

test('T11 RC4 valid crew IDs resolve credentials, course records and FSS attribution', () => {
  const ys8 = loadEngine();
  const result = ys8.compute(snapshot({
    crew: [{
      id: 'C1',
      name: 'Valid Crew',
      staffId: 'S1',
      rank: 'CAPT',
      group: 'Flight',
      fleet: 'A320',
      status: 'Active',
      creds: [{ name: 'Medical', expiry: '2030-01-01' }],
      courseRecs: [{ courseId: 'K1', expiry: '2030-02-01' }],
    }],
    courses: [{ id: 'K1', name: 'Course K1' }],
    fss: [{ id: 'P1', name: 'Provider A' }],
    fssReqs: [{ providerId: 'P1', desc: 'Valid request', crewId: 'C1' }],
  }), {});

  const expRows = result.domains.expirations.tables.find(table => table.id === 'exp').rows;
  assert.ok(expRows.some(row => row.c_name === 'Valid Crew' && row.c_item === 'Medical'));
  assert.ok(expRows.some(row => row.c_name === 'Valid Crew' && row.c_item === 'Course K1'));
  const fssRows = result.domains.resources.tables.find(table => table.id === 'fss').rows;
  assert.equal(fssRows[0].c_crew, 'Valid Crew');
});

test('T11 RC4 missing and invalid crew IDs remain unattributed for FSS', () => {
  const ys8 = loadEngine();
  const result = ys8.compute(snapshot({
    crew: [
      { id: '', name: 'Empty ID Crew', staffId: 'S2', rank: 'FO', group: 'Flight', fleet: 'A320', status: 'Active' },
      { id: '   ', name: 'Whitespace ID Crew', staffId: 'S3', rank: 'FO', group: 'Flight', fleet: 'A320', status: 'Active' },
      { id: null, name: 'Null ID Crew', staffId: 'S4', rank: 'FO', group: 'Flight', fleet: 'A320', status: 'Active' },
      { id: undefined, name: 'Undefined ID Crew', staffId: 'S5', rank: 'FO', group: 'Flight', fleet: 'A320', status: 'Active' },
      { id: 'undefined', name: 'Literal Undefined ID Crew', staffId: 'S6', rank: 'FO', group: 'Flight', fleet: 'A320', status: 'Active' },
      { id: 'C1', name: 'Valid Crew', staffId: 'S1', rank: 'CAPT', group: 'Flight', fleet: 'A320', status: 'Active' },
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

  const crews = result.domains.resources.tables.find(table => table.id === 'fss').rows.map(row => row.c_crew);
  assert.deepEqual(Array.from(crews.slice(0, 5)), ['', '', '', '', '']);
  assert.equal(crews[5], 'Valid Crew');
});

test('T11 RC4 invalid-ID legacy credentials and course records are excluded', () => {
  const ys8 = loadEngine();
  const result = ys8.compute(snapshot({
    crew: [
      { id: undefined, name: 'Undefined Crew', staffId: 'S10', status: 'Active', creds: [{ name: 'Undefined credential', expiry: '2030-01-01' }], courseRecs: [{ courseId: 'K1', expiry: '2030-02-01' }] },
      { id: 'undefined', name: 'Literal Undefined Crew', staffId: 'S11', status: 'Active', creds: [{ name: 'Literal undefined credential', expiry: '2030-01-01' }], courseRecs: [{ courseId: 'K1', expiry: '2030-02-01' }] },
      { id: 'C10', name: 'Valid Crew', staffId: 'S12', status: 'Active', creds: [{ name: 'Valid credential', expiry: '2030-01-01' }], courseRecs: [{ courseId: 'K1', expiry: '2030-02-01' }] },
    ],
    courses: [{ id: 'K1', name: 'Course K1' }],
  }), {});

  const legacy = result.domains.evidence_gaps.tables.find(table => table.id === 'legacy').rows;
  assert.equal(Array.from(legacy).length, 2);
  assert.deepEqual(Array.from(legacy, row => row.c_source).sort(), ['crew.courseRecs', 'crew.creds']);
  assert.equal(result.domains.evidence_gaps.kpis.find(kpi => kpi.k === 'k_legacy').v, 2);
});

test('T11 RC4 credentials and course records preserve valid legacy evidence', () => {
  const ys8 = loadEngine();
  const result = ys8.compute(snapshot({
    crew: [{
      id: 'C1', name: 'Valid Crew', staffId: 'S1', status: 'Active',
      creds: [{ name: 'Crew Credential', expiry: '2030-01-01' }],
      courseRecs: [{ courseId: 'K1', expiry: '2030-02-01' }],
    }],
    courses: [{ id: 'K1', name: 'Course K1' }],
  }), {});
  const expRows = result.domains.expirations.tables.find(table => table.id === 'exp').rows;
  assert.ok(expRows.some(row => row.c_item === 'Crew Credential'));
  assert.ok(expRows.some(row => row.c_item === 'Course K1'));
});

test('T11 RC4 mutant removing okId crew-map or legacy guards is killed', () => {
  const mutant = s8Source
    .replace(
      'const okId=v=>v!=null&&String(v).trim()!==\'\'&&String(v).trim().toLowerCase()!==\'undefined\';const crew=crewAll.filter(inScope);const crewById=new Map(crewAll.filter(c=>okId(c.id)).map(c=>[String(c.id),c]))',
      'const okId=v=>v!=null&&String(v).trim()!==\'\'&&String(v).trim().toLowerCase()!==\'undefined\';const crew=crewAll.filter(inScope);const crewById=new Map(crewAll.map(c=>[String(c.id),c]))',
    )
    .replace(
      'crew.forEach(c=>{if(!okId(c.id))return;',
      'crew.forEach(c=>{',
    );
  const ys8 = loadEngine(mutant);
  const result = ys8.compute(snapshot({
    crew: [
      { id: undefined, name: 'Undefined Crew', staffId: 'S10', status: 'Active', creds: [{ name: 'Undefined credential', expiry: '2030-01-01' }], courseRecs: [{ courseId: 'K1', expiry: '2030-02-01' }] },
      { id: 'C10', name: 'Valid Crew', staffId: 'S12', status: 'Active', creds: [{ name: 'Valid credential', expiry: '2030-01-01' }], courseRecs: [{ courseId: 'K1', expiry: '2030-02-01' }] },
    ],
    courses: [{ id: 'K1', name: 'Course K1' }],
  }), {});
  const legacy = result.domains.evidence_gaps.tables.find(table => table.id === 'legacy').rows;
  assert.throws(() => { if (Array.from(legacy).length !== 2) throw new assert.AssertionError({ message: 'mutant not detected' }); });
  assert.ok(true);
});
