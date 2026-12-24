import { describe, it, expect } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import PrimeVue from 'primevue/config';
import WeeklyPacingListMobile from './WeeklyPacingListMobile.vue';
import { buildPacingGroups } from '../../../test/factories';

const GROUP = '[data-testid="pacing-group"]';
const CARD = '[data-testid="pacing-card"]';
const CARD_DETAIL = '[data-testid="card-detail"]';
const ROW_NAME = '[data-testid="pacing-row-name"]';
const ROW_MONTH = '[data-testid="pacing-row-month"]';
const HEADLINE = '[data-testid="week-result-headline"]';
const STRIP_CELL = '[data-testid="week-strip-cell"]';

function createWrapper(): VueWrapper {
  return mount(WeeklyPacingListMobile, {
    props: { groups: buildPacingGroups(), selectedWeekIndex: 1 },
    global: { plugins: [PrimeVue] },
  });
}

describe('WeeklyPacingListMobile', () => {
  it('shows a card per allocation under its category, with the selected week result', () => {
    const wrapper = createWrapper();

    const groups = wrapper.findAll(GROUP);
    expect(groups.map((g) => g.find('h2').text())).toEqual([
      'Food - Groceries',
      'Food - Eating Out',
    ]);
    const card = groups[0].find(CARD);
    expect(card.find(ROW_NAME).text()).toBe('Groceries');
    expect(card.find(HEADLINE).text()).toBe('20.00 left');
  });

  it('hides the month line and week strip until the card is tapped', async () => {
    const wrapper = createWrapper();
    const card = wrapper.find(CARD);

    expect(card.find(CARD_DETAIL).exists()).toBe(false);

    await card.trigger('click');

    expect(card.find(ROW_MONTH).text()).toBe('Month: 60.00 of 300.00');
    expect(card.findAll(STRIP_CELL)).toHaveLength(5);
  });

  it('collapses the card when tapped again', async () => {
    const wrapper = createWrapper();
    const card = wrapper.find(CARD);

    await card.trigger('click');
    await card.trigger('click');

    expect(card.find(CARD_DETAIL).exists()).toBe(false);
  });

  it('chooses a week from the strip without collapsing the card', async () => {
    const wrapper = createWrapper();
    const card = wrapper.find(CARD);
    await card.trigger('click');

    await card.findAll(STRIP_CELL)[2].trigger('click');

    expect(wrapper.emitted('selectWeek')).toEqual([[2]]);
    expect(card.find(CARD_DETAIL).exists()).toBe(true);
  });
});
