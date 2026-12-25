import type { ModuleDescriptor } from '../../contracts/module.contract';

/**
 * Neutral template descriptor for isolated Y-FORMS parallel-development modules.
 * Replace metadata when copying this directory for a real module task.
 * Contains no business rules, airline policies, or production integrations.
 */
export const templateModuleDescriptor: ModuleDescriptor = {
  id: 'template-module',
  name: 'Module Template',
  version: '0.0.0',
  status: 'draft-unverified',
  description:
    'Placeholder descriptor for an isolated module awaiting requirements and verified Y-FORMS interfaces.',
};
