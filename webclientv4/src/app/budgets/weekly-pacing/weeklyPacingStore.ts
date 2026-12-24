import { ref } from 'vue';
import { defineStore } from 'pinia';
import { budgetApi } from '../budgetApi';
import { allocationCategoryApi } from '../../allocation-categories/allocationCategoryApi';
import type { WeeklyBudgetData } from './weeklyPacing.types';
import type { AllocationCategoryData } from '../../allocation-categories/allocationCategory.types';

export const useWeeklyPacingStore = defineStore('weeklyPacing', () => {
  const budget = ref<WeeklyBudgetData | null>(null);
  const allocationCategories = ref<AllocationCategoryData[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetch() {
    loading.value = true;
    error.value = null;
    try {
      const [loadedBudget, loadedCategories] = await Promise.all([
        budgetApi.getWeekly(),
        allocationCategoryApi.getAll(),
      ]);
      budget.value = loadedBudget;
      allocationCategories.value = loadedCategories;
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Failed to load weekly pacing';
      throw e;
    } finally {
      loading.value = false;
    }
  }

  return { budget, allocationCategories, loading, error, fetch };
});
