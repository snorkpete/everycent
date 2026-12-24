import { calculateWeeklyPacing } from '../../app/budgets/weekly-pacing/calculateWeeklyPacing';
import { groupByCategory } from '../../app/budgets/weekly-pacing/weeklyPacingSelectors';
import {
  PacingMode,
  WeekStatus,
  WeekTiming,
  type BudgetWeekData,
  type PacingGroup,
  type WeekPacing,
  type WeeklyAllocationData,
  type WeeklyBudgetData,
} from '../../app/budgets/weekly-pacing/weeklyPacing.types';
import { buildAllocationCategory } from './allocationFactory';

// A 30-day budget, Wed 25 Nov – Thu 24 Dec 2026, split into Sat–Fri weeks.
export function buildBudgetWeeks(): BudgetWeekData[] {
  return [
    { start_date: '2026-11-25', end_date: '2026-11-27', days: 3 },
    { start_date: '2026-11-28', end_date: '2026-12-04', days: 7 },
    { start_date: '2026-12-05', end_date: '2026-12-11', days: 7 },
    { start_date: '2026-12-12', end_date: '2026-12-18', days: 7 },
    { start_date: '2026-12-19', end_date: '2026-12-24', days: 6 },
  ];
}

export function buildWeeklyAllocation(
  overrides?: Partial<WeeklyAllocationData>,
): WeeklyAllocationData {
  return {
    id: 1,
    name: 'Groceries',
    amount: 30000,
    allocation_category_id: 10,
    spent_by_week: [0, 0, 0, 0, 0],
    ...overrides,
  };
}

export function buildWeeklyBudget(overrides?: Partial<WeeklyBudgetData>): WeeklyBudgetData {
  return {
    id: 7,
    name: 'Nov 25 - Dec 24, 2026',
    start_date: '2026-11-25',
    end_date: '2026-12-24',
    weeks: buildBudgetWeeks(),
    allocations: [buildWeeklyAllocation()],
    ...overrides,
  };
}

export function buildWeekPacing(overrides?: Partial<WeekPacing>): WeekPacing {
  return {
    allowance: 10000,
    spent: 4000,
    status: WeekStatus.Within,
    timing: WeekTiming.Past,
    ...overrides,
  };
}

// Two categories of pacing rows, as the pacing lists receive them. Today is
// Tue 1 Dec (week 2), in even-split mode: Groceries spent 10.00 in week 1 and
// 50.00 in week 2; Takeaway spent nothing.
export function buildPacingGroups(): PacingGroup[] {
  const pacing = calculateWeeklyPacing({
    weeks: buildBudgetWeeks(),
    allocations: [
      buildWeeklyAllocation({ id: 1, name: 'Groceries', spent_by_week: [1000, 5000, 0, 0, 0] }),
      buildWeeklyAllocation({ id: 2, name: 'Takeaway', allocation_category_id: 20 }),
    ],
    today: '2026-12-01',
    mode: PacingMode.EvenSplit,
  });
  return groupByCategory(pacing, [
    buildAllocationCategory({ id: 10, name: 'Food - Groceries' }),
    buildAllocationCategory({ id: 20, name: 'Food - Eating Out' }),
  ]);
}
