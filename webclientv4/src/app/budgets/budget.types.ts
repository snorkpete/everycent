import type { AllocationData } from '../transactions/transaction.types';

/** A budget as the server returns it. New budgets are created from a start date alone. */
export interface BudgetData {
  id: number;
  name?: string;
  start_date?: string;
  end_date?: string;
  status?: string;
}

// id stays optional: the budget editor adds unsaved incomes to the same list as saved ones.
export interface IncomeData {
  id?: number;
  name?: string;
  amount?: number;
  budget_id?: number;
  bank_account_id?: number;
  comment?: string;
  deleted?: boolean;
}

export interface BudgetDetailData extends BudgetData {
  incomes: IncomeData[];
  allocations: AllocationData[];
}
