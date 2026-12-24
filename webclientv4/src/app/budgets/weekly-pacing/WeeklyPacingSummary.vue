<template>
  <div class="week-summary" data-testid="week-summary">
    <div class="week-summary__item week-summary__item--headline">
      <span class="week-summary__label">{{ heading }}</span>
      <span class="week-summary__headline" :class="`week-summary__headline--${outcome}`">
        <EcMoneyDisplay
          :model-value="Math.abs(totals.allowance - totals.spent)"
          :highlight-mode="HighlightMode.None"
          :emphasis="Emphasis.Headline"
        />
        {{ outcome }}
      </span>
    </div>
    <div class="week-summary__item">
      <span class="week-summary__label">Allowance</span>
      <EcMoneyDisplay :model-value="totals.allowance" :highlight-mode="HighlightMode.None" />
    </div>
    <div class="week-summary__item">
      <span class="week-summary__label">Spent</span>
      <EcMoneyDisplay :model-value="totals.spent" :highlight-mode="HighlightMode.None" />
    </div>
    <div class="week-summary__item">
      <span class="week-summary__label">Allocations over</span>
      <span data-testid="week-summary-over-count">{{ totals.overCount }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import EcMoneyDisplay from '../../shared/form/money-field/EcMoneyDisplay.vue';
import { HighlightMode } from '../../shared/constants/highlightMode';
import { Emphasis } from '../../shared/constants/emphasis';
import { WeekTiming, type WeekOption, type WeekTotals } from './weeklyPacing.types';

// One week's totals across all weekly allocations, e.g. "Week 3 (this week) ·
// 48.50 left".
const { week, totals } = defineProps<{
  week: WeekOption;
  totals: WeekTotals;
}>();

const heading = computed(() => {
  const label = week.timing === WeekTiming.Current ? `${week.label} (this week)` : week.label;
  return `${label} · weekly allocations`;
});

const outcome = computed(() => {
  if (week.timing === WeekTiming.Future) {
    return 'planned';
  }
  if (totals.spent > totals.allowance) {
    return 'over';
  }
  return week.timing === WeekTiming.Current ? 'left' : 'under';
});
</script>

<style scoped>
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

/* On narrow screens the headline gets its own row. */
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
