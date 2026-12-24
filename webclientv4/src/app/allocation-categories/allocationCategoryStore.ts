import { ref } from 'vue';
import { defineStore } from 'pinia';
import { allocationCategoryApi } from './allocationCategoryApi';
import type { AllocationCategoryData, NewAllocationCategoryData } from './allocationCategory.types';

export const useAllocationCategoryStore = defineStore('allocationCategories', () => {
  const allocationCategories = ref<AllocationCategoryData[]>([]);
  const error = ref<string | null>(null);

  async function fetchAll() {
    error.value = null;
    try {
      allocationCategories.value = await allocationCategoryApi.getAll();
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Failed to load allocation categories';
    }
  }

  async function save(category: NewAllocationCategoryData) {
    error.value = null;
    try {
      const { id } = category;
      if (id != null) {
        await allocationCategoryApi.update({ ...category, id });
      } else {
        await allocationCategoryApi.create(category);
      }
      await fetchAll();
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Failed to save allocation category';
      throw e;
    }
  }

  return { allocationCategories, error, fetchAll, save };
});
