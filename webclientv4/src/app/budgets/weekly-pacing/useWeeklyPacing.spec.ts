import { describe, it, expect } from 'vitest';
import { ref } from 'vue';
import { useWeeklyPacing } from './useWeeklyPacing';
import { PacingMode } from './weeklyPacing.types';
import { buildWeeklyAllocation, buildWeeklyBudget } from '../../../test/factories';
import { buildAllocationCategory } from '../../../test/factories';

// The calculations themselves are tested in calculateWeeklyPacing.spec.ts and
// weeklyPacingSelectors.spec.ts; these tests check the wiring stays reactive.
function setup() {
  const budget = ref(
    buildWeeklyBudget({
      allocations: [buildWeeklyAllocation({ spent_by_week: [9000, 0, 0, 0, 0] })],
    }),
  );
  const mode = ref<PacingMode>(PacingMode.Rolling);
  const today = ref('2026-12-20');
  const categories = ref([buildAllocationCategory({ id: 10, name: 'Food' })]);
  const result = useWeeklyPacing({ budget, categories, mode, today });
  return { ...result, budget, mode, today, categories };
}

describe('useWeeklyPacing', () => {
  it('recalculates allowances when the mode changes', () => {
    const { pacing, mode } = setup();
    expect(pacing.value[0].weeks[1].allowance).toBe(5444);

    mode.value = PacingMode.EvenSplit;

    expect(pacing.value[0].weeks[1].allowance).toBe(7000);
  });

  it('moves the current week when today changes', () => {
    const { currentWeekIndex, today } = setup();
    expect(currentWeekIndex.value).toBe(4);

    today.value = '2026-12-08';

    expect(currentWeekIndex.value).toBe(2);
  });

  it('builds a week option for each week', () => {
    expect(setup().weekOptions.value.map((option) => option.label)).toEqual([
      'Week 1',
      'Week 2',
      'Week 3',
      'Week 4',
      'Week 5',
    ]);
  });

  it('regroups rows when the categories load', () => {
    const { groups, categories } = setup();
    categories.value = [buildAllocationCategory({ id: 99, name: 'Other' })];

    expect(groups.value).toEqual([]);
  });
});
