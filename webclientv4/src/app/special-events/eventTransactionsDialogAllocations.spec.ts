import { describe, it, expect } from 'vitest';
import { eventTransactionsDialogAllocations } from './eventTransactionsDialogAllocations';
import { buildSpecialEvent, buildSpecialEventAllocation } from '../../test/factories';

describe('eventTransactionsDialogAllocations', () => {
  it('lists every allocation, labelled with its budget, oldest budget first', () => {
    const event = buildSpecialEvent({
      allocations: [
        buildSpecialEventAllocation({
          id: 2,
          name: 'Hotel',
          budget_name: 'Apr 2026',
          budget_start_date: '2026-03-25',
        }),
        buildSpecialEventAllocation({
          id: 1,
          name: 'Flights',
          budget_name: 'Mar 2026',
          budget_start_date: '2026-02-25',
        }),
      ],
    });

    expect(eventTransactionsDialogAllocations(event)).toEqual([
      { id: 1, name: 'Flights', label: 'Flights · Mar 2026' },
      { id: 2, name: 'Hotel', label: 'Hotel · Apr 2026' },
    ]);
  });

  it('uses just the name when the budget name is missing', () => {
    const event = buildSpecialEvent({
      allocations: [
        buildSpecialEventAllocation({ id: 1, name: 'Flights', budget_name: undefined }),
      ],
    });

    expect(eventTransactionsDialogAllocations(event)[0].label).toBe('Flights');
  });

  it('copes with a missing name and budget start dates', () => {
    const event = buildSpecialEvent({
      allocations: [
        buildSpecialEventAllocation({
          id: 1,
          name: undefined,
          budget_name: undefined,
          budget_start_date: undefined,
        }),
        buildSpecialEventAllocation({
          id: 2,
          name: 'Hotel',
          budget_name: undefined,
          budget_start_date: undefined,
        }),
      ],
    });

    expect(eventTransactionsDialogAllocations(event)).toEqual([
      { id: 1, name: '', label: '' },
      { id: 2, name: 'Hotel', label: 'Hotel' },
    ]);
  });

  it('skips allocations without an id', () => {
    const event = buildSpecialEvent({
      allocations: [buildSpecialEventAllocation({ id: undefined })],
    });

    expect(eventTransactionsDialogAllocations(event)).toEqual([]);
  });

  it('returns an empty list when the event has no allocations', () => {
    expect(
      eventTransactionsDialogAllocations(buildSpecialEvent({ allocations: undefined })),
    ).toEqual([]);
  });
});
