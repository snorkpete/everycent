import { describe, it, expect } from 'vitest';
import { calculateWeeklyPacing, weekTiming } from './calculateWeeklyPacing';
import {
  PacingMode,
  WeekStatus,
  WeekTiming,
  type WeeklyAllocationData,
} from './weeklyPacing.types';
import { buildBudgetWeeks, buildWeeklyAllocation } from '../../../test/factories';

const weeks = buildBudgetWeeks();

// Eating-out style spend: within allowance every week under rolling.
function eatingOut(overrides: Partial<WeeklyAllocationData> = {}): WeeklyAllocationData {
  return buildWeeklyAllocation({
    name: 'Eating Out',
    spent_by_week: [0, 6450, 3820, 7240, 3100],
    ...overrides,
  });
}

function pacingFor({
  allocation = eatingOut(),
  today = '2026-12-20',
  mode = PacingMode.Rolling as PacingMode,
} = {}) {
  const [result] = calculateWeeklyPacing({ weeks, allocations: [allocation], today, mode });
  return result;
}

describe('weekTiming', () => {
  const week = weeks[2];

  it('is past when today is after the week', () => {
    expect(weekTiming(week, '2026-12-12')).toBe(WeekTiming.Past);
  });

  it('is current on the first and last day of the week', () => {
    expect(weekTiming(week, '2026-12-05')).toBe(WeekTiming.Current);
    expect(weekTiming(week, '2026-12-11')).toBe(WeekTiming.Current);
  });

  it('is future when today is before the week', () => {
    expect(weekTiming(week, '2026-12-04')).toBe(WeekTiming.Future);
  });
});

describe('calculateWeeklyPacing', () => {
  describe('rolling mode', () => {
    it("gives each week its share by days of what's left", () => {
      const pacing = pacingFor();

      expect(pacing.weeks.map((w) => w.allowance)).toEqual([3000, 7778, 8243, 10624, 12490]);
      expect(pacing.weeks.map((w) => w.status)).toEqual([
        WeekStatus.Within,
        WeekStatus.Within,
        WeekStatus.Within,
        WeekStatus.Within,
        WeekStatus.Within,
      ]);
    });

    it('shrinks later weeks after overspending and marks weeks over their allowance', () => {
      const pacing = pacingFor({
        allocation: eatingOut({ amount: 15000, spent_by_week: [2285, 4130, 3694, 5800, 0] }),
      });

      expect(pacing.weeks.map((w) => w.allowance)).toEqual([1500, 3296, 3005, 2634, 0]);
      expect(pacing.weeks.slice(0, 4).every((w) => w.status === WeekStatus.Over)).toBe(true);
    });

    it('marks a week as used up when nothing is left and nothing was spent', () => {
      const pacing = pacingFor({
        allocation: eatingOut({ amount: 15000, spent_by_week: [2285, 4130, 3694, 5800, 0] }),
      });

      expect(pacing.weeks[4]).toEqual({
        allowance: 0,
        spent: 0,
        status: WeekStatus.UsedUp,
        timing: WeekTiming.Current,
      });
    });

    it('marks a week as over when spending happens after the allocation is used up', () => {
      const pacing = pacingFor({
        allocation: eatingOut({ amount: 15000, spent_by_week: [2285, 4130, 3694, 5800, 1320] }),
      });

      expect(pacing.weeks[4].status).toBe(WeekStatus.Over);
    });

    describe('while a week is in progress', () => {
      // Groceries, 600.00. Today is Tue 8 Dec, in week 3.
      function groceries(weekThreeSpend: number) {
        return pacingFor({
          today: '2026-12-08',
          allocation: buildWeeklyAllocation({
            amount: 60000,
            spent_by_week: [9000, 20000, weekThreeSpend, 0, 0],
          }),
        });
      }

      it('plans later weeks as if this week uses its full allowance', () => {
        const pacing = groceries(6000);

        expect(pacing.weeks.map((w) => [w.allowance, w.status])).toEqual([
          [6000, WeekStatus.Over],
          [13222, WeekStatus.Over],
          [10850, WeekStatus.Within],
          [10850, WeekStatus.Planned],
          [9300, WeekStatus.Planned],
        ]);
      });

      it('plans later weeks from what was actually spent once this week goes over', () => {
        const pacing = groceries(15000);

        expect(pacing.weeks.map((w) => [w.allowance, w.status])).toEqual([
          [6000, WeekStatus.Over],
          [13222, WeekStatus.Over],
          [10850, WeekStatus.Over],
          [8615, WeekStatus.Planned],
          [7385, WeekStatus.Planned],
        ]);
      });

      it('marks the weeks past, current and future around today', () => {
        expect(groceries(6000).weeks.map((w) => w.timing)).toEqual([
          WeekTiming.Past,
          WeekTiming.Past,
          WeekTiming.Current,
          WeekTiming.Future,
          WeekTiming.Future,
        ]);
      });
    });
  });

  describe('even split mode', () => {
    it('gives each week a fixed share by days of the whole allocation', () => {
      const pacing = pacingFor({ mode: PacingMode.EvenSplit });

      expect(pacing.weeks.map((w) => w.allowance)).toEqual([3000, 7000, 7000, 7000, 6000]);
    });

    it("doesn't change later weeks after overspending", () => {
      const pacing = pacingFor({
        mode: PacingMode.EvenSplit,
        allocation: eatingOut({ amount: 15000, spent_by_week: [2285, 4130, 3694, 5800, 0] }),
      });

      expect(pacing.weeks.map((w) => w.allowance)).toEqual([1500, 3500, 3500, 3500, 3000]);
      expect(pacing.weeks[4].status).toBe(WeekStatus.Within);
    });
  });

  it('treats every week as planned before the budget starts', () => {
    const pacing = pacingFor({ today: '2026-11-20' });

    expect(pacing.weeks.every((w) => w.status === WeekStatus.Planned)).toBe(true);
  });

  it('treats every week as past after the budget ends', () => {
    const pacing = pacingFor({ today: '2026-12-30' });

    expect(pacing.weeks.every((w) => w.timing === WeekTiming.Past)).toBe(true);
  });

  it("totals the month's spend", () => {
    expect(pacingFor().monthSpent).toBe(20610);
  });

  it('keeps the allocation alongside its pacing, one result per allocation', () => {
    const groceries = eatingOut({ id: 2, name: 'Groceries' });
    const results = calculateWeeklyPacing({
      weeks,
      allocations: [eatingOut(), groceries],
      today: '2026-12-20',
      mode: PacingMode.Rolling,
    });

    expect(results.map((r) => r.allocation)).toEqual([eatingOut(), groceries]);
  });
});
