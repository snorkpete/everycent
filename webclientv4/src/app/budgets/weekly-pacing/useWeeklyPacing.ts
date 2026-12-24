import { computed } from 'vue';
import { calculateWeeklyPacing } from './calculateWeeklyPacing';
import { buildWeekOptions, findCurrentWeekIndex, groupByCategory } from './weeklyPacingSelectors';
import type { UseWeeklyPacingOptions } from './weeklyPacing.types';

// Wires the pure pacing functions to reactive inputs: everything recalculates
// when the budget, categories, mode or today's date change.
export function useWeeklyPacing({ budget, categories, mode, today }: UseWeeklyPacingOptions) {
  const pacing = computed(() =>
    calculateWeeklyPacing({
      weeks: budget.value.weeks,
      allocations: budget.value.allocations,
      today: today.value,
      mode: mode.value,
    }),
  );
  const currentWeekIndex = computed(() => findCurrentWeekIndex(budget.value.weeks, today.value));
  const weekOptions = computed(() =>
    buildWeekOptions(budget.value.weeks, pacing.value, today.value),
  );
  const groups = computed(() => groupByCategory(pacing.value, categories.value));

  return { pacing, currentWeekIndex, weekOptions, groups };
}
