import { describe, it, expect, vi, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useWeeklyPacingStore } from './weeklyPacingStore';
import { buildApiGatewayMock } from '../../../test/buildApiGatewayMock';
import type { WeeklyBudgetData } from './weeklyPacing.types';

vi.mock('../../../api/api-gateway', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn(), patch: vi.fn() },
}));

const mockApiGateway = buildApiGatewayMock();

const weeklyBudget: WeeklyBudgetData = {
  id: 7,
  name: 'Nov 25 - Dec 24',
  start_date: '2026-11-25',
  end_date: '2026-12-24',
  weeks: [{ start_date: '2026-11-25', end_date: '2026-11-27', days: 3 }],
  allocations: [
    { id: 1, name: 'Groceries', amount: 50000, allocation_category_id: 10, spent_by_week: [1200] },
  ],
};
const categories = [{ id: 10, name: 'Food' }];

describe('weeklyPacingStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    mockApiGateway.reset();
    mockApiGateway.get('/budgets/weekly', weeklyBudget);
    mockApiGateway.get('/allocation_categories', categories);
  });

  it('loads the weekly budget and allocation categories', async () => {
    const store = useWeeklyPacingStore();

    await store.fetch();

    expect(store.budget).toEqual(weeklyBudget);
    expect(store.allocationCategories).toEqual(categories);
    expect(store.loading).toBe(false);
    expect(store.error).toBeNull();
  });

  it('is loading while the request is in flight', async () => {
    const store = useWeeklyPacingStore();

    const request = store.fetch();
    expect(store.loading).toBe(true);
    await request;
  });

  it('sets the error message and re-throws when loading fails', async () => {
    mockApiGateway.rejectGet('/budgets/weekly', new Error('Network down'));
    const store = useWeeklyPacingStore();

    await expect(store.fetch()).rejects.toThrow('Network down');
    expect(store.error).toBe('Network down');
    expect(store.loading).toBe(false);
  });

  it('uses a fallback message when the failure is not an Error', async () => {
    const store = useWeeklyPacingStore();
    const apiGateway = (await import('../../../api/api-gateway')).default;
    vi.mocked(apiGateway.get).mockRejectedValueOnce('boom');

    await expect(store.fetch()).rejects.toBe('boom');
    expect(store.error).toBe('Failed to load weekly pacing');
  });
});
