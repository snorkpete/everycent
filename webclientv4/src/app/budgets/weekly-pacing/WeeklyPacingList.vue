<template>
  <div class="pacing-list">
    <section
      v-for="group in groups"
      :key="group.categoryId"
      class="pacing-group"
      data-testid="pacing-group"
    >
      <header class="pacing-group__header">
        <h2 class="pacing-group__name">{{ group.categoryName }}</h2>
        <span class="pacing-group__totals" data-testid="pacing-group-totals">
          <EcMoneyDisplay
            :model-value="totalsForWeek(group.rows, selectedWeekIndex).spent"
            :highlight-mode="HighlightMode.None"
          />
          spent of
          <EcMoneyDisplay
            :model-value="totalsForWeek(group.rows, selectedWeekIndex).allowance"
            :highlight-mode="HighlightMode.None"
          />
        </span>
      </header>
      <div
        v-for="row in group.rows"
        :key="row.allocation.id"
        class="pacing-row"
        data-testid="pacing-row"
      >
        <div class="pacing-row__name">
          <span class="pacing-row__allocation" data-testid="pacing-row-name">{{
            row.allocation.name
          }}</span>
          <span class="pacing-row__month" data-testid="pacing-row-month">
            Month:
            <EcMoneyDisplay :model-value="row.monthSpent" :highlight-mode="HighlightMode.None" />
            of
            <EcMoneyDisplay
              :model-value="row.allocation.amount"
              :highlight-mode="HighlightMode.None"
            />
          </span>
        </div>
        <WeeklyPacingWeekResult class="pacing-row__result" :week="row.weeks[selectedWeekIndex]" />
        <WeeklyPacingWeekStrip
          :weeks="row.weeks"
          :selected-index="selectedWeekIndex"
          @select="emit('selectWeek', $event)"
        />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import EcMoneyDisplay from '../../shared/form/money-field/EcMoneyDisplay.vue';
import { HighlightMode } from '../../shared/constants/highlightMode';
import WeeklyPacingWeekResult from './WeeklyPacingWeekResult.vue';
import WeeklyPacingWeekStrip from './WeeklyPacingWeekStrip.vue';
import { totalsForWeek } from './weeklyPacingSelectors';
import type { PacingGroup } from './weeklyPacing.types';

const { groups, selectedWeekIndex } = defineProps<{
  groups: PacingGroup[];
  selectedWeekIndex: number;
}>();

const emit = defineEmits<{ selectWeek: [index: number] }>();
</script>

<style scoped>
.pacing-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.pacing-group {
  border: 1px solid var(--p-surface-300);
  border-radius: 6px;
  background-color: var(--p-surface-0);
  overflow: hidden;
}

.pacing-group__header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  background-color: var(--p-primary-50);
  border-bottom: 1px solid var(--p-surface-200);
}

.pacing-group__name {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}

.pacing-group__totals {
  font-size: 0.875rem;
  color: var(--p-text-muted-color);
}

.pacing-row {
  display: grid;
  grid-template-columns: minmax(12rem, 1fr) minmax(16rem, 2fr) auto;
  align-items: center;
  gap: 1.5rem;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid var(--p-surface-100);
}

.pacing-row:last-child {
  border-bottom: none;
}

.pacing-row__name {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 0;
}

.pacing-row__allocation {
  font-weight: 500;
}

.pacing-row__month {
  font-size: 0.8125rem;
  color: var(--p-text-muted-color);
}
</style>
