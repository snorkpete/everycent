import { describe, it, expect, beforeEach } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { setActivePinia, createPinia, type Pinia } from 'pinia';
import PrimeVue from 'primevue/config';
import BudgetPageToolbarMobile from './BudgetPageToolbarMobile.vue';
import { getTooltipValue } from '../../test/tooltip-helper';

const BACK_BTN = '[data-testid="back-btn"]';
const VIEW_TRANSACTIONS_BTN = '[data-testid="view-transactions-btn"]';
const WEEKLY_PACING_BTN = '[data-testid="weekly-pacing-btn"]';

let pinia: Pinia;

function createWrapper(
  props: { transactionsHref?: string; weeklyPacingHref?: string } = {},
): VueWrapper {
  return mount(BudgetPageToolbarMobile, {
    props: {
      transactionsHref: props.transactionsHref ?? '#/transactions?budget_id=1',
      weeklyPacingHref: props.weeklyPacingHref,
    },
    global: {
      plugins: [PrimeVue, pinia],
    },
  });
}

describe('BudgetPageToolbarMobile', () => {
  beforeEach(() => {
    pinia = createPinia();
    setActivePinia(pinia);
  });

  describe('weekly pacing button', () => {
    it('is hidden without a weekly pacing link', () => {
      const wrapper = createWrapper();

      expect(wrapper.find(WEEKLY_PACING_BTN).exists()).toBe(false);
    });

    it('links to weekly pacing with a tooltip when given a link', () => {
      const wrapper = createWrapper({ weeklyPacingHref: '#/budgets/weekly' });

      const btn = wrapper.find(WEEKLY_PACING_BTN);
      expect(btn.attributes('href')).toBe('#/budgets/weekly');
      expect(btn.find('.pi-calendar').exists()).toBe(true);
      expect(getTooltipValue(btn)).toBe("See how this month's weekly allocations are pacing");
    });
  });

  describe('layout', () => {
    it('shows each button as a PrimeVue icon button', () => {
      const wrapper = createWrapper();

      expect(wrapper.find(`${BACK_BTN} .pi-arrow-left`).exists()).toBe(true);
      expect(wrapper.find(`${VIEW_TRANSACTIONS_BTN} .pi-list`).exists()).toBe(true);
    });

    it('renders the Back button', () => {
      const wrapper = createWrapper();

      expect(wrapper.find(BACK_BTN).exists()).toBe(true);
    });

    it('renders the View Transactions button', () => {
      const wrapper = createWrapper();

      expect(wrapper.find(VIEW_TRANSACTIONS_BTN).exists()).toBe(true);
    });

    it('Back button is icon-only with a tooltip', () => {
      const wrapper = createWrapper();

      const btn = wrapper.find(BACK_BTN);
      expect(btn.attributes('data-pd-tooltip')).toBeTruthy();
    });

    it('View Transactions button is icon-only with a tooltip', () => {
      const wrapper = createWrapper();

      const btn = wrapper.find(VIEW_TRANSACTIONS_BTN);
      expect(btn.attributes('data-pd-tooltip')).toBeTruthy();
    });

    it('View Transactions button links to the transactions href', () => {
      const wrapper = createWrapper({ transactionsHref: '#/transactions?budget_id=42' });

      const btn = wrapper.find(VIEW_TRANSACTIONS_BTN);
      expect(btn.attributes('href')).toBe('#/transactions?budget_id=42');
    });
  });

  describe('events', () => {
    it('emits back when the Back button is clicked', async () => {
      const wrapper = createWrapper();

      await wrapper.find(BACK_BTN).trigger('click');

      expect(wrapper.emitted('back')).toBeDefined();
    });
  });
});
