import { describe, it, expect } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import EcEmptyState from './EcEmptyState.vue';

function createWrapper(): VueWrapper {
  return mount(EcEmptyState, { slots: { default: 'Nothing here yet.' } });
}

describe('EcEmptyState', () => {
  it('shows the message it is given', () => {
    expect(createWrapper().find('[data-testid="empty-state"]').text()).toBe('Nothing here yet.');
  });
});
