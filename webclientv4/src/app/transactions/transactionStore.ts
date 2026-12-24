import { ref, computed } from 'vue';
import { defineStore } from 'pinia';
import { transactionApi } from './transactionApi';
import { budgetApi } from '../budgets/budgetApi';
import { bankAccountApi } from '../bank-accounts/bankAccountApi';
import { useCurrentAndPastBudgets } from '../budgets/useCurrentAndPastBudgets';
import type { TransactionData, AllocationData, SinkFundAllocationData } from './transaction.types';
import type { MatchType } from '../budgets/autoAllocate.types';
import type { BudgetData } from '../budgets/budget.types';
import type { BankAccountData } from '../bank-accounts/bankAccount.types';
import { isAutoAllocateEligible } from '../bank-accounts/isAutoAllocateEligible';

export const useTransactionStore = defineStore('transactions', () => {
  const transactions = ref<TransactionData[]>([]);
  const isEditMode = ref(false);
  const allocations = ref<AllocationData[]>([]);
  const sinkFundAllocations = ref<SinkFundAllocationData[]>([]);
  const { budgets, currentAndPastBudgets, fetchBudgets } = useCurrentAndPastBudgets();
  const bankAccounts = ref<BankAccountData[]>([]);
  const selectedBankAccount = ref<BankAccountData | null>(null);
  const selectedBudget = ref<BudgetData | null>(null);
  const error = ref<string | null>(null);

  // Both ids, once a budget and a bank account are selected.
  const selectedIds = computed(() => {
    const budgetId = selectedBudget.value?.id;
    const bankAccountId = selectedBankAccount.value?.id;
    return budgetId != null && bankAccountId != null ? { budgetId, bankAccountId } : null;
  });

  async function fetchMetadata() {
    error.value = null;
    try {
      const [, loadedAccounts] = await Promise.all([fetchBudgets(), bankAccountApi.getOpen()]);
      bankAccounts.value = loadedAccounts;
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Failed to load metadata';
    }
  }

  async function fetch(params: { budgetId: number; bankAccountId: number }) {
    error.value = null;
    sinkFundAllocations.value = [];
    try {
      const account = bankAccounts.value.find((a) => a.id === params.bankAccountId) ?? null;
      const budget = budgets.value.find((b) => b.id === params.budgetId) ?? null;

      selectedBankAccount.value = account;
      selectedBudget.value = budget;

      const promises: Promise<unknown>[] = [
        transactionApi.getAll(params).then((data) => {
          transactions.value = data;
        }),
        budgetApi.getAllocations(params.budgetId).then((data) => {
          allocations.value = data;
        }),
      ];

      if (account?.is_sink_fund) {
        promises.push(
          transactionApi.getSinkFundAllocations(params.bankAccountId).then((data) => {
            sinkFundAllocations.value = data;
          }),
        );
      }

      await Promise.all(promises);
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Failed to load transactions';
    }
  }

  async function save(transactionsToSave: TransactionData[]) {
    const ids = selectedIds.value;
    if (!ids) {
      return;
    }

    error.value = null;
    try {
      await transactionApi.save({
        ...ids,
        transactions: transactionsToSave
          .filter((t) => !t.deleted)
          .map((t) => {
            const { newlyImported, selected, ...rest } = t;
            return rest;
          }),
      });
      await fetch(ids);
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Failed to save transactions';
      throw e;
    }
  }

  function enterEditMode() {
    isEditMode.value = true;
  }

  function exitEditMode() {
    isEditMode.value = false;
  }

  async function cancelEdit() {
    isEditMode.value = false;
    if (selectedIds.value) {
      await fetch(selectedIds.value);
    }
  }

  function addTransaction() {
    const status = selectedBankAccount.value?.is_credit_card ? 'unpaid' : 'paid';
    transactions.value.push({ withdrawal_amount: 0, deposit_amount: 0, status });
  }

  function deleteTransaction(transaction: TransactionData) {
    transaction.deleted = true;
  }

  function undoDeleteTransaction(transaction: TransactionData) {
    transaction.deleted = false;
  }

  function onAllocationChange(transaction: TransactionData, allocationId: number | null) {
    if (allocationId != null && allocationId > 0) {
      transaction.allocation_id = allocationId;
      transaction.status = 'paid';
    } else {
      transaction.allocation_id = undefined;
      transaction.status = 'unpaid';
    }
  }

  async function autoAllocate() {
    if (!selectedBudget.value?.id) {
      return;
    }
    if (!isAutoAllocateEligible(selectedBankAccount.value)) {
      return;
    }

    // Only suggest for unallocated, non-deleted transactions. Own-account transfers are
    // left out: they're one-off budget moves, not a pattern.
    const candidates = transactions.value.flatMap((transaction, index) =>
      !transaction.allocation_id &&
      !transaction.deleted &&
      transaction.description &&
      !transaction.transfer_account_id
        ? [{ index, description: transaction.description }]
        : [],
    );

    if (candidates.length === 0) {
      return;
    }

    const descriptions = candidates.map((c) => c.description);
    const response = await budgetApi.autoAllocate(selectedBudget.value.id, descriptions);

    for (let i = 0; i < response.suggestions.length; i++) {
      const suggestion = response.suggestions[i];
      if (!suggestion) {
        continue;
      }

      const candidate = candidates[i];
      if (!candidate) {
        continue;
      }
      const tx = transactions.value[candidate.index];
      if (!tx) {
        continue;
      }
      tx.allocation_id = suggestion.allocation_id;
      tx.auto_match_type = suggestion.match_type as MatchType;
    }
  }

  function addImportedTransactions(imported: TransactionData[]) {
    if (!isEditMode.value) {
      enterEditMode();
    }
    transactions.value.push(...imported.map((t) => ({ ...t, newlyImported: true })));
  }

  const selectedTransactions = computed(() => transactions.value.filter((t) => t.selected));

  const selectedTotal = computed(() =>
    selectedTransactions.value.reduce((sum, t) => {
      const amount = t.net_amount ?? (t.deposit_amount ?? 0) - (t.withdrawal_amount ?? 0);
      return sum + amount;
    }, 0),
  );

  function clearSelections() {
    transactions.value.forEach((t) => {
      t.selected = false;
    });
  }

  async function refresh() {
    if (selectedIds.value) {
      await fetch(selectedIds.value);
    }
  }

  return {
    transactions,
    isEditMode,
    allocations,
    sinkFundAllocations,
    budgets,
    bankAccounts,
    selectedBankAccount,
    selectedBudget,
    error,
    currentAndPastBudgets,
    fetchMetadata,
    fetch,
    save,
    refresh,
    enterEditMode,
    exitEditMode,
    cancelEdit,
    addTransaction,
    deleteTransaction,
    undoDeleteTransaction,
    onAllocationChange,
    selectedTransactions,
    selectedTotal,
    clearSelections,
    addImportedTransactions,
    autoAllocate,
  };
});
