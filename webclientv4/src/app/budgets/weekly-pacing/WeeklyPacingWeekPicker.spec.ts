import { describe, it, expect, vi, beforeEach } from 'vitest';
import { nextTick } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import PrimeVue from 'primevue/config';
import WeeklyPacingWeekPicker from './WeeklyPacingWeekPicker.vue';
import { WeekTiming } from './weeklyPacing.types';
import type { WeekOption } from './weeklyPacing.types';

const OPTION = '[data-testid="week-picker-option"]';
const TAG = '[data-testid="week-picker-tag"]';

const options: WeekOption[] = [
  {
    index: 0,
    label: 'Week 1',
    dateRange: 'Wed 25 Nov – Fri 27 Nov',
    timing: WeekTiming.Past,
    overCount: 0,
  },
  {
    index: 1,
    label: 'Week 2',
    dateRange: 'Sat 28 Nov – Fri 4 Dec',
    timing: WeekTiming.Past,
    overCount: 2,
  },
  {
    index: 2,
    label: 'Week 3',
    dateRange: 'Sat 5 Dec – Fri 11 Dec',
    timing: WeekTiming.Current,
    overCount: 1,
  },
  {
    index: 3,
    label: 'Week 4',
    dateRange: 'Sat 12 Dec – Fri 18 Dec',
    timing: WeekTiming.Future,
    overCount: 0,
  },
];

function createWrapper(selectedIndex = 2): VueWrapper {
  return mount(WeeklyPacingWeekPicker, {
    props: { options, selectedIndex },
    global: { plugins: [PrimeVue] },
  });
}

describe('WeeklyPacingWeekPicker', () => {
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    scrollIntoView.mockClear();
    // jsdom doesn't implement scrollIntoView.
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  it('scrolls the selected week into view, and again when the selection changes', async () => {
    const wrapper = createWrapper();
    await nextTick();
    await nextTick();
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(wrapper.findAll(OPTION)[2].element);

    await wrapper.setProps({ selectedIndex: 0 });
    await nextTick();

    expect(scrollIntoView).toHaveBeenCalledTimes(2);
    expect(scrollIntoView.mock.contexts[1]).toBe(wrapper.findAll(OPTION)[0].element);
  });

  it('shows each week with its date range', () => {
    const first = createWrapper().findAll(OPTION)[0];

    expect(first.text()).toContain('Week 1');
    expect(first.text()).toContain('Wed 25 Nov – Fri 27 Nov');
  });

  it('tags past weeks as on track or with how many went over, and labels this week and planned weeks', () => {
    const tags = createWrapper().findAll(TAG);

    expect(tags.map((t) => t.text())).toEqual(['On track', '2 over', 'This week', 'Planned']);
    expect(tags[1].classes()).toContain('week-picker__tag--over');
    expect(tags[2].classes()).toContain('week-picker__tag--current');
    expect(tags[3].classes()).toEqual(['week-picker__tag']);
  });

  it('marks the selected week', () => {
    const optionsShown = createWrapper(1).findAll(OPTION);

    expect(optionsShown[1].attributes('aria-pressed')).toBe('true');
    expect(optionsShown[1].classes()).toContain('week-picker__option--selected');
    expect(optionsShown[2].attributes('aria-pressed')).toBe('false');
  });

  it('emits the week index when a week is chosen', async () => {
    const wrapper = createWrapper();

    await wrapper.findAll(OPTION)[0].trigger('click');

    expect(wrapper.emitted('select')).toEqual([[0]]);
  });
});
