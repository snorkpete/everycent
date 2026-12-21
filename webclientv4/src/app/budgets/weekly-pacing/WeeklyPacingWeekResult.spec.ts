import { describe, it, expect } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import PrimeVue from 'primevue/config';
import WeeklyPacingWeekResult from './WeeklyPacingWeekResult.vue';
import { WeekStatus, WeekTiming, type WeekPacing } from './weeklyPacing.types';
import { buildWeekPacing } from '../../../test/factories';

const RESULT = '[data-testid="week-result"]';
const HEADLINE = '[data-testid="week-result-headline"]';
const DETAIL = '[data-testid="week-result-detail"]';

function createWrapper(week: WeekPacing): VueWrapper {
  return mount(WeeklyPacingWeekResult, {
    props: { week },
    global: { plugins: [PrimeVue] },
  });
}

describe('WeeklyPacingWeekResult', () => {
  it("shows what's left this week and how much has been spent", () => {
    const wrapper = createWrapper(buildWeekPacing({ timing: WeekTiming.Current }));

    expect(wrapper.find(HEADLINE).text()).toBe('60.00 left');
    expect(wrapper.find(DETAIL).text()).toBe('40.00 spent of 100.00');
  });

  it('shows how far over the allowance a week went', () => {
    const wrapper = createWrapper(buildWeekPacing({ spent: 12500, status: WeekStatus.Over }));

    expect(wrapper.find(HEADLINE).text()).toBe('25.00 over');
    expect(wrapper.find(RESULT).classes()).toContain('week-result--over');
  });

  it('shows nothing left once the allocation is used up', () => {
    const wrapper = createWrapper(
      buildWeekPacing({ allowance: 0, spent: 0, status: WeekStatus.UsedUp }),
    );

    expect(wrapper.find(HEADLINE).text()).toBe('Nothing left');
    expect(wrapper.find(DETAIL).text()).toBe('Allocation used up in earlier weeks');
  });

  it('shows the plan for a future week', () => {
    const wrapper = createWrapper(
      buildWeekPacing({ spent: 0, status: WeekStatus.Planned, timing: WeekTiming.Future }),
    );

    expect(wrapper.find(HEADLINE).text()).toBe('100.00 planned');
    expect(wrapper.find(DETAIL).text()).toBe('If you stay on plan');
  });

  it('fills the bar by the share of the allowance spent', () => {
    const wrapper = createWrapper(buildWeekPacing());

    expect(wrapper.find('.week-result__fill').attributes('style')).toContain('width: 40%');
  });
});
