import { describe, it, expect } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import EcExpandChevron from './EcExpandChevron.vue';

function createWrapper(expanded: boolean): VueWrapper {
  return mount(EcExpandChevron, { props: { expanded } });
}

describe('EcExpandChevron', () => {
  it('points right when collapsed', () => {
    expect(createWrapper(false).find('.pi-chevron-right').exists()).toBe(true);
  });

  it('points down when expanded', () => {
    expect(createWrapper(true).find('.pi-chevron-down').exists()).toBe(true);
  });
});
