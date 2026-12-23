// One Saturday-to-Friday week of a budget (first and last weeks are clipped
// to the budget's dates). Dates are ISO strings (YYYY-MM-DD).
export interface BudgetWeekData {
  start_date: string;
  end_date: string;
  days: number;
}

export interface WeeklyAllocationData {
  id: number;
  name: string;
  amount: number;
  allocation_category_id: number;
  // Net spend in cents for each budget week, aligned with WeeklyBudgetData.weeks.
  spent_by_week: number[];
}

export interface WeeklyBudgetData {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  weeks: BudgetWeekData[];
  allocations: WeeklyAllocationData[];
}

// How a week's allowance is worked out.
// - Rolling: each week gets its share (by days) of what's left in the
//   allocation, so overspending shrinks the weeks that follow.
// - EvenSplit: each week gets a fixed share (by days) of the whole allocation.
export const PacingMode = {
  Rolling: 'rolling',
  EvenSplit: 'even_split',
} as const;

export type PacingMode = (typeof PacingMode)[keyof typeof PacingMode];

// Where a week sits relative to today.
export const WeekTiming = {
  Past: 'past',
  Current: 'current',
  Future: 'future',
} as const;

export type WeekTiming = (typeof WeekTiming)[keyof typeof WeekTiming];

export const WeekStatus = {
  Within: 'within',
  Over: 'over',
  // Rolling mode only: nothing left in the allocation for this week.
  UsedUp: 'used_up',
  // A future week: its allowance is a plan, nothing has been spent yet.
  Planned: 'planned',
} as const;

export type WeekStatus = (typeof WeekStatus)[keyof typeof WeekStatus];

export interface WeekPacing {
  allowance: number;
  spent: number;
  status: WeekStatus;
  timing: WeekTiming;
}

export interface AllocationPacing {
  allocation: WeeklyAllocationData;
  monthSpent: number;
  weeks: WeekPacing[];
}
