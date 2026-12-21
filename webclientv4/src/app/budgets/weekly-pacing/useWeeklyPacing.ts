import { computed, type Ref } from 'vue';
import { calculateWeeklyPacing, weekTiming } from './calculateWeeklyPacing';
import { formatWeekRange } from './weekLabels';
import {
  WeekStatus,
  WeekTiming,
  type AllocationPacing,
  type PacingMode,
  type WeeklyBudgetData,
} from './weeklyPacing.types';
import type { AllocationCategoryData } from '../../allocation-categories/allocationCategory.types';

export interface WeekOption {
  index: number;
  label: string;
  dateRange: string;
  timing: WeekTiming;
  // How many allocations went over their allowance in this week.
  overCount: number;
}

export interface PacingGroup {
  categoryId: number;
  categoryName: string;
  rows: AllocationPacing[];
}

export interface WeekTotals {
  allowance: number;
  spent: number;
  overCount: number;
}

export interface UseWeeklyPacingOptions {
  budget: Ref<WeeklyBudgetData | null>;
  categories: Ref<AllocationCategoryData[]>;
  mode: Ref<PacingMode>;
  // ISO date (YYYY-MM-DD).
  today: Ref<string>;
}

export function totalsForWeek(rows: AllocationPacing[], weekIndex: number): WeekTotals {
  return rows.reduce<WeekTotals>(
    (totals, row) => {
      const week = row.weeks[weekIndex];
      return {
        allowance: totals.allowance + week.allowance,
        spent: totals.spent + week.spent,
        overCount: totals.overCount + (week.status === WeekStatus.Over ? 1 : 0),
      };
    },
    { allowance: 0, spent: 0, overCount: 0 },
  );
}

export function useWeeklyPacing({ budget, categories, mode, today }: UseWeeklyPacingOptions) {
  const weeks = computed(() => budget.value?.weeks ?? []);

  const pacing = computed<AllocationPacing[]>(() =>
    calculateWeeklyPacing({
      weeks: weeks.value,
      allocations: budget.value?.allocations ?? [],
      today: today.value,
      mode: mode.value,
    }),
  );

  // The week containing today; the last week once the budget has ended, the
  // first before it starts.
  const currentWeekIndex = computed(() => {
    const timings = weeks.value.map((week) => weekTiming(week, today.value));
    const current = timings.indexOf(WeekTiming.Current);
    if (current >= 0) return current;
    if (timings.length > 0 && timings.every((timing) => timing === WeekTiming.Past)) {
      return timings.length - 1;
    }
    return 0;
  });

  const weekOptions = computed<WeekOption[]>(() =>
    weeks.value.map((week, index) => ({
      index,
      label: `Week ${index + 1}`,
      dateRange: formatWeekRange(week),
      timing: weekTiming(week, today.value),
      overCount: totalsForWeek(pacing.value, index).overCount,
    })),
  );

  // Grouped in the allocation categories' order (every allocation has one).
  const groups = computed<PacingGroup[]>(() =>
    categories.value
      .map((category) => ({
        categoryId: category.id ?? 0,
        categoryName: category.name ?? '',
        rows: pacing.value.filter((row) => row.allocation.allocation_category_id === category.id),
      }))
      .filter((group) => group.rows.length > 0),
  );

  return { pacing, currentWeekIndex, weekOptions, groups };
}
