import { describe, it, expect } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import PrimeVue from 'primevue/config';
import WeeklyPacingToolbarMobile from './WeeklyPacingToolbarMobile.vue';
import { PacingMode } from './weeklyPacing.types';
import { getTooltipValue } from '../../../test/tooltip-helper';

const BACK_LINK = '[data-testid="back-to-budget-link"]';
const MODE_TOGGLE = '[data-testid="pacing-mode-toggle"]';

function createWrapper(): VueWrapper {
  return mount(WeeklyPacingToolbarMobile, {
    props: { budgetHref: '#/budgets/7', mode: PacingMode.Rolling },
    global: { plugins: [PrimeVue] },
  });
}

describe('WeeklyPacingToolbarMobile', () => {
  it('links back to the budget with an icon button and tooltip', () => {
    const link = createWrapper().find(BACK_LINK);

    expect(link.attributes('href')).toBe('#/budgets/7');
    expect(getTooltipValue(link)).toBe('Back to this budget');
  });

  it('switches the pacing mode', async () => {
    const wrapper = createWrapper();

    const evenSplit = wrapper
      .find(MODE_TOGGLE)
      .findAll('button')
      .find((b) => b.text() === 'Even split');
    await evenSplit?.trigger('click');

    expect(wrapper.emitted('update:mode')).toEqual([[PacingMode.EvenSplit]]);
  });
});
