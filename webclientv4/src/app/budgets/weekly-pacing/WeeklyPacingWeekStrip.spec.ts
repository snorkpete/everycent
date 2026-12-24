import { describe, it, expect } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import PrimeVue from 'primevue/config';
import WeeklyPacingWeekStrip from './WeeklyPacingWeekStrip.vue';
import { WeekStatus, WeekTiming } from './weeklyPacing.types';
import { buildWeekPacing } from '../../../test/factories';
import { getTooltipValue } from '../../../test/tooltip-helper';

const CELL = '[data-testid="week-strip-cell"]';

const weeks = [
  buildWeekPacing(),
  buildWeekPacing({ spent: 12500, status: WeekStatus.Over }),
  buildWeekPacing({
    allowance: 0,
    spent: 0,
    status: WeekStatus.UsedUp,
    timing: WeekTiming.Current,
  }),
  buildWeekPacing({ spent: 0, status: WeekStatus.Planned, timing: WeekTiming.Future }),
];

function createWrapper(selectedIndex = 2): VueWrapper {
  return mount(WeeklyPacingWeekStrip, {
    props: { weeks, selectedIndex },
    global: { plugins: [PrimeVue] },
  });
}

describe('WeeklyPacingWeekStrip', () => {
  it('shows one cell per week, labelled W1, W2…', () => {
    const wrapper = createWrapper();

    expect(wrapper.findAll(CELL).map((c) => c.text())).toEqual(['W1', 'W2', 'W3', 'W4']);
  });

  it("colours each cell by the week's status and marks the current week", () => {
    const cells = createWrapper().findAll(CELL);

    expect(cells[0].classes()).toContain('week-strip__cell--within');
    expect(cells[1].classes()).toContain('week-strip__cell--over');
    expect(cells[2].classes()).toEqual(
      expect.arrayContaining(['week-strip__cell--used_up', 'week-strip__cell--current']),
    );
    expect(cells[3].classes()).toContain('week-strip__cell--planned');
  });

  it('marks the selected week as pressed', () => {
    const cells = createWrapper(1).findAll(CELL);

    expect(cells[1].attributes('aria-pressed')).toBe('true');
    expect(cells[0].attributes('aria-pressed')).toBe('false');
  });

  it("describes each week's spend, or its plan, in a tooltip", () => {
    const cells = createWrapper().findAll(CELL);

    expect(getTooltipValue(cells[1])).toBe('Week 2: 125.00 spent of 100.00');
    expect(getTooltipValue(cells[3])).toBe('Week 4: 100.00 planned');
    expect(cells[3].attributes('aria-label')).toBe('Week 4: 100.00 planned');
  });

  it('emits the week index when a cell is clicked', async () => {
    const wrapper = createWrapper();

    await wrapper.findAll(CELL)[3].trigger('click');

    expect(wrapper.emitted('select')).toEqual([[3]]);
  });
});
