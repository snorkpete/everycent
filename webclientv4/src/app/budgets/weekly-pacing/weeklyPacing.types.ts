import type { Ref } from 'vue';
import type { AllocationCategoryData } from '../../allocation-categories/allocationCategory.types';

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

export interface WeeklyPacingOptions {
  weeks: BudgetWeekData[];
  allocations: WeeklyAllocationData[];
  // ISO date (YYYY-MM-DD) that decides which weeks are past, current or future.
  today: string;
  mode: PacingMode;
}

// What an allowance rule needs to work out one week's allowance, in cents/days.
export interface AllowanceInputs {
  amount: number;
  left: number;
  weekDays: number;
  remainingDays: number;
  totalDays: number;
}

export type AllowanceRule = (inputs: AllowanceInputs) => number;

// One entry in the week picker.
export interface WeekOption {
  index: number;
  label: string;
  dateRange: string;
  timing: WeekTiming;
  // How many allocations went over their allowance in this week.
  overCount: number;
}

// Pacing rows for one allocation category, in the categories' order.
export interface PacingGroup {
  categoryId: number;
  categoryName: string;
  rows: AllocationPacing[];
}

// One week added up across allocations.
export interface WeekTotals {
  allowance: number;
  spent: number;
  overCount: number;
}

// How a week's result is put into words on screen.
export const WeekOutcome = {
  Left: 'left',
  Under: 'under',
  Over: 'over',
  UsedUp: 'used_up',
  Planned: 'planned',
} as const;

export type WeekOutcome = (typeof WeekOutcome)[keyof typeof WeekOutcome];

export interface WeekDescription {
  outcome: WeekOutcome;
  // Cents: what's left/under, how far over, or the planned allowance.
  amount: number;
}

export interface UseWeeklyPacingOptions {
  budget: Ref<WeeklyBudgetData>;
  categories: Ref<AllocationCategoryData[]>;
  mode: Ref<PacingMode>;
  // ISO date (YYYY-MM-DD).
  today: Ref<string>;
}
