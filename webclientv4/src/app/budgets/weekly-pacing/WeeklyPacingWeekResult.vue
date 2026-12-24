<template>
  <div class="week-result" :class="`week-result--${description.outcome}`" data-testid="week-result">
    <div class="week-result__labels">
      <span class="week-result__headline" data-testid="week-result-headline">
        <template v-if="description.outcome === WeekOutcome.UsedUp">Nothing left</template>
        <template v-else>
          <EcMoneyDisplay :model-value="description.amount" :highlight-mode="HighlightMode.None" />
          {{ WEEK_OUTCOME_LABELS[description.outcome] }}
        </template>
      </span>
      <span class="week-result__detail" data-testid="week-result-detail">{{ detail }}</span>
    </div>
    <div class="week-result__bar" aria-hidden="true">
      <div class="week-result__fill" :style="{ width: `${spentPercent(week)}%` }" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import EcMoneyDisplay from '../../shared/form/money-field/EcMoneyDisplay.vue';
import { HighlightMode } from '../../shared/constants/highlightMode';
import { centsToDollars } from '../../shared/util/centsToDollars';
import { describeWeek, spentPercent, WEEK_OUTCOME_LABELS } from './weekLabels';
import { WeekOutcome } from './weeklyPacing.types';
import type { WeekPacing } from './weeklyPacing.types';

const { week } = defineProps<{ week: WeekPacing }>();

const description = computed(() => describeWeek(week));

const detail = computed(() => {
  if (description.value.outcome === WeekOutcome.Planned) {
    return 'If you stay on plan';
  }
  if (description.value.outcome === WeekOutcome.UsedUp) {
    return 'Allocation used up in earlier weeks';
  }
  return `${centsToDollars(week.spent)} spent of ${centsToDollars(week.allowance)}`;
});
</script>

<style scoped>
.week-result {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  min-width: 0;
}

.week-result__labels {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.25rem 0.75rem;
  font-size: 0.875rem;
}

.week-result__headline {
  font-weight: 600;
  color: var(--p-primary-700);
}

.week-result__detail {
  color: var(--p-text-muted-color);
}

.week-result__bar {
  height: 0.5rem;
  border-radius: 0.25rem;
  background-color: var(--p-surface-200);
  overflow: hidden;
}

.week-result__fill {
  height: 100%;
  border-radius: 0.25rem;
  background-color: var(--p-primary-500);
}

.week-result--over .week-result__headline {
  color: var(--p-orange-700);
}

.week-result--over .week-result__fill {
  background-color: var(--p-orange-500);
}

.week-result--used_up .week-result__headline,
.week-result--planned .week-result__headline {
  color: var(--p-text-muted-color);
}
</style>
