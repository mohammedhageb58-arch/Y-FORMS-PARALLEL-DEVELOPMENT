import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { normalizeYFormsSnapshot } from '../src/modules/s8-reporting/adapter.ts';
import { computeS8Report } from '../src/modules/s8-reporting/engine.ts';

const crew = Array.from({ length: 1200 }, (_, i) => ({
  id: `C${i + 1}`,
  staffId: `SYN-${String(i + 1).padStart(4, '0')}`,
  name: `Synthetic Crew ${i + 1}`,
  rank: i % 2 ? 'FO' : 'CAPT',
  group: i % 3 ? 'Flight' : 'Cabin',
  fleet: i % 2 ? 'A320' : 'A330',
  status: i % 20 ? 'Active' : 'Inactive',
  creds: [{ name: 'Synthetic Medical', expiry: i % 4 ? '2027-06-30' : '2026-01-01' }],
}));

const snapshot = normalizeYFormsSnapshot({
  _synthetic: true,
  asOfDate: '2027-01-01',
  crew,
  rooms: Array.from({ length: 20 }, (_, i) => ({ id: `R${i}`, name: `Synthetic Room ${i}`, capacity: 20 })),
  sessions: Array.from({ length: 300 }, (_, i) => ({
    id: `S${i}`,
    date: `2027-01-${String((i % 28) + 1).padStart(2, '0')}`,
    start: '09:00',
    end: '11:00',
    room: `Synthetic Room ${i % 20}`,
    course: `Synthetic Course ${i % 12}`,
    instructor: `Synthetic Instructor ${i % 30}`,
    trainees: 15,
  })),
  tasks: Array.from({ length: 600 }, (_, i) => ({
    id: `T${i}`,
    title: `Synthetic Task ${i}`,
    due: '2027-02-01',
    status: i % 5 ? 'Open' : 'On Hold',
    assignedTo: `Training ${i % 4}`,
  })),
  trainingRecords: [],
  evidence: [],
  testResults: [],
});

const started = performance.now();
const report = computeS8Report(snapshot);
const elapsedMs = performance.now() - started;

const htmlPath = path.resolve('releases/unified-rc4/yforms_unified_rc4.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const printCssPresent = /@media print/.test(html) && /@page/.test(html);
const result = {
  syntheticCrew: 1200,
  crewRows: report.crewComplianceRows.length,
  elapsedMs: Number(elapsedMs.toFixed(2)),
  printCssPresent,
  htmlPath,
};

console.log(JSON.stringify(result, null, 2));
if (result.elapsedMs >= 10000) throw new Error(`S8 benchmark exceeded 10s: ${result.elapsedMs}ms`);
if (result.crewRows < 1200) throw new Error(`Expected at least 1200 crew rows, got ${result.crewRows}`);
if (!printCssPresent) throw new Error('Unified RC4 print CSS was not found');
