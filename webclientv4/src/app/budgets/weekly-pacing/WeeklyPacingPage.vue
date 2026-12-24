<template>
  <EcPageLayout page-name="weekly-pacing">
    <template v-if="isMobile" #toolbar>
      <WeeklyPacingToolbarMobile v-model:mode="mode" :budget-href="budgetHref" />
    </template>
    <template v-if="!isMobile" #toolbar-left>
      <a :href="budgetHref" class="back-link" data-testid="back-to-budget-link">
        <i class="pi pi-arrow-left" aria-hidden="true"></i>
        Back to Budget
      </a>
    </template>
    <template v-if="!isMobile" #toolbar-right>
      <WeeklyPacingModeToggle v-model="mode" />
    </template>

    <EcStatusMessage :loading="store.loading" :error="store.error" />

    <!-- The budget is only set once loading has succeeded. -->
    <template v-if="store.budget">
      <EcEmptyState v-if="store.budget.allocations.length === 0">
        No allocations are tracked weekly yet. Edit the budget and tick
        <strong>Weekly?</strong> on the allocations you want to pace, such as groceries or eating
        out.
      </EcEmptyState>
      <WeeklyPacingBudgetView
        v-else
        :budget="store.budget"
        :categories="store.allocationCategories"
        :mode="mode"
      />
    </template>
  </EcPageLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import EcPageLayout from '../../shared/layout/EcPageLayout.vue';
import EcStatusMessage from '../../shared/layout/EcStatusMessage.vue';
import EcEmptyState from '../../shared/layout/EcEmptyState.vue';
import { useResponsive } from '../../shared/composables/useResponsive';
import { useHeadingStore } from '../../toolbar/headingStore';
import { useNotifications } from '../../notifications/useNotifications';
import { useWeeklyPacingStore } from './weeklyPacingStore';
import { PacingMode } from './weeklyPacing.types';
import WeeklyPacingBudgetView from './WeeklyPacingBudgetView.vue';
import WeeklyPacingModeToggle from './WeeklyPacingModeToggle.vue';
import WeeklyPacingToolbarMobile from './WeeklyPacingToolbarMobile.vue';

const { isMobile } = useResponsive();
const store = useWeeklyPacingStore();
const headingStore = useHeadingStore();
const notifications = useNotifications();

const mode = ref<PacingMode>(PacingMode.Rolling);

const budgetHref = computed(() =>
  store.budget ? `#/budgets/${store.budget.id}` : '#/budgets/current',
);

onMounted(async () => {
  headingStore.setHeading('Weekly Pacing');
  try {
    await store.fetch();
    if (store.budget) {
      headingStore.setHeading(`Weekly Pacing: ${store.budget.name}`);
    }
  } catch {
    notifications.error(store.error ?? 'Failed to load weekly pacing');
  }
});
</script>

<style scoped>
.back-link {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.875rem;
  color: var(--p-primary-color);
  text-decoration: none;
  white-space: nowrap;
}

.back-link:hover {
  text-decoration: underline;
}
</style>
