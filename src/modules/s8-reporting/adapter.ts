import type {
  S8AssignmentRecord,
  S8CollectionAvailability,
  S8CrewRecord,
  S8DataOrigin,
  S8EvidenceRecord,
  S8FssReqRecord,
  S8InputDataset,
  S8ProgrammeRecord,
  S8QualStateRecord,
  S8RoomRecord,
  S8RuleRecord,
  S8SessionRecord,
  S8TaskRecord,
  S8TrainingRecord,
  S8VenueRecord,
  S8AssessmentResultRecord,
} from '../../contracts/s8-reporting.contract.ts';

export interface NormalizeOptions {
  readonly dataOrigin?: S8DataOrigin;
  readonly asOfDate?: string;
  readonly datasetLabel?: string;
  readonly datasetLabelAr?: string;
}

function asArray<T>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

function detectAvailability(rawObj: Record<string, unknown>, key: string): S8CollectionAvailability {
  if (!Object.prototype.hasOwnProperty.call(rawObj, key) || rawObj[key] == null) {
    return 'unavailable';
  }
  const val = rawObj[key];
  if (!Array.isArray(val)) return 'unavailable';
  return val.length > 0 ? 'available' : 'empty';
}

export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

/**
 * Safely normalizes either a synthetic S8 fixture or a canonical Y-FORMS
 * Store._db() snapshot into a read-only S8InputDataset without mutating inputs
 * and without inventing figures for unavailable collections.
 */
export function normalizeYFormsSnapshot(
  rawInput: unknown,
  options: NormalizeOptions = {},
): S8InputDataset {
  const raw =
    rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput)
      ? (rawInput as Record<string, unknown>)
      : {};

  const isSynthetic = raw._synthetic === true || options.dataOrigin === 'synthetic_demo';

  const trackedCollections = [
    'crew',
    'assignments',
    'trainingRecords',
    'evidence',
    'qualStates',
    'tasks',
    'courses',
    'fleets',
    'departments',
    'sessions',
    'rooms',
    'venues',
    'fssReqs',
    'testResults',
    'programmes',
    'rules',
    'restrictions',
  ] as const;

  const collectionAvailability: Record<string, S8CollectionAvailability> = {};
  for (const col of trackedCollections) {
    collectionAvailability[col] = detectAvailability(raw, col);
  }

  const limitations: string[] = [];
  if (collectionAvailability.programmes !== 'available') {
    limitations.push(
      'Programmes collection is unavailable or empty; programme completion metrics require explicit programme records.',
    );
  }
  if (collectionAvailability.restrictions !== 'available') {
    limitations.push(
      'Operational restrictions collection is not populated in this snapshot.',
    );
  }
  if (collectionAvailability.testResults !== 'available') {
    limitations.push(
      'Assessment testResults collection is empty or unavailable; failure and remedial KPIs cannot be derived.',
    );
  }

  const rawAsOf = typeof raw.asOfDate === 'string' && isValidIsoDate(raw.asOfDate) ? raw.asOfDate : null;
  const optAsOf = options.asOfDate && isValidIsoDate(options.asOfDate) ? options.asOfDate : null;
  const asOfDate = optAsOf ?? rawAsOf ?? '2026-12-26';

  const unavailableCount = Object.values(collectionAvailability).filter((v) => v === 'unavailable').length;
  const dataOrigin: S8DataOrigin = isSynthetic
    ? 'synthetic_demo'
    : options.dataOrigin ?? (unavailableCount > 0 ? 'partial_adapter' : 'live_adapter');

  return {
    contractStatus: 'draft-unverified',
    dataOrigin,
    datasetLabel:
      options.datasetLabel ??
      (typeof raw.datasetLabel === 'string' && raw.datasetLabel.trim()
        ? raw.datasetLabel.trim()
        : isSynthetic
          ? 'Synthetic Interconnected Demonstration Dataset'
          : 'Y-FORMS Read-Only Operational Snapshot'),
    datasetLabelAr:
      options.datasetLabelAr ??
      (typeof raw.datasetLabelAr === 'string' && raw.datasetLabelAr.trim()
        ? raw.datasetLabelAr.trim()
        : isSynthetic
          ? 'مجموعة بيانات اصطناعية مترابطة للعرض'
          : 'لقطة بيانات تشغيلية للقراءة فقط'),
    asOfDate,
    collectionAvailability,
    limitations,
    crew: asArray<S8CrewRecord>(raw.crew),
    assignments: asArray<S8AssignmentRecord>(raw.assignments).filter((a) => !a?.deletedAt),
    trainingRecords: asArray<S8TrainingRecord>(raw.trainingRecords).filter((t) => !t?.deletedAt),
    evidence: asArray<S8EvidenceRecord>(raw.evidence).filter((e) => !e?.deletedAt),
    qualStates: asArray<S8QualStateRecord>(raw.qualStates).filter((q) => !q?.deletedAt),
    tasks: asArray<S8TaskRecord>(raw.tasks),
    courses: asArray<{ id?: string; code: string; name: string; validity?: string }>(raw.courses),
    fleets: asArray<{ id: string; code: string; name: string; active?: string }>(raw.fleets),
    departments: asArray<{ id: string; name: string; nameAr?: string }>(raw.departments),
    sessions: asArray<S8SessionRecord>(raw.sessions),
    rooms: asArray<S8RoomRecord>(raw.rooms),
    venues: asArray<S8VenueRecord>(raw.venues),
    fssReqs: asArray<S8FssReqRecord>(raw.fssReqs),
    testResults: asArray<S8AssessmentResultRecord>(raw.testResults),
    programmes: asArray<S8ProgrammeRecord>(raw.programmes),
    rules: asArray<S8RuleRecord>(raw.rules).filter((r) => !r?.deletedAt),
  };
}
