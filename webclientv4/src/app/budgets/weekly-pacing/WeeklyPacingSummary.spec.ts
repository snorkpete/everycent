import { describe, it, expect } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import PrimeVue from 'primevue/config';
import WeeklyPacingSummary from './WeeklyPacingSummary.vue';
import { WeekTiming, type WeekTotals } from './weeklyPacing.types';

function createWrapper(timing: WeekTiming, totals: Partial<WeekTotals> = {}): VueWrapper {
  return mount(WeeklyPacingSummary, {
    props: {
      week: {
        index: 2,
        label: 'Week 3',
        dateRange: 'Sat 5 Dec – Fri 11 Dec',
        timing,
        overCount: 0,
      },
      totals: { allowance: 10000, spent: 4000, overCount: 0, ...totals },
    },
    global: { plugins: [PrimeVue] },
  });
}

function headline(wrapper: VueWrapper): string {
  return wrapper.find('.week-summary__headline').text();
}

describe('WeeklyPacingSummary', () => {
  it("shows what's left this week", () => {
    const wrapper = createWrapper(WeekTiming.Current);

    expect(wrapper.text()).toContain('Week 3 (this week) · weekly allocations');
    expect(headline(wrapper)).toBe('60.00 left');
  });

  it('shows how far under a past week finished', () => {
    const wrapper = createWrapper(WeekTiming.Past);

    expect(wrapper.text()).toContain('Week 3 · weekly allocations');
    expect(headline(wrapper)).toBe('60.00 under');
  });

  it('shows how far over a week went', () => {
    expect(headline(createWrapper(WeekTiming.Past, { spent: 12500 }))).toBe('25.00 over');
  });

  it("shows a future week's planned allowance", () => {
    expect(headline(createWrapper(WeekTiming.Future, { spent: 0 }))).toBe('100.00 planned');
  });

  it('shows the allowance, spend and how many allocations went over', () => {
    const wrapper = createWrapper(WeekTiming.Past, { overCount: 2 });

    expect(wrapper.text()).toContain('Allowance100.00');
    expect(wrapper.text()).toContain('Spent40.00');
    expect(wrapper.find('[data-testid="week-summary-over-count"]').text()).toBe('2');
  });
});
