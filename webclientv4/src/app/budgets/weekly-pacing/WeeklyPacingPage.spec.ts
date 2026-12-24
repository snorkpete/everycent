import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { nextTick, ref } from 'vue';
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils';
import { setActivePinia, createPinia, type Pinia } from 'pinia';
import PrimeVue from 'primevue/config';
import WeeklyPacingPage from './WeeklyPacingPage.vue';
import { useHeadingStore } from '../../toolbar/headingStore';
import { buildApiGatewayMock } from '../../../test/buildApiGatewayMock';
import { buildWeeklyAllocation, buildWeeklyBudget } from '../../../test/factories';
import { mockNotifications } from '../../../test/mockNotifications';

const isMobile = ref(false);
vi.mock('../../shared/composables/useResponsive', () => ({
  useResponsive: () => ({ isMobile, isCompact: ref(false) }),
}));

const BACK_LINK = '[data-testid="back-to-budget-link"]';
const STATUS = '[data-testid="status-message"]';
const EMPTY_STATE = '[data-testid="empty-state"]';
const EXPLAINER = '[data-testid="mode-explainer"]';
const SUMMARY = '[data-testid="week-summary"]';
const MODE_TOGGLE = '[data-testid="pacing-mode-toggle"]';
const PACING_ROW = '[data-testid="pacing-row"]';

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
    expect(mockNotifications.error).toHaveBeenCalledWith('Network down');
    expect(useHeadingStore().heading).toBe('Weekly Pacing');
  });

  it('explains how to start when no allocations are tracked weekly', async () => {
    mockApiGateway.get('/budgets/weekly', buildWeeklyBudget({ allocations: [] }));
    const wrapper = await createLoadedWrapper();

    expect(wrapper.find(EMPTY_STATE).text()).toContain('tick Weekly?');
    expect(wrapper.find(SUMMARY).exists()).toBe(false);
  });

  it('shows the pacing once loaded', async () => {
    const wrapper = await createLoadedWrapper();

    expect(wrapper.find(SUMMARY).text()).toContain('Week 2 (this week)');
    expect(wrapper.findAll(PACING_ROW)).toHaveLength(2);
  });

  it('starts in rolling mode and recalculates when switched to an even split', async () => {
    const wrapper = await createLoadedWrapper();
    expect(wrapper.find(EXPLAINER).text()).toContain('Rolling');
    expect(wrapper.find(SUMMARY).text()).toContain('33.71 left');

    await chooseMode(wrapper, 'Even split');

    expect(wrapper.find(EXPLAINER).text()).toContain('Even split');
    expect(wrapper.find(SUMMARY).text()).toContain('35.00 left');
  });

  describe('on mobile', () => {
    beforeEach(() => {
      isMobile.value = true;
    });

    it('puts the back link and mode toggle in the mobile toolbar', async () => {
      const wrapper = await createLoadedWrapper();

      expect(wrapper.find(BACK_LINK).attributes('href')).toBe('#/budgets/7');

      await chooseMode(wrapper, 'Even split');

      expect(wrapper.find(EXPLAINER).text()).toContain('Even split');
    });
  });
});
