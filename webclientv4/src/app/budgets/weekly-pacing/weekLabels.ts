import { WeekStatus, WeekTiming, type BudgetWeekData, type WeekPacing } from './weeklyPacing.types';

function parseIsoDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function formatShortDay(isoDate: string): string {
  return parseIsoDate(isoDate).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

// e.g. "Wed 25 Nov – Fri 27 Nov"
export function formatWeekRange(week: BudgetWeekData): string {
  return `${formatShortDay(week.start_date)} – ${formatShortDay(week.end_date)}`;
}

// Today's date as YYYY-MM-DD in local time (not UTC, which can be a day off).
export function todayIsoDate(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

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

export function describeWeek(week: WeekPacing): WeekDescription {
  switch (week.status) {
    case WeekStatus.Planned:
      return { outcome: WeekOutcome.Planned, amount: week.allowance };
    case WeekStatus.Over:
      return { outcome: WeekOutcome.Over, amount: week.spent - week.allowance };
    case WeekStatus.UsedUp:
      return { outcome: WeekOutcome.UsedUp, amount: 0 };
    default:
      return {
        outcome: week.timing === WeekTiming.Current ? WeekOutcome.Left : WeekOutcome.Under,
        amount: week.allowance - week.spent,
      };
  }
}

export const WEEK_OUTCOME_LABELS: Record<WeekOutcome, string> = {
  left: 'left',
  under: 'under',
  over: 'over',
  used_up: 'Nothing left',
  planned: 'planned',
};

// Share of the allowance spent, as a 0–100 percentage for a progress bar.
export function spentPercent(week: WeekPacing): number {
  if (week.allowance <= 0) return week.spent > 0 ? 100 : 0;
  return Math.min(100, (week.spent / week.allowance) * 100);
}
