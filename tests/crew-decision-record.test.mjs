import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createCrewDecisionRecord,
  transitionCrewDecision,
} from '../src/modules/crew-decision-record/index.ts';

const draft = () =>
  createCrewDecisionRecord({
    decisionId: 'decision-qualification-1',
    crewMemberId: 'crew-example-1',
    assignmentId: 'assignment-example-1',
  });

test('crew decision can move through valid states with explicit approval before confirmation', () => {
  let record = draft();
  record = transitionCrewDecision(record, 'requested');
  record = transitionCrewDecision(record, 'awarded');
  record = transitionCrewDecision(record, 'confirmed', {
    approval: {
      approvedBy: 'authorized-reviewer-example',
      approvedAt: '2026-12-26T12:00:00Z',
      reason: 'Qualification test approval',
    },
  });
  record = transitionCrewDecision(record, 'completed');

  assert.equal(record.state, 'completed');
  assert.equal(record.approval?.approvedBy, 'authorized-reviewer-example');
});

test('crew decision rejects direct confirmation from proposed', () => {
  assert.throws(() => transitionCrewDecision(draft(), 'confirmed'), /Invalid crew decision transition/);
});

test('crew decision rejects confirmation without required approval', () => {
  const awarded = transitionCrewDecision(transitionCrewDecision(draft(), 'requested'), 'awarded');

  assert.throws(() => transitionCrewDecision(awarded, 'confirmed'), /requires an approval record/);
});
