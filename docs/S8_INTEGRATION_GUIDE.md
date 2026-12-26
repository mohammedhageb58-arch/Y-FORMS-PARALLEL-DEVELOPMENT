# Y-FORMS Stage S8 — Integration Instructions & Data Contracts

- **Module ID**: `s8-operational-intelligence-reporting` (`src/modules/s8-reporting/`)
- **Contract File**: `src/contracts/s8-reporting.contract.ts`
- **Contract Status**: `draft-unverified` (Awaiting Claude's integration review & S4/S5 remediation)
- **Boundary Guarantee**: Read-only consumer. Never modifies canonical DB collections, migrations, permissions, or `qa/s4/`.

---

## 1. Read-Only Integration Entry Point for Claude

When canonical Y-FORMS S4 and S5 contracts reach green status, Claude can wire S8 with zero schema mutations via the read-only adapter:

```tsx
import {
  normalizeYFormsSnapshot,
  S8ReportingWorkspace,
} from './modules/s8-reporting';

// Pass a read-only copy of Store._db() without synthetic fallbacks:
const liveDataset = normalizeYFormsSnapshot(window.Store?._db?.() ?? {}, {
  dataOrigin: 'live_adapter',
  asOfDate: window.YDate?.today?.(),
  datasetLabel: 'Y-FORMS Operational Snapshot',
});

// Render inside authorized Reports tab:
<S8ReportingWorkspace initialDataset={liveDataset} initialLocale="en" />
```

---

## 2. Documented KPI Formulas, Required Source Fields & Metric Integrity Guards

Per **Condition 3 (Metric Integrity)**, S8 strictly refuses to compute live figures from incomplete or unverified records:

| Reporting Domain | Metric | Formula | Required Canonical Fields | Unmet Dependency Behavior |
| :--- | :--- | :--- | :--- | :--- |
| **1. Crew Qualifications** | `complianceRatePct` | `(Eligible + ExpiringSoon Active Crew / Active Crew) × 100` where verified expiry ≥ 0d & zero unverified/rejected items | `crew[].status`, `trainingRecords[]`, linked `evidence[].status === 'VERIFIED'` | Returns `null` (`"Data unavailable"`). Unverified `crew.creds[]` & `RECORDED` evidence never count as qualified. |
| **2. Expiring & Expired** | `expiredItemsCount`, `D1_30`, `D31_60`, `D61_90` | Calendar-day delta (`expiryDate - asOfDate`) on `VERIFIED` `trainingRecords` | `trainingRecords[].expiry` (ISO `YYYY-MM-DD`), linked `evidence[].status` | Returns `null` if `trainingRecords` or `evidence` is unavailable. Legacy unverified rows appear separately flagged `LEGACY_UNVERIFIED`. |
| **3. Tasks & Overdue** | `openTasksCount`, `overdueTasksCount`, `onHoldTasksCount` | Open tasks (`!done && status !== 'Done'/'Superseded'`); overdue where `dueDate < asOfDate` | `tasks[].department`, `tasks[].status`, `tasks[].dueDate \| due`, `tasks[].done` | Returns `null` if `tasks` collection is empty/unavailable or lacks explicit `department` attribution. |
| **4. Training Programmes** | `programmeAvgCompletionPct` | Mean of `(completedCrewIds.length / enrolledCrewIds.length) × 100` across valid programmes | `programmes[].enrolledCrewIds` (non-empty), `completedCrewIds`, `inProgressCrewIds` | Returns `null` (`"Data unavailable"`). **Currently unpopulated in canonical HTML (`2` mentions).** |
| **5. Instructor Workload** | `scheduledHours`, `workloadLevel` | Sum of `(end - start)` session hours + `testResults` evaluator counts (`≥20h` or `≥5` sessions = `Overloaded`) | `sessions[].start`, `sessions[].end`, `sessions[].instructor`, `testResults[].evaluator` | Cancelled sessions excluded; invalid times count `0h`. |
| **6. Resources & Simulators** | `utilisationPct`, `avgSeatFillPct` | `min(100, (bookedHours / (dailyAvailableHours × activeDays)) × 100)` | `rooms[].dailyAvailableHours > 0`, `rooms[].capacity`, `sessions[].start/end` | Returns `null` (`"Data unavailable"`) whenever `dailyAvailableHours` is missing (`never guesses 8h/12h`). |
| **7. Assessments & Remedial** | `assessmentPassRatePct`, `remedialRequiredCount` | `(PASS count / total assessments) × 100`; remedial where `FAIL \| REMEDIAL_REQUIRED \| retake` | `testResults[].outcome`, `score`, `attempt`, `retake`, `crewId` | Returns `null` when `testResults` collection is unavailable/empty. |
| **8. Evidence Gaps** | `evidenceGapCount` | Count of `MISSING_EVIDENCE`, `UNVERIFIED_EVIDENCE`, `REJECTED_EVIDENCE`, pending `qualStates`, & orphaned `crew_id` links | `trainingRecords[]`, `evidence[]`, `qualStates[]` | Returns `null` when all three S4 collections are unavailable. |
| **9. Dept Bottlenecks** | `departmentBottlenecks` | Grouped per `tasks[].department`, ordered by `overdueTasks` desc then `openTasks` desc (`≥2` overdue/hold = `Critical`) | `tasks[].department`, `createdAt`, `dueDate`, `status` | Returns empty list + `bottlenecks` unavailable notice when tasks lack `department`. |

---

## 3. Prerequisite S4 / S5 Remediations Before Activating Live Mode

1. **Populate `programmes` Schema**: Wire `db.programmes[]` with `enrolledCrewIds`, `completedCrewIds`, `inProgressCrewIds`, and `targetDate`.
2. **Bridge `YCrew.addTrainingEvidence` to `YRules`**: Stop hardcoding `rule_id: ""` (`L10151`) or support mapping verified `trainingRecords` directly to official compliance evaluations.
3. **Remediate Blocking S4 Defects (`S4-DEF-001`–`006`)**: Fix `YData.mergeRemote` equal-revision overwrite (`L9617–9621`), fix `currentRule` dead `||true` filter (`L9800`), replace `delCrew` hard-delete (`L1148`) with soft archival so orphan gaps do not accumulate, and enforce `separate_proposer: true` + server-side RTDB rules.
4. **Extend Room/Venue Metadata**: Populate `dailyAvailableHours` on `rooms` and real seat/bay capacity on `venues` (`L870` currently seeds `capacity: null`).
5. **Fix `YS4.refresh&&0` (`L10245`) & Complete S5 Verification (`0/42` -> `42/42`)**: Ensure verified evidence triggers task refresh and department task attribution (`department`, `dueDate`).
