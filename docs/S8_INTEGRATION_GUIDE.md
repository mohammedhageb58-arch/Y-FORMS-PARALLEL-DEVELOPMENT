# Y-FORMS Stage S8 — Integration Instructions & Data Contracts

- **Module ID**: `s8-operational-intelligence-reporting` (`src/modules/s8-reporting/`)
- **Contract File**: `src/contracts/s8-reporting.contract.ts`
- **Contract Status**: `draft-unverified` (Awaiting Claude's integration review & S4/S5 remediation)
- **Boundary Guarantee**: Strictly read-only consumer. Never modifies canonical DB collections, migrations, permissions, or `qa/s4/`.

---

## 1. Read-Only Integration Entry Point for Claude

When canonical Y-FORMS S4 and S5 contracts reach green status, Claude can wire S8 with zero schema mutations via the read-only adapter and optional host navigation callback:

```tsx
import {
  normalizeYFormsSnapshot,
  S8ReportingWorkspace,
} from './modules/s8-reporting';

// Pass a read-only snapshot of Store._db() without synthetic fallbacks:
const liveDataset = normalizeYFormsSnapshot(window.Store?._db?.() ?? {}, {
  dataOrigin: 'live_adapter',
  asOfDate: window.YDate?.today?.(),
  datasetLabel: 'Y-FORMS Operational Snapshot',
});

// Render inside authorized Reports tab; provide optional onNavigateToSource if host tab switching is supported:
<S8ReportingWorkspace
  initialDataset={liveDataset}
  initialLocale="en"
  onNavigateToSource={(target) => {
    // Example canonical jump: Y-FORMS manages tasks in #tab-dashboard (YTasks)
    // Switch tab cleanly inside host shell rather than assuming standalone URL routes.
    console.info('Host requested navigation to source:', target);
  }}
/>
```

---

## 2. Operational Hierarchy, Task Context & Crew Transparency (`classes`, `sessions`, `tasks`, `items`)

S8 models the airline training hierarchy cleanly without flattening tasks into sessions or hiding items behind summary counts:

1. **Courses** (`courses[]`): Curriculum definitions (e.g., `C101` `A320 Recurrent Ground`, `C103` `CRM`).
2. **Classes / Batches** (`classes[]` — `S8ClassRecord`): Distinct scheduled cohorts per course (`A320-RG-26B1` Dec 2026 vs. `A320-RG-27B1` Jan 2027), carrying `crewAttendanceRoster` (`FULL` / `PARTIAL` / `ZERO`) matching summary table counts 1:1.
3. **Training Sessions** (`sessions[]` — `S8SessionRecord`): Individual classroom or simulator blocks belonging to a class via `classId` + `sessionNumber`, tracking `traineeIds[]`, `attendedCrewIds[]`, `absentCrewIds[]`, `originalDate`/`rescheduleHistory[]`, and `cancellationReason`.
4. **Tasks** (`tasks[]` — `S8TaskRecord`): Explicit `scopeType` (`CLASS_SESSION`, `CLASS`, `CREW_REQUIREMENT`, `EVIDENCE_FOLLOWUP`, `COURSE_UNSCHEDULED`, `DEPARTMENTAL`), `trainingRecordId`, `hist[]` audit history, and honest 5-entity separation (`Course`, `Class / Batch`, `Session`, `Training Date`, `Evidence`) built via pure `detailBuilders.ts` (`buildS8TaskWorkspaceDetail`).
   - **Critical Date Distinction**: `task.dueDate` (`Task Deadline`) is strictly separated from `session.date` (`Scheduled Training Date`) and `training.completed` (`Previously Completed Training Date`).
5. **Crew Compliance Transparency** (`crewComplianceRows[].items` & `supplementalNotices`): Reconciles `validItems + expiringSoonItems + expiredItems + pendingEvidenceCount === totalItems === items.length` across 7 localized lifecycle states (`TRAINING_NOT_COMPLETED`, `COMPLETED_EVIDENCE_MISSING`, `EVIDENCE_SUBMITTED_PENDING`, `VERIFIED_VALID`, `VERIFIED_EXPIRING`, `VERIFIED_EXPIRED`, `NOT_ASSESSED_OR_NA`) without ever treating missing data as expired.
6. **Pure Detail Builders** (`src/modules/s8-reporting/detailBuilders.ts`): Exports `buildS8TaskWorkspaceDetail`, `buildS8CrewStatusDetail`, `buildS8ClassRosterDetail`, and `buildS8ProgrammeRosterDetail` for host reuse and automated Node test verification.

---

## 3. Documented KPI Formulas, Required Source Fields & Metric Integrity Guards

Per **Condition 3 (Metric Integrity)**, S8 strictly refuses to compute live figures from incomplete or unverified records:

| Reporting Domain | Metric | Formula & Denominator Rule | Required Canonical Fields | Unmet Dependency Behavior |
| :--- | :--- | :--- | :--- | :--- |
| **1. Crew Qualifications** | `complianceRatePct` | `(Eligible + ExpiringSoon Active Crew / Active Crew) × 100` across `allCrewExpiryItems` (unaffected by non-expiry date filters) | `crew[].status`, `trainingRecords[]`, linked `evidence[].status === 'VERIFIED'` | Returns `null` (`"Data unavailable"`). Unverified `crew.creds[]` never count as qualified. |
| **2. Expiring & Expired** | `expiredItemsCount`, `D1_30`, `D31_60`, `D61_90` | Calendar-day delta (`expiryDate - asOfDate`) on deduplicated `VERIFIED` `trainingRecords` (date range applied only under `EXPIRY_DATE` scope) | `trainingRecords[].expiry` (`YYYY-MM-DD`), `evidence[].status` | Returns `null` if `trainingRecords` or `evidence` is unavailable. Legacy rows carry `LEGACY_UNVERIFIED`. |
| **3. Tasks & Overdue** | `openTasksCount`, `overdueTasksCount`, `onHoldTasksCount` | Mutually consistent partition over filtered attributed tasks: `OVERDUE` (`!done && status !== 'On Hold' && due < asOf`) + `ON_HOLD` + active `OPEN` = `openTasksCount` | `tasks[].department`, `tasks[].status`, `tasks[].dueDate \| due`, `tasks[].done` | Returns `null` if `tasks` is unavailable or lacks explicit `department` attribution. |
| **4. Classes & Attendance** | `sessionRows`, `classRows`, `cancelledSessionsCount`, `rescheduledSessionsCount` | Tracks `Scheduled`, `Completed`, `Rescheduled` (preserving `originalDate`), `Cancelled` (excluded from bay hours), plus full/partial/zero multi-session crew attendance and `missingFields` flags | `classes[]` and/or `sessions[].classId`, `traineeIds[]`, `attendedCrewIds[]` | Displays honest `classes_attendance` unavailable notice when live `classes` and `classId` links are absent; flags missing room/location/instructor/roster honestly. |
| **5. Training Programmes** | `programmeAvgCompletionPct` | Mean of `( |completed ∩ enrolled| / |enrolled| ) × 100` with deduplicated cohort sets (`inProgress` excludes `completed`) | `programmes[].enrolledCrewIds` (non-empty), `completedCrewIds`, `inProgressCrewIds` | Returns `null` (`"Data unavailable"`). **Currently unpopulated in canonical HTML (`2` mentions).** |
| **6. Instructor Workload** | `scheduledHours`, `workloadLevel` | Sum of active `(end - start)` hours (excluding `Cancelled`, skipping blank instructor names) + evaluator counts | `sessions[].start`, `sessions[].end`, `sessions[].instructor`, `testResults[].evaluator` | Cancelled sessions excluded; missing instructor omitted cleanly rather than inventing an `"Unassigned"` person. |
| **7. Resources & Simulators** | `utilisationPct`, `avgSeatFillPct` | `min(100, (activeBookedHours / (dailyAvailableHours × activeDays)) × 100)`; skipped for blank room names & cancelled sessions | `rooms[].dailyAvailableHours > 0`, `rooms[].capacity`, `sessions[].start/end` | Returns `null` (`"Data unavailable"`) whenever `dailyAvailableHours` is missing (`never guesses 8h/12h`). |
| **8. Assessments & Remedial** | `assessmentPassRatePct`, `remedialRequiredCount` | `(PASS count / total assessments) × 100`; remedial where `FAIL \| REMEDIAL_REQUIRED \| retake` | `testResults[].outcome`, `score`, `attempt`, `retake`, `crewId` | Returns `null` when `testResults` collection is unavailable/empty. |
| **9. Evidence Gaps** | `evidenceGapCount` | Count of `MISSING_EVIDENCE`, `UNVERIFIED_EVIDENCE`, `REJECTED_EVIDENCE`, pending `qualStates`, & orphaned `crew_id` links | `trainingRecords[]`, `evidence[]`, `qualStates[]` | Returns `null` when all three S4 collections are unavailable. |
| **10. Dept Bottlenecks** | `departmentBottlenecks` | Grouped per `tasks[].department`, ordered by `overdueTasks` desc then `openTasks` desc (`≥2` overdue/hold = `Critical`) | `tasks[].department`, `createdAt`, `dueDate`, `status` | Returns empty list + `bottlenecks` unavailable notice when tasks lack `department`. |

---

## 4. Prerequisite S4 / S5 & Canonical Model Limitations for Live Mode

Read-only inspection of canonical `/qa/s4/production/yforms_crew_ui_build.html` confirmed the following gaps that Claude must bridge before enabling live production metrics in S8:

1. **No Native `classes` / Batch Collection (`db.classes`)**: Canonical HTML schedules `db.sessions[]` directly by `course` + `date`, without a cohort/batch record grouping multi-day classes.
2. **Session Attendance & Reschedule Provenance**: Canonical `db.sessions[]` carries `trainees` (count/metadata) and references external `db.rosters[]` (`L872`), lacking inline `traineeIds[]`, per-session `attendedCrewIds[]`, `absentCrewIds[]`, `originalDate`, and `rescheduleHistory[]`.
3. **Tasks Lack Foreign Links & URL Routing**: Canonical `db.tasks[]` lives inside `#tab-dashboard` (`YTasks`, single-file hashless UI with no standalone `/tasks/:id` route) and does not populate `department`, `classId`, `sessionId`, or `scopeType` consistently.
4. **Unpopulated `programmes` & Room Capacity**: `db.programmes` (`2` mentions) is unpopulated, and `venues` (`L870`) seeds `capacity: null` without `dailyAvailableHours`.
5. **Unresolved S4 Defects (`S4-DEF-001`–`006`)**: `YCrew.addTrainingEvidence` hardcodes `rule_id: ""` (`L10151`), `YData.mergeRemote` allows equal-revision overwrite (`L9617–9621`), `delCrew` (`L1148`) hard-deletes crew (causing orphan references), and `YS4.refresh&&0` (`L10245`) short-circuits refresh.
