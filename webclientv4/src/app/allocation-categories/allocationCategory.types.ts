export type BudgetRole = 'spending' | 'annual_spending' | 'transfer' | 'savings' | 'event';

export const BUDGET_ROLES: BudgetRole[] = [
  'spending',
  'annual_spending',
  'transfer',
  'savings',
  'event',
];

export const BUDGET_ROLE_LABELS: Record<BudgetRole, string> = {
  spending: 'Spending',
  annual_spending: 'Annual Spending',
  transfer: 'Transfer',
  savings: 'Savings',
  event: 'Event',
};

/** An allocation category as the server returns it. */
export interface AllocationCategoryData {
  id: number;
  name: string;
  percentage?: number;
  budget_role?: BudgetRole;
}

/** A category being created or edited: a new one has no id yet. */
export type NewAllocationCategoryData = Omit<AllocationCategoryData, 'id'> & { id?: number };
