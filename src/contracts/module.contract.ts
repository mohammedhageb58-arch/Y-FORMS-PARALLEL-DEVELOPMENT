/**
 * Workspace-local module boundary contract.
 *
 * Compatibility notice: This is a draft contract for isolating modules inside
 * the parallel-development workspace. It does NOT represent or claim
 * compatibility with the production Y-FORMS application interfaces.
 */

export type ContractStatus = 'draft-unverified';

export interface ModuleDescriptor {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly status: ContractStatus;
  readonly description: string;
}

export interface ModuleBoundaryCheck {
  readonly valid: boolean;
  readonly issues: readonly string[];
}
