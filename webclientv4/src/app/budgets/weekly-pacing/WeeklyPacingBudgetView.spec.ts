import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ref } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import PrimeVue from 'primevue/config';
import WeeklyPacingBudgetView from './WeeklyPacingBudgetView.vue';
import { PacingMode } from './weeklyPacing.types';
import { buildWeeklyAllocation, buildWeeklyBudget } from '../../../test/factories';
import { buildAllocationCategory } from '../../../test/factories';

const isMobile = ref(false);
vi.mock('../../shared/composables/useResponsive', () => ({
  useResponsive: () => ({ isMobile, isCompact: ref(false) }),
}));

const WEEK_OPTION = '[data-testid="week-picker-option"]';
const SUMMARY = '[data-testid="week-summary"]';
const PACING_ROW = '[data-testid="pacing-row"]';
const PACING_CARD = '[data-testid="pacing-card"]';
const STRIP_CELL = '[data-testid="week-strip-cell"]';

function createWrapper(): VueWrapper {
  return mount(WeeklyPacingBudgetView, {
    props: {
      budget: buildWeeklyBudget({
        allocations: [
          buildWeeklyAllocation(buildAllocationCategory({ id: 1, name: 'Groceries' })),
          buildWeeklyAllocation({ id: 2, name: 'Takeaway', allocation_category_id: 20 }),
        ],
      }),
      categories: [
        buildAllocationCategory({ id: 10, name: 'Food - Groceries' }),
        buildAllocationCategory({ id: 20, name: 'Food - Eating Out' }),
      ],
      mode: PacingMode.Rolling,
    },
    global: { plugins: [PrimeVue] },
  });
}

function selectedWeekLabel(wrapper: VueWrapper): string | undefined {
  return wrapper
    .findAll(WEEK_OPTION)
    .find((option) => option.attributes('aria-pressed') === 'true')
    ?.find('[data-testid="week-picker-label"]')
    .text();
}

describe('WeeklyPacingBudgetView', () => {
  beforeEach(() => {
    isMobile.value = false;
    // Tue 1 Dec 2026: week 2 of the budget.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 1, 9, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('opens on this week', () => {
    const wrapper = createWrapper();

    expect(selectedWeekLabel(wrapper)).toBe('Week 2');
    expect(wrapper.find(SUMMARY).text()).toContain('Week 2 (this week)');
  });

  it('shows the week picked in the week picker', async () => {
    const wrapper = createWrapper();

    await wrapper.findAll(WEEK_OPTION)[3].trigger('click');

    expect(selectedWeekLabel(wrapper)).toBe('Week 4');
    expect(wrapper.find(SUMMARY).text()).toContain('Week 4 ·');
  });

  it("shows the week picked from an allocation row's week strip", async () => {
    const wrapper = createWrapper();

    await wrapper.find(PACING_ROW).findAll(STRIP_CELL)[0].trigger('click');

    expect(selectedWeekLabel(wrapper)).toBe('Week 1');
  });

  it('shows a row per allocation on desktop', () => {
    const wrapper = createWrapper();

    expect(wrapper.findAll(PACING_ROW)).toHaveLength(2);
    expect(wrapper.find(PACING_CARD).exists()).toBe(false);
  });

  describe('on mobile', () => {
    beforeEach(() => {
      isMobile.value = true;
    });

    it('shows a card per allocation instead of rows', () => {
      const wrapper = createWrapper();

      expect(wrapper.findAll(PACING_CARD)).toHaveLength(2);
      expect(wrapper.find(PACING_ROW).exists()).toBe(false);
    });

    it("shows the week picked from an expanded card's week strip", async () => {
      const wrapper = createWrapper();
      const card = wrapper.find(PACING_CARD);
      await card.trigger('click');

      await card.findAll(STRIP_CELL)[0].trigger('click');

      expect(selectedWeekLabel(wrapper)).toBe('Week 1');
    });
  });
});
