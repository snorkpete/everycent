import { describe, it, expect } from 'vitest';
import {
  describeWeek,
  formatWeekRange,
  spentPercent,
  todayIsoDate,
  WeekOutcome,
} from './weekLabels';
import { WeekStatus, WeekTiming } from './weeklyPacing.types';
import { buildWeekPacing } from '../../../test/factories';

describe('formatWeekRange', () => {
  it('shows the weekday, day and month at each end', () => {
    expect(formatWeekRange({ start_date: '2026-11-25', end_date: '2026-11-27', days: 3 })).toBe(
      'Wed 25 Nov – Fri 27 Nov',
    );
  });
});

describe('todayIsoDate', () => {
  it('formats the local date with zero-padded month and day', () => {
    expect(todayIsoDate(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });

  it('defaults to now', () => {
    expect(todayIsoDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('describeWeek', () => {
  it("shows what's left in the current week", () => {
    expect(describeWeek(buildWeekPacing({ timing: WeekTiming.Current }))).toEqual({
      outcome: WeekOutcome.Left,
      amount: 6000,
    });
  });

  it('shows how far under a past week finished', () => {
    expect(describeWeek(buildWeekPacing())).toEqual({ outcome: WeekOutcome.Under, amount: 6000 });
  });

  it('shows how far over a week went', () => {
    expect(describeWeek(buildWeekPacing({ spent: 12500, status: WeekStatus.Over }))).toEqual({
      outcome: WeekOutcome.Over,
      amount: 2500,
    });
  });

  it('shows nothing left when the allocation is used up', () => {
    expect(
      describeWeek(buildWeekPacing({ allowance: 0, spent: 0, status: WeekStatus.UsedUp })),
    ).toEqual({ outcome: WeekOutcome.UsedUp, amount: 0 });
  });

  it('shows the planned allowance for a future week', () => {
    expect(
      describeWeek(
        buildWeekPacing({ spent: 0, status: WeekStatus.Planned, timing: WeekTiming.Future }),
      ),
    ).toEqual({ outcome: WeekOutcome.Planned, amount: 10000 });
  });
});

describe('spentPercent', () => {
  it('is the share of the allowance spent', () => {
    expect(spentPercent(buildWeekPacing())).toBe(40);
  });

  it('caps at 100 when over', () => {
    expect(spentPercent(buildWeekPacing({ spent: 15000 }))).toBe(100);
  });

  it('is full when there is spending against no allowance', () => {
    expect(spentPercent(buildWeekPacing({ allowance: 0, spent: 500 }))).toBe(100);
  });

  it('is empty when there is no allowance and no spending', () => {
    expect(spentPercent(buildWeekPacing({ allowance: 0, spent: 0 }))).toBe(0);
  });
});
