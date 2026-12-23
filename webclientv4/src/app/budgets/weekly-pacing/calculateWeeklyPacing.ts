import { total } from '../../shared/util/total';
import {
  PacingMode,
  WeekStatus,
  WeekTiming,
  type AllocationPacing,
  type BudgetWeekData,
  type WeekPacing,
  type WeeklyAllocationData,
} from './weeklyPacing.types';

export interface WeeklyPacingOptions {
  weeks: BudgetWeekData[];
  allocations: WeeklyAllocationData[];
  // ISO date (YYYY-MM-DD) that decides which weeks are past, current or future.
  today: string;
  mode: PacingMode;
}

export function weekTiming(week: BudgetWeekData, today: string): WeekTiming {
  if (today > week.end_date) return WeekTiming.Past;
  if (today < week.start_date) return WeekTiming.Future;
  return WeekTiming.Current;
}

function sumDays(weeks: BudgetWeekData[]): number {
  return total(weeks, 'days');
}

// Kept per allocation (not per page) so a per-allocation mode can be passed
// in later without changing the calculation.
function pacingForAllocation(
  allocation: WeeklyAllocationData,
  weeks: BudgetWeekData[],
  timings: WeekTiming[],
  mode: PacingMode,
): AllocationPacing {
  const totalDays = sumDays(weeks);
  // Money treated as gone before each week: actual spend for weeks that have
  // started, the planned allowance for weeks that haven't.
  let committed = 0;

  const weekPacings = weeks.map((week, index): WeekPacing => {
    const timing = timings[index];
    const left = Math.max(0, allocation.amount - committed);
    const remainingDays = sumDays(weeks.slice(index));

    const allowance =
      mode === PacingMode.EvenSplit
        ? Math.round((allocation.amount * week.days) / totalDays)
        : Math.round((left * week.days) / remainingDays);
    const spent = timing === WeekTiming.Future ? 0 : allocation.spent_by_week[index];

    let status: WeekStatus = WeekStatus.Within;
    if (timing === WeekTiming.Future) status = WeekStatus.Planned;
    else if (spent > allowance) status = WeekStatus.Over;
    else if (mode === PacingMode.Rolling && left === 0) status = WeekStatus.UsedUp;

    committed += timing === WeekTiming.Future ? allowance : spent;
    return { allowance, spent, status, timing };
  });

  return {
    allocation,
    monthSpent: allocation.spent_by_week.reduce((total, spent) => total + spent, 0),
    weeks: weekPacings,
  };
}

export function calculateWeeklyPacing({
  weeks,
  allocations,
  today,
  mode,
}: WeeklyPacingOptions): AllocationPacing[] {
  const timings = weeks.map((week) => weekTiming(week, today));
  return allocations.map((allocation) => pacingForAllocation(allocation, weeks, timings, mode));
}
