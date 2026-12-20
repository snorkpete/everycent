import { describe, it, expect } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import SpecialEventSummary from './SpecialEventSummary.vue';

function createWrapper(props: {
  target: number;
  allocated: number;
  spent: number;
  startDate?: string;
}): VueWrapper {
  return mount(SpecialEventSummary, { props });
}

describe('SpecialEventSummary', () => {
  const figures = { target: 300000, allocated: 250000, spent: 286313 };

  it('shows the target', () => {
    const wrapper = createWrapper(figures);
    expect(wrapper.find('[data-testid="summary-target"]').text()).toContain('3,000.00');
  });

  it('shows the allocated total', () => {
    const wrapper = createWrapper(figures);
    expect(wrapper.find('[data-testid="summary-allocated"]').text()).toContain('2,500.00');
  });

  it('shows unallocated as target minus allocated', () => {
    const wrapper = createWrapper(figures);
    expect(wrapper.find('[data-testid="summary-unallocated"]').text()).toContain('500.00');
  });

  it('shows the spent total', () => {
    const wrapper = createWrapper(figures);
    expect(wrapper.find('[data-testid="summary-spent"]').text()).toContain('2,863.13');
  });

  it('shows remaining as target minus spent', () => {
    const wrapper = createWrapper(figures);
    expect(wrapper.find('[data-testid="summary-remaining"]').text()).toContain('136.87');
  });

  it('shows a negative remaining when spending is over target', () => {
    const wrapper = createWrapper({ target: 1000, allocated: 0, spent: 1500 });
    expect(wrapper.find('[data-testid="summary-remaining"]').text()).toContain('-5.00');
  });

  it('labels each figure', () => {
    const wrapper = createWrapper(figures);
    const labels = wrapper.findAll('.summary-label').map((label) => label.text());
    expect(labels).toEqual(['Target', 'Allocated', 'Unallocated', 'Spent', 'Remaining']);
  });

  it('shows the start date when given', () => {
    const wrapper = createWrapper({ ...figures, startDate: '2026-06-15' });
    expect(wrapper.find('[data-testid="summary-date"]').exists()).toBe(true);
  });

  it('hides the start date when not given', () => {
    const wrapper = createWrapper(figures);
    expect(wrapper.find('[data-testid="summary-date"]').exists()).toBe(false);
  });
});
