import { describe, it, expect } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import PrimeVue from 'primevue/config';
import EcIconLinkButton from './EcIconLinkButton.vue';
import { getTooltipValue } from '../../../test/tooltip-helper';

function createWrapper(): VueWrapper {
  return mount(EcIconLinkButton, {
    props: { icon: 'pi-calendar', tooltip: 'Open the calendar', href: '#/calendar' },
    attrs: { 'data-testid': 'calendar-link' },
    global: { plugins: [PrimeVue] },
  });
}

describe('EcIconLinkButton', () => {
  it('links to the href with the icon and a tooltip', () => {
    const link = createWrapper().find('[data-testid="calendar-link"]');

    expect(link.element.tagName).toBe('A');
    expect(link.attributes('href')).toBe('#/calendar');
    expect(link.find('.pi-calendar').exists()).toBe(true);
    expect(getTooltipValue(link)).toBe('Open the calendar');
  });
});
