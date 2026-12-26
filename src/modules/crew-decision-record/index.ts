export const CREW_DECISION_STATES = [
  'proposed',
  'requested',
  'awarded',
  'confirmed',
  'completed',
] as const;

export type CrewDecisionState = (typeof CREW_DECISION_STATES)[number];

export interface CrewDecisionApproval {
  approvedBy: string;
  approvedAt: string;
  reason: string;
}

export interface CrewDecisionRecord {
  decisionId: string;
  crewMemberId: string;
  assignmentId: string;
  state: CrewDecisionState;
  approval?: CrewDecisionApproval;
}

export interface TransitionOptions {
  approval?: CrewDecisionApproval;
}

const ALLOWED_NEXT_STATE: Partial<Record<CrewDecisionState, CrewDecisionState>> = {
  proposed: 'requested',
  requested: 'awarded',
  awarded: 'confirmed',
  confirmed: 'completed',
};

/** Creates a draft decision record; it does not make an operational assignment. */
export function createCrewDecisionRecord(input: {
  decisionId: string;
  crewMemberId: string;
  assignmentId: string;
}): CrewDecisionRecord {
  for (const [field, value] of Object.entries(input)) {
    if (!value.trim()) {
      throw new Error(`${field} is required`);
    }
  }

  return { ...input, state: 'proposed' };
}

/** Applies one explicitly requested lifecycle transition to an immutable record. */
export function transitionCrewDecision(
  record: CrewDecisionRecord,
  nextState: CrewDecisionState,
  options: TransitionOptions = {},
): CrewDecisionRecord {
  const allowedNextState = ALLOWED_NEXT_STATE[record.state];
  if (nextState !== allowedNextState) {
    throw new Error(`Invalid crew decision transition: ${record.state} -> ${nextState}`);
  }

  if (nextState === 'confirmed') {
    const approval = options.approval;
    if (
      !approval ||
      !approval.approvedBy.trim() ||
      !approval.approvedAt.trim() ||
      !approval.reason.trim()
    ) {
      throw new Error('Confirmation requires an approval record');
    }
    return { ...record, state: nextState, approval: { ...approval } };
  }

  return { ...record, state: nextState };
}
