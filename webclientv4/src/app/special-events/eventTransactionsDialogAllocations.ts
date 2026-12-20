import type { TransactionsDialogAllocation } from '../shared/allocationTransactions.types';
import type { SpecialEventData } from './specialEvent.types';

/**
 * One transactions-dialog entry per allocation in the event, oldest budget first,
 * labelled "Name · Budget" so same-named allocations from different months stay apart.
 */
export function eventTransactionsDialogAllocations(
  event: SpecialEventData,
): TransactionsDialogAllocation[] {
  return [...(event.allocations ?? [])]
    .filter((allocation): allocation is typeof allocation & { id: number } => allocation.id != null)
    .sort((a, b) => (a.budget_start_date ?? '').localeCompare(b.budget_start_date ?? ''))
    .map((allocation) => {
      const name = allocation.name ?? '';
      return {
        id: allocation.id,
        name,
        label: allocation.budget_name ? `${name} · ${allocation.budget_name}` : name,
      };
    });
}
