import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { nextTick, ref } from 'vue';
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils';
import { setActivePinia, createPinia, type Pinia } from 'pinia';
import PrimeVue from 'primevue/config';
import WeeklyPacingPage from './WeeklyPacingPage.vue';
import { useHeadingStore } from '../../toolbar/headingStore';
import { buildApiGatewayMock } from '../../../test/buildApiGatewayMock';
import { buildWeeklyAllocation, buildWeeklyBudget } from '../../../test/factories';

vi.mock('../../../api/api-gateway', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn(), patch: vi.fn() },
}));

const isMobile = ref(false);
vi.mock('../../shared/composables/useResponsive', () => ({
  useResponsive: () => ({ isMobile, isCompact: ref(false) }),
}));

const mockNotifyError = vi.fn();
vi.mock('../../notifications/useNotifications', () => ({
  useNotifications: () => ({ error: mockNotifyError, success: vi.fn(), info: vi.fn() }),
}));

const BACK_LINK = '[data-testid="back-to-budget-link"]';
const STATUS = '[data-testid="status-message"]';
const EMPTY_STATE = '[data-testid="empty-state"]';
const EXPLAINER = '[data-testid="mode-explainer"]';
const SUMMARY = '[data-testid="week-summary"]';
const OVER_COUNT = '[data-testid="week-summary-over-count"]';
const WEEK_OPTION = '[data-testid="week-picker-option"]';
const MODE_TOGGLE = '[data-testid="pacing-mode-toggle"]';
const PACING_ROW = '[data-testid="pacing-row"]';
const PACING_CARD = '[data-testid="pacing-card"]';

const mockApiGateway = buildApiGatewayMock();

const weeklyBudget = buildWeeklyBudget({
  allocations: [
    buildWeeklyAllocation({ id: 1, name: 'Groceries', spent_by_week: [1000, 5000, 0, 0, 0] }),
    buildWeeklyAllocation({
      id: 2,
      name: 'Takeaway',
      amount: 15000,
      allocation_category_id: 20,
      spent_by_week: [4000, 2000, 0, 0, 0],
    }),
  ],
});

let pinia: Pinia;

function createWrapper(): VueWrapper {
  return mount(WeeklyPacingPage, { global: { plugins: [PrimeVue, pinia] } });
}

async function createLoadedWrapper(): Promise<VueWrapper> {
  const wrapper = createWrapper();
  await flushPromises();
  return wrapper;
}

async function chooseMode(wrapper: VueWrapper, label: string) {
  const button = wrapper
    .find(MODE_TOGGLE)
    .findAll('button')
    .find((b) => b.text() === label);
  await button?.trigger('click');
}

describe('WeeklyPacingPage', () => {
  beforeEach(() => {
    pinia = createPinia();
    setActivePinia(pinia);
    vi.clearAllMocks();
    isMobile.value = false;
    // Tue 1 Dec 2026: week 2 of the budget.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 1, 9, 0));
    mockApiGateway.reset();
    mockApiGateway.get('/budgets/weekly', weeklyBudget);
    mockApiGateway.get('/allocation_categories', [
      { id: 10, name: 'Food - Groceries' },
      { id: 20, name: 'Food - Eating Out' },
    ]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("sets the heading to the budget's name once loaded", async () => {
    await createLoadedWrapper();

    expect(useHeadingStore().heading).toBe('Weekly Pacing: Nov 25 - Dec 24, 2026');
  });

  it('links back to the budget', async () => {
    const wrapper = await createLoadedWrapper();

    expect(wrapper.find(BACK_LINK).attributes('href')).toBe('#/budgets/7');
  });

  it('links back to the current budget while the budget is loading', async () => {
    const wrapper = createWrapper();
    await nextTick();

    expect(wrapper.find(BACK_LINK).attributes('href')).toBe('#/budgets/current');
    expect(wrapper.find(STATUS).text()).toBe('Loading...');
  });

  it('shows an error and notifies when loading fails', async () => {
    mockApiGateway.rejectGet('/budgets/weekly', new Error('Network down'));
    const wrapper = await createLoadedWrapper();

    expect(wrapper.find(STATUS).text()).toBe('Network down');
    expect(mockNotifyError).toHaveBeenCalledWith('Network down');
    expect(useHeadingStore().heading).toBe('Weekly Pacing');
  });

  it('explains how to start when no allocations are tracked weekly', async () => {
    mockApiGateway.get('/budgets/weekly', buildWeeklyBudget({ allocations: [] }));
    const wrapper = await createLoadedWrapper();

    expect(wrapper.find(EMPTY_STATE).text()).toContain('tick Weekly?');
    expect(wrapper.find(SUMMARY).exists()).toBe(false);
  });

  describe('with weekly allocations', () => {
    it("starts on this week and summarises what's left", async () => {
      const wrapper = await createLoadedWrapper();

      expect(wrapper.findAll(WEEK_OPTION)[1].attributes('aria-pressed')).toBe('true');
      const summary = wrapper.find(SUMMARY).text();
      expect(summary).toContain('Week 2 (this week)');
      expect(summary).toContain('33.71 left');
      expect(summary).toContain('103.71');
      expect(summary).toContain('70.00');
      expect(wrapper.find(OVER_COUNT).text()).toBe('0');
    });

    it('summarises a past week that went over', async () => {
      const wrapper = await createLoadedWrapper();

      await wrapper.findAll(WEEK_OPTION)[0].trigger('click');

      const summary = wrapper.find(SUMMARY).text();
      expect(summary).toContain('Week 1 ·');
      expect(summary).toContain('5.00 over');
      expect(wrapper.find(OVER_COUNT).text()).toBe('1');
    });

    it('summarises a past week that finished under', async () => {
      mockApiGateway.get(
        '/budgets/weekly',
        buildWeeklyBudget({
          allocations: [buildWeeklyAllocation({ spent_by_week: [1000, 0, 0, 0, 0] })],
        }),
      );
      const wrapper = await createLoadedWrapper();

      await wrapper.findAll(WEEK_OPTION)[0].trigger('click');

      expect(wrapper.find(SUMMARY).text()).toContain('20.00 under');
    });

    it('shows the plan for a future week', async () => {
      const wrapper = await createLoadedWrapper();

      await wrapper.findAll(WEEK_OPTION)[2].trigger('click');

      expect(wrapper.find(SUMMARY).text()).toContain('115.50 planned');
    });

    it('chooses a week from an allocation row', async () => {
      const wrapper = await createLoadedWrapper();

      await wrapper.find(PACING_ROW).findAll('[data-testid="week-strip-cell"]')[2].trigger('click');

      expect(wrapper.findAll(WEEK_OPTION)[2].attributes('aria-pressed')).toBe('true');
    });

    it('starts in rolling mode and can switch to an even split', async () => {
      const wrapper = await createLoadedWrapper();
      expect(wrapper.find(EXPLAINER).text()).toContain(
        "Rolling: each week gets its share (by days) of what's left",
      );

      await chooseMode(wrapper, 'Even split');

      expect(wrapper.find(EXPLAINER).text()).toContain('Even split: each week gets a fixed share');
      expect(wrapper.find(SUMMARY).text()).toContain('35.00 left');
    });

    it('shows the desktop rows', async () => {
      const wrapper = await createLoadedWrapper();

      expect(wrapper.findAll(PACING_ROW)).toHaveLength(2);
      expect(wrapper.find(PACING_CARD).exists()).toBe(false);
    });
  });

  describe('on mobile', () => {
    beforeEach(() => {
      isMobile.value = true;
    });

    it('shows cards instead of rows, and the mobile toolbar', async () => {
      const wrapper = await createLoadedWrapper();

      expect(wrapper.findAll(PACING_CARD)).toHaveLength(2);
      expect(wrapper.find(PACING_ROW).exists()).toBe(false);
      expect(wrapper.find(BACK_LINK).attributes('href')).toBe('#/budgets/7');
    });

    it('switches mode from the mobile toolbar', async () => {
      const wrapper = await createLoadedWrapper();

      await chooseMode(wrapper, 'Even split');

      expect(wrapper.find(EXPLAINER).text()).toContain('Even split');
    });

    it('chooses a week from an expanded card', async () => {
      const wrapper = await createLoadedWrapper();
      const card = wrapper.find(PACING_CARD);
      await card.trigger('click');

      await card.findAll('[data-testid="week-strip-cell"]')[0].trigger('click');

      expect(wrapper.findAll(WEEK_OPTION)[0].attributes('aria-pressed')).toBe('true');
    });
  });
});
