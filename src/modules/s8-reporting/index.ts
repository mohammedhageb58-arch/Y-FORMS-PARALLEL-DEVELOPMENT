import type { ModuleDescriptor } from '../../contracts/module.contract.ts';

export const s8ModuleDescriptor: ModuleDescriptor = {
  id: 's8-operational-intelligence-reporting',
  name: 'Stage S8 — Operational Intelligence & Reporting',
  version: '0.1.0',
  status: 'draft-unverified',
  description:
    'Isolated, read-only operational reporting workspace for Y-FORMS covering crew qualifications, expirations, tasks, programmes, instructors, resources, assessments, evidence gaps, and department bottlenecks.',
};

export * from './adapter.ts';
export * from './engine.ts';
export * from './detailBuilders.ts';
export * from './i18n.ts';
export {
  S8ReportingWorkspace,
  type S8ReportingWorkspaceProps,
  type S8SourceNavigationRef,
} from './S8ReportingWorkspace.tsx';
export { S8KpiStrip, type S8KpiItem } from './components/S8KpiStrip.tsx';
export { S8BarChart, type S8BarDatum } from './components/S8BarChart.tsx';
export { S8DataTable, type S8Column } from './components/S8DataTable.tsx';
export { S8FilterBar } from './components/S8FilterBar.tsx';
export { S8StateNotice } from './components/S8StateNotice.tsx';
export {
  S8DrillDownDrawer,
  type S8DrillDownDetail,
  type S8DrillDownDetailCard,
  type S8DrillDownDisclosure,
  type S8DrillDownField,
  type S8DrillDownSection,
  type S8DrillDownSummaryFilter,
} from './components/S8DrillDownDrawer.tsx';
