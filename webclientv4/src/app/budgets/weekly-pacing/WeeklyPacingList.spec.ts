import { describe, it, expect } from 'vitest';
import { ref } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import PrimeVue from 'primevue/config';
import WeeklyPacingList from './WeeklyPacingList.vue';
import { useWeeklyPacing, type PacingGroup } from './useWeeklyPacing';
import { PacingMode } from './weeklyPacing.types';
import { buildWeeklyAllocation, buildWeeklyBudget } from '../../../test/factories';

const GROUP = '[data-testid="pacing-group"]';
const GROUP_TOTALS = '[data-testid="pacing-group-totals"]';
const ROW = '[data-testid="pacing-row"]';
const ROW_NAME = '[data-testid="pacing-row-name"]';
const ROW_MONTH = '[data-testid="pacing-row-month"]';
const HEADLINE = '[data-testid="week-result-headline"]';
const STRIP_CELL = '[data-testid="week-strip-cell"]';

function buildGroups(): PacingGroup[] {
  const { groups } = useWeeklyPacing({
    budget: ref(
      buildWeeklyBudget({
        allocations: [
          buildWeeklyAllocation({ id: 1, name: 'Groceries', spent_by_week: [1000, 5000, 0, 0, 0] }),
          buildWeeklyAllocation({ id: 2, name: 'Takeaway', allocation_category_id: 20 }),
        ],
      }),
    ),
    categories: ref([
      { id: 10, name: 'Food - Groceries' },
      { id: 20, name: 'Food - Eating Out' },
    ]),
    mode: ref(PacingMode.EvenSplit),
    today: ref('2026-12-01'),
  });
  return groups.value;
}

function createWrapper(selectedWeekIndex = 1): VueWrapper {
  return mount(WeeklyPacingList, {
    props: { groups: buildGroups(), selectedWeekIndex },
    global: { plugins: [PrimeVue] },
  });
}

describe('WeeklyPacingList', () => {
  it('shows a section per category with its rows', () => {
    const wrapper = createWrapper();

    const groups = wrapper.findAll(GROUP);
    expect(groups.map((g) => g.find('h2').text())).toEqual([
      'Food - Groceries',
      'Food - Eating Out',
    ]);
    expect(groups[0].findAll(ROW_NAME).map((n) => n.text())).toEqual(['Groceries']);
  });

  it("totals each category's spend and allowance for the selected week", () => {
    const wrapper = createWrapper();

    expect(wrapper.find(GROUP_TOTALS).text()).toBe('50.00 spent of 70.00');
  });

  it("shows each allocation's month spend and the selected week's result", () => {
    const row = createWrapper().find(ROW);

    expect(row.find(ROW_MONTH).text()).toBe('Month: 60.00 of 300.00');
    expect(row.find(HEADLINE).text()).toBe('20.00 left');
  });

  it('follows the selected week', () => {
    const row = createWrapper(0).find(ROW);

    expect(row.find(HEADLINE).text()).toBe('20.00 under');
  });

  it('passes week choices from the strip up as selectWeek', async () => {
    const wrapper = createWrapper();

    await wrapper.find(ROW).findAll(STRIP_CELL)[3].trigger('click');

    expect(wrapper.emitted('selectWeek')).toEqual([[3]]);
  });
});
