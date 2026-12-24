<template>
  <div class="week-picker" role="group" aria-label="Choose a week" data-testid="week-picker">
    <button
      v-for="option in options"
      :key="option.index"
      ref="optionButtons"
      type="button"
      class="week-picker__option"
      :class="{ 'week-picker__option--selected': option.index === selectedIndex }"
      :aria-pressed="option.index === selectedIndex"
      data-testid="week-picker-option"
      @click="emit('select', option.index)"
    >
      <span class="week-picker__top">
        <span class="week-picker__label" data-testid="week-picker-label">{{ option.label }}</span>
        <span class="week-picker__tag" :class="tagClass(option)" data-testid="week-picker-tag">{{
          tagText(option)
        }}</span>
      </span>
      <span class="week-picker__range">{{ option.dateRange }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, useTemplateRef, watch } from 'vue';
import { WeekTiming } from './weeklyPacing.types';
import type { WeekOption } from './weeklyPacing.types';

const { options, selectedIndex } = defineProps<{
  options: WeekOption[];
  selectedIndex: number;
}>();

const emit = defineEmits<{ select: [index: number] }>();

const optionButtons = useTemplateRef<HTMLButtonElement[]>('optionButtons');

// On a narrow screen the row scrolls sideways: keep the selected week visible.
async function revealSelected() {
  await nextTick();
  optionButtons.value?.[selectedIndex]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

onMounted(revealSelected);
watch(() => selectedIndex, revealSelected);

function tagText(option: WeekOption): string {
  if (option.timing === WeekTiming.Current) {
    return 'This week';
  }
  if (option.timing === WeekTiming.Future) {
    return 'Planned';
  }
  return option.overCount > 0 ? `${option.overCount} over` : 'On track';
}

function tagClass(option: WeekOption): string {
  if (option.timing === WeekTiming.Current) {
    return 'week-picker__tag--current';
  }
  if (option.timing === WeekTiming.Past && option.overCount > 0) {
    return 'week-picker__tag--over';
  }
  return '';
}
</script>

<style scoped>
.week-picker {
  display: flex;
  flex-shrink: 0;
  gap: 0.5rem;
  overflow-x: auto;
  scroll-snap-type: x proximity;
  /* Room for the selected option's border when the row scrolls. */
  padding-bottom: 0.25rem;
}

.week-picker__option {
  flex: 1 0 auto;
  scroll-snap-align: start;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-height: 3.5rem;
  padding: 0.5rem 0.75rem;
  border: 2px solid var(--p-surface-200);
  border-radius: 0.5rem;
  background-color: var(--p-surface-0);
  color: var(--p-text-color);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.week-picker__option--selected {
  border-color: var(--p-primary-600);
  background-color: var(--p-primary-50);
}

.week-picker__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}

.week-picker__label {
  font-weight: 600;
}

.week-picker__tag {
  font-size: 0.75rem;
  color: var(--p-text-muted-color);
}

.week-picker__tag--current {
  padding: 0.0625rem 0.5rem;
  border-radius: 999px;
  background-color: var(--p-primary-600);
  color: var(--p-primary-contrast-color);
  font-weight: 600;
}

.week-picker__tag--over {
  color: var(--p-orange-700);
  font-weight: 600;
}

.week-picker__range {
  white-space: nowrap;
  font-size: 0.8125rem;
  color: var(--p-text-muted-color);
}
</style>
