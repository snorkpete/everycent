import { weekTiming } from './calculateWeeklyPacing';
import { formatWeekRange } from './weekLabels';
import {
  WeekStatus,
  type AllocationPacing,
  type BudgetWeekData,
  type PacingGroup,
  type WeekOption,
  type WeekTotals,
} from './weeklyPacing.types';
import type { AllocationCategoryData } from '../../allocation-categories/allocationCategory.types';

// The week the page opens on: the first week that hasn't ended yet. That's
// this week while the budget runs, the first week before it starts, and the
// last week once it's over.
export function findCurrentWeekIndex(weeks: BudgetWeekData[], today: string): number {
  const index = weeks.findIndex((week) => today <= week.end_date);
  if (index === -1) {
    return Math.max(weeks.length - 1, 0);
  }
  return index;
}

export function buildWeekOptions(
  weeks: BudgetWeekData[],
  pacing: AllocationPacing[],
  today: string,
): WeekOption[] {
  return weeks.map((week, index) => ({
    index,
    label: `Week ${index + 1}`,
    dateRange: formatWeekRange(week),
    timing: weekTiming(week, today),
    overCount: totalsForWeek(pacing, index).overCount,
  }));
}

// Rows grouped by allocation category, in the categories' order, skipping
// categories with no weekly allocations.
export function groupByCategory(
  pacing: AllocationPacing[],
  categories: AllocationCategoryData[],
): PacingGroup[] {
  return categories
    .map((category) => ({
      categoryId: category.id ?? 0,
      categoryName: category.name ?? '',
      rows: pacing.filter((row) => row.allocation.allocation_category_id === category.id),
    }))
    .filter((group) => group.rows.length > 0);
}

export function totalsForWeek(rows: AllocationPacing[], weekIndex: number): WeekTotals {
  const weeks = rows.map((row) => row.weeks[weekIndex]);
  return {
    allowance: weeks.reduce((sum, week) => sum + week.allowance, 0),
    spent: weeks.reduce((sum, week) => sum + week.spent, 0),
    overCount: weeks.filter((week) => week.status === WeekStatus.Over).length,
  };
}
