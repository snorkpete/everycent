import { describe, it, expect } from 'vitest';
import { ref } from 'vue';
import { totalsForWeek, useWeeklyPacing } from './useWeeklyPacing';
import {
  PacingMode,
  WeekTiming,
  type WeeklyAllocationData,
  type WeeklyBudgetData,
} from './weeklyPacing.types';
import { buildWeeklyAllocation, buildWeeklyBudget } from '../../../test/factories';
import type { AllocationCategoryData } from '../../allocation-categories/allocationCategory.types';

function buildBudgetWith(allocations: WeeklyAllocationData[]): WeeklyBudgetData {
  return buildWeeklyBudget({ allocations });
}

function setup({
  budget = buildBudgetWith([buildWeeklyAllocation()]) as WeeklyBudgetData | null,
  categories = [{ id: 10, name: 'Food' }] as AllocationCategoryData[],
  mode = PacingMode.Rolling as PacingMode,
  today = '2026-12-20',
} = {}) {
  const budgetRef = ref(budget);
  const modeRef = ref(mode);
  const todayRef = ref(today);
  const result = useWeeklyPacing({
    budget: budgetRef,
    categories: ref(categories),
    mode: modeRef,
    today: todayRef,
  });
  return { ...result, budgetRef, modeRef, todayRef };
}

describe('useWeeklyPacing', () => {
  describe('currentWeekIndex', () => {
    it('is the week containing today', () => {
      expect(setup({ today: '2026-12-08' }).currentWeekIndex.value).toBe(2);
    });

    it('is the last week once the budget has ended', () => {
      expect(setup({ today: '2027-01-02' }).currentWeekIndex.value).toBe(4);
    });

    it('is the first week before the budget starts', () => {
      expect(setup({ today: '2026-11-01' }).currentWeekIndex.value).toBe(0);
    });

    it('is the first week when there is no budget', () => {
      expect(setup({ budget: null }).currentWeekIndex.value).toBe(0);
    });
  });

  describe('weekOptions', () => {
    it('labels each week with its number, date range and timing', () => {
      const { weekOptions } = setup();

      expect(weekOptions.value[0]).toEqual({
        index: 0,
        label: 'Week 1',
        dateRange: 'Wed 25 Nov – Fri 27 Nov',
        timing: WeekTiming.Past,
        overCount: 0,
      });
      expect(weekOptions.value[4].timing).toBe(WeekTiming.Current);
    });

    it('counts the allocations that went over in each week', () => {
      const { weekOptions } = setup({
        budget: buildBudgetWith([
          buildWeeklyAllocation({ spent_by_week: [9000, 0, 0, 0, 0] }),
          buildWeeklyAllocation({ id: 2, spent_by_week: [9000, 0, 0, 0, 0] }),
        ]),
      });

      expect(weekOptions.value.map((w) => w.overCount)).toEqual([2, 0, 0, 0, 0]);
    });
  });

  describe('groups', () => {
    it('groups allocations in category order and skips empty categories', () => {
      const { groups } = setup({
        budget: buildBudgetWith([
          buildWeeklyAllocation({ id: 1, name: 'Groceries', allocation_category_id: 20 }),
          buildWeeklyAllocation({ id: 2, name: 'Takeaway', allocation_category_id: 10 }),
        ]),
        categories: [
          { id: 10, name: 'Eating Out' },
          { id: 30, name: 'Housing' },
          { id: 20, name: 'Groceries' },
        ],
      });

      expect(groups.value.map((g) => g.categoryName)).toEqual(['Eating Out', 'Groceries']);
      expect(groups.value[0].rows.map((r) => r.allocation.name)).toEqual(['Takeaway']);
    });
  });

  it('recalculates when the mode changes', () => {
    const { pacing, modeRef } = setup({
      budget: buildBudgetWith([buildWeeklyAllocation({ spent_by_week: [9000, 0, 0, 0, 0] })]),
    });
    expect(pacing.value[0].weeks[1].allowance).toBe(5444);

    modeRef.value = PacingMode.EvenSplit;

    expect(pacing.value[0].weeks[1].allowance).toBe(7000);
  });

  it('has no pacing rows when there is no budget', () => {
    expect(setup({ budget: null }).pacing.value).toEqual([]);
  });
});

describe('totalsForWeek', () => {
  it("sums one week's allowance, spend and overspends across rows", () => {
    const { pacing } = setup({
      budget: buildBudgetWith([
        buildWeeklyAllocation({ spent_by_week: [9000, 0, 0, 0, 0] }),
        buildWeeklyAllocation({ id: 2, spent_by_week: [1000, 0, 0, 0, 0] }),
      ]),
    });

    expect(totalsForWeek(pacing.value, 0)).toEqual({ allowance: 6000, spent: 10000, overCount: 1 });
  });
});
