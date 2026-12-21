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

    <template v-if="!store.loading && !store.error && store.budget">
      <div
        v-if="store.budget.allocations.length === 0"
        class="empty-state"
        data-testid="empty-state"
      >
        No allocations are tracked weekly yet. Edit the budget and tick
        <strong>Weekly?</strong> on the allocations you want to pace, such as groceries or eating
        out.
      </div>

      <template v-else>
        <p class="mode-explainer" data-testid="mode-explainer">{{ modeExplainer }}</p>

        <WeeklyPacingWeekPicker
          :options="weekOptions"
          :selected-index="selectedWeekIndex"
          @select="selectWeek"
        />

        <div class="week-summary" data-testid="week-summary">
          <div class="week-summary__item week-summary__item--headline">
            <span class="week-summary__label">{{ selectedWeekLabel }} · weekly allocations</span>
            <span class="week-summary__headline" :class="summaryClass">
              <EcMoneyDisplay
                :model-value="Math.abs(selectedTotals.allowance - selectedTotals.spent)"
                :highlight-mode="HighlightMode.None"
                :emphasis="Emphasis.Headline"
              />
              {{ summaryLabel }}
            </span>
          </div>
          <div class="week-summary__item">
            <span class="week-summary__label">Allowance</span>
            <EcMoneyDisplay
              :model-value="selectedTotals.allowance"
              :highlight-mode="HighlightMode.None"
            />
          </div>
          <div class="week-summary__item">
            <span class="week-summary__label">Spent</span>
            <EcMoneyDisplay
              :model-value="selectedTotals.spent"
              :highlight-mode="HighlightMode.None"
            />
          </div>
          <div class="week-summary__item">
            <span class="week-summary__label">Allocations over</span>
            <span data-testid="week-summary-over-count">{{ selectedTotals.overCount }}</span>
          </div>
        </div>

        <WeeklyPacingListMobile
          v-if="isMobile"
          :groups="groups"
          :selected-week-index="selectedWeekIndex"
          @select-week="selectWeek"
        />
        <WeeklyPacingList
          v-else
          :groups="groups"
          :selected-week-index="selectedWeekIndex"
          @select-week="selectWeek"
        />
      </template>
    </template>
  </EcPageLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import EcPageLayout from '../../shared/layout/EcPageLayout.vue';
import EcStatusMessage from '../../shared/layout/EcStatusMessage.vue';
import EcMoneyDisplay from '../../shared/form/money-field/EcMoneyDisplay.vue';
import { HighlightMode } from '../../shared/constants/highlightMode';
import { Emphasis } from '../../shared/constants/emphasis';
import { useResponsive } from '../../shared/composables/useResponsive';
import { useHeadingStore } from '../../toolbar/headingStore';
import { useNotifications } from '../../notifications/useNotifications';
import { useWeeklyPacingStore } from './weeklyPacingStore';
import { totalsForWeek, useWeeklyPacing } from './useWeeklyPacing';
import { todayIsoDate } from './weekLabels';
import { PacingMode, WeekTiming } from './weeklyPacing.types';
import WeeklyPacingWeekPicker from './WeeklyPacingWeekPicker.vue';
import WeeklyPacingList from './WeeklyPacingList.vue';
import WeeklyPacingListMobile from './WeeklyPacingListMobile.vue';
import WeeklyPacingModeToggle from './WeeklyPacingModeToggle.vue';
import WeeklyPacingToolbarMobile from './WeeklyPacingToolbarMobile.vue';

const { isMobile } = useResponsive();
const store = useWeeklyPacingStore();
const headingStore = useHeadingStore();
const notifications = useNotifications();

const mode = ref<PacingMode>(PacingMode.Rolling);
const today = ref(todayIsoDate());
const chosenWeekIndex = ref<number | null>(null);

const budget = computed(() => store.budget);
const categories = computed(() => store.allocationCategories);
const { pacing, currentWeekIndex, weekOptions, groups } = useWeeklyPacing({
  budget,
  categories,
  mode,
  today,
});

const selectedWeekIndex = computed(() => chosenWeekIndex.value ?? currentWeekIndex.value);
const selectedTotals = computed(() => totalsForWeek(pacing.value, selectedWeekIndex.value));

// Only rendered when the budget has weeks, so the selected option exists.
const selectedOption = computed(() => weekOptions.value[selectedWeekIndex.value]);

const selectedWeekLabel = computed(() =>
  selectedOption.value.timing === WeekTiming.Current
    ? `${selectedOption.value.label} (this week)`
    : selectedOption.value.label,
);

const selectedIsFuture = computed(() => selectedOption.value.timing === WeekTiming.Future);

const summaryLabel = computed(() => {
  if (selectedIsFuture.value) return 'planned';
  if (selectedTotals.value.spent > selectedTotals.value.allowance) return 'over';
  return selectedWeekIndex.value === currentWeekIndex.value ? 'left' : 'under';
});

const summaryClass = computed(() => ({
  'week-summary__headline--over': summaryLabel.value === 'over',
  'week-summary__headline--planned': summaryLabel.value === 'planned',
}));

const modeExplainer = computed(() =>
  mode.value === PacingMode.Rolling
    ? "Rolling: each week gets its share (by days) of what's left, so overspending shrinks the weeks that follow."
    : "Even split: each week gets a fixed share (by days) of the whole allocation. Overspending is flagged but doesn't change later weeks.",
);

const budgetHref = computed(() =>
  store.budget ? `#/budgets/${store.budget.id}` : '#/budgets/current',
);

function selectWeek(index: number) {
  chosenWeekIndex.value = index;
}

onMounted(async () => {
  headingStore.setHeading('Weekly Pacing');
  try {
    await store.fetch();
    if (store.budget) headingStore.setHeading(`Weekly Pacing: ${store.budget.name}`);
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

.empty-state {
  padding: 2rem;
  text-align: center;
  color: var(--p-text-muted-color);
  border: 1px solid var(--p-surface-300);
  border-radius: 6px;
  background-color: var(--p-surface-0);
}

.mode-explainer {
  margin: 0;
  font-size: 0.875rem;
  color: var(--p-text-muted-color);
}

.week-summary {
  display: grid;
  grid-template-columns: 2fr repeat(3, 1fr);
  align-items: end;
  gap: 0.75rem 2rem;
  padding: 1rem 1.25rem;
  border: 1px solid var(--p-surface-300);
  border-radius: 6px;
  background-color: var(--p-surface-0);
}

.week-summary__item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.125rem;
}

@media (max-width: 640px) {
  .week-summary {
    grid-template-columns: repeat(3, 1fr);
  }

  .week-summary__item--headline {
    grid-column: 1 / -1;
  }
}

.week-summary__label {
  font-size: 0.8125rem;
  color: var(--p-text-muted-color);
}

.week-summary__headline {
  font-weight: 600;
  color: var(--p-primary-700);
}

.week-summary__headline--over {
  color: var(--p-orange-700);
}

.week-summary__headline--planned {
  color: var(--p-text-muted-color);
}
</style>
