<template>
  <div class="week-strip" role="group" aria-label="Weeks" data-testid="week-strip">
    <button
      v-for="(week, index) in weeks"
      :key="index"
      v-tooltip="describe(week, index)"
      type="button"
      class="week-strip__cell"
      :class="[
        `week-strip__cell--${week.status}`,
        {
          'week-strip__cell--current': week.timing === WeekTiming.Current,
          'week-strip__cell--selected': index === selectedIndex,
        },
      ]"
      :aria-label="describe(week, index)"
      :aria-pressed="index === selectedIndex"
      data-testid="week-strip-cell"
      @click.stop="emit('select', index)"
    >
      W{{ index + 1 }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { centsToDollars } from '../../shared/util/centsToDollars';
import { WeekStatus, WeekTiming, type WeekPacing } from './weeklyPacing.types';

const { weeks, selectedIndex } = defineProps<{
  weeks: WeekPacing[];
  selectedIndex: number;
}>();

const emit = defineEmits<{ select: [index: number] }>();

function describe(week: WeekPacing, index: number): string {
  const label = `Week ${index + 1}`;
  if (week.status === WeekStatus.Planned) {
    return `${label}: ${centsToDollars(week.allowance)} planned`;
  }
  return `${label}: ${centsToDollars(week.spent)} spent of ${centsToDollars(week.allowance)}`;
}
</script>

<style scoped>
.week-strip {
  display: flex;
  gap: 0.25rem;
}

.week-strip__cell {
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 0.5rem;
  border: 2px solid transparent;
  background-color: var(--p-primary-100);
  color: var(--p-primary-800);
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
}

.week-strip__cell--over {
  background-color: var(--p-orange-100);
  color: var(--p-orange-800);
}

.week-strip__cell--used_up {
  background-color: var(--p-surface-200);
  color: var(--p-surface-700);
}

.week-strip__cell--planned {
  background-color: var(--p-surface-50);
  color: var(--p-text-muted-color);
  border: 1px dashed var(--p-surface-400);
}

.week-strip__cell--current {
  border: 2px solid var(--p-primary-600);
}

.week-strip__cell--selected {
  box-shadow:
    0 0 0 2px var(--p-surface-0),
    0 0 0 4px var(--p-surface-900);
}
</style>
