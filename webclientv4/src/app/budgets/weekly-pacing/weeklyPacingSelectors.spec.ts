import { describe, it, expect } from 'vitest';
import { calculateWeeklyPacing } from './calculateWeeklyPacing';
import {
  buildWeekOptions,
  findCurrentWeekIndex,
  groupByCategory,
  totalsForWeek,
} from './weeklyPacingSelectors';
import { PacingMode, WeekTiming, type WeeklyAllocationData } from './weeklyPacing.types';
import { buildBudgetWeeks, buildWeeklyAllocation } from '../../../test/factories';
import { buildAllocationCategory } from '../../../test/factories';

// Weeks of the test budget: Wed 25 Nov – Thu 24 Dec 2026, Saturday to Friday.
const weeks = buildBudgetWeeks();

function pace(allocations: WeeklyAllocationData[], today = '2026-12-20') {
  return calculateWeeklyPacing({ weeks, allocations, today, mode: PacingMode.Rolling });
}

// An allocation that spent `amount` in week 1 and nothing after.
function spentInWeekOne(amount: number, id = 1) {
  return buildWeeklyAllocation({ id, spent_by_week: [amount, 0, 0, 0, 0] });
}

describe('findCurrentWeekIndex', () => {
  it('is the week containing today', () => {
    expect(findCurrentWeekIndex(weeks, '2026-12-08')).toBe(2);
  });

  it('is the first week before the budget starts', () => {
    expect(findCurrentWeekIndex(weeks, '2026-11-01')).toBe(0);
  });

  it('is the last week once the budget has ended', () => {
    expect(findCurrentWeekIndex(weeks, '2027-01-02')).toBe(4);
  });

  it('is 0 when there are no weeks', () => {
    expect(findCurrentWeekIndex([], '2026-12-08')).toBe(0);
  });
});

describe('buildWeekOptions', () => {
  it('labels each week with its number, date range and timing', () => {
    const options = buildWeekOptions(weeks, pace([buildWeeklyAllocation()]), '2026-12-20');

    expect(options[0]).toEqual({
      index: 0,
      label: 'Week 1',
      dateRange: 'Wed 25 Nov – Fri 27 Nov',
      timing: WeekTiming.Past,
      overCount: 0,
    });
    expect(options[4].timing).toBe(WeekTiming.Current);
  });

  it('counts the allocations that went over in each week', () => {
    const pacing = pace([spentInWeekOne(9000, 1), spentInWeekOne(9000, 2)]);

    const options = buildWeekOptions(weeks, pacing, '2026-12-20');

    expect(options.map((option) => option.overCount)).toEqual([2, 0, 0, 0, 0]);
  });
});

describe('groupByCategory', () => {
  it('follows the categories’ order and skips categories with no rows', () => {
    const pacing = pace([
      buildWeeklyAllocation({ id: 1, name: 'Groceries', allocation_category_id: 20 }),
      buildWeeklyAllocation({ id: 2, name: 'Takeaway', allocation_category_id: 10 }),
    ]);
    const categories = [
      buildAllocationCategory({ id: 10, name: 'Eating Out' }),
      buildAllocationCategory({ id: 30, name: 'Housing' }),
      buildAllocationCategory({ id: 20, name: 'Groceries' }),
    ];

    const groups = groupByCategory(pacing, categories);

    expect(groups.map((group) => group.categoryName)).toEqual(['Eating Out', 'Groceries']);
    expect(groups[0].rows.map((row) => row.allocation.name)).toEqual(['Takeaway']);
  });
});

describe('totalsForWeek', () => {
  it("adds up one week's allowance, spend and overspends across rows", () => {
    const pacing = pace([spentInWeekOne(9000, 1), spentInWeekOne(1000, 2)]);

    expect(totalsForWeek(pacing, 0)).toEqual({ allowance: 6000, spent: 10000, overCount: 1 });
  });
});
