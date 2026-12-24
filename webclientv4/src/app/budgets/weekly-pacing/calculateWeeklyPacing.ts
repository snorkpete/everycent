import { total } from '../../shared/util/total';
import {
  PacingMode,
  WeekStatus,
  WeekTiming,
  type AllocationPacing,
  type AllowanceRule,
  type BudgetWeekData,
  type WeekPacing,
  type WeeklyAllocationData,
  type WeeklyPacingOptions,
} from './weeklyPacing.types';

// One rule per mode. A per-allocation mode later means choosing a rule per
// allocation; the calculation below doesn't change.
const allowanceRules: Record<PacingMode, AllowanceRule> = {
  // A share, by days, of what's left in the allocation.
  [PacingMode.Rolling]: ({ left, weekDays, remainingDays }) =>
    Math.round((left * weekDays) / remainingDays),
  // A fixed share, by days, of the whole allocation.
  [PacingMode.EvenSplit]: ({ amount, weekDays, totalDays }) =>
    Math.round((amount * weekDays) / totalDays),
};

export function calculateWeeklyPacing({
  weeks,
  allocations,
  today,
  mode,
}: WeeklyPacingOptions): AllocationPacing[] {
  const timings = weeks.map((week) => weekTiming(week, today));
  return allocations.map((allocation) => paceAllocation(allocation, weeks, timings, mode));
}

export function weekTiming(week: BudgetWeekData, today: string): WeekTiming {
  if (today > week.end_date) {
    return WeekTiming.Past;
  }
  if (today < week.start_date) {
    return WeekTiming.Future;
  }
  return WeekTiming.Current;
}

function paceAllocation(
  allocation: WeeklyAllocationData,
  weeks: BudgetWeekData[],
  timings: WeekTiming[],
  mode: PacingMode,
): AllocationPacing {
  const totalDays = total(weeks, 'days');
  // How much of the allocation the weeks so far have used up.
  let committed = 0;

  const weekPacings = weeks.map((week, index): WeekPacing => {
    const timing = timings[index];
    const left = Math.max(0, allocation.amount - committed);
    const allowance = allowanceRules[mode]({
      amount: allocation.amount,
      left,
      weekDays: week.days,
      remainingDays: total(weeks.slice(index), 'days'),
      totalDays,
    });
    const spent = timing === WeekTiming.Future ? 0 : allocation.spent_by_week[index];

    committed += usedUpBy({ timing, allowance, spent });
    return {
      allowance,
      spent,
      timing,
      status: weekStatus({ timing, allowance, spent, mode, left }),
    };
  });

  return {
    allocation,
    monthSpent: allocation.spent_by_week.reduce((sum, spent) => sum + spent, 0),
    weeks: weekPacings,
  };
}

// How much of the allocation a week uses up, as far as later weeks are
// concerned. The current week counts at least its full allowance, so later
// weeks don't grow while this week's money is still being spent.
function usedUpBy({
  timing,
  allowance,
  spent,
}: {
  timing: WeekTiming;
  allowance: number;
  spent: number;
}): number {
  switch (timing) {
    case WeekTiming.Past:
      return spent;
    case WeekTiming.Current:
      return Math.max(spent, allowance);
    case WeekTiming.Future:
      return allowance;
  }
}

function weekStatus({
  timing,
  allowance,
  spent,
  mode,
  left,
}: {
  timing: WeekTiming;
  allowance: number;
  spent: number;
  mode: PacingMode;
  left: number;
}): WeekStatus {
  if (timing === WeekTiming.Future) {
    return WeekStatus.Planned;
  }
  if (spent > allowance) {
    return WeekStatus.Over;
  }
  if (mode === PacingMode.Rolling && left === 0) {
    return WeekStatus.UsedUp;
  }
  return WeekStatus.Within;
}
