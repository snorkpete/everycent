<template>
  <div class="pacing-list-mobile">
    <section
      v-for="group in groups"
      :key="group.categoryId"
      class="pacing-group"
      data-testid="pacing-group"
    >
      <h2 class="pacing-group__name">{{ group.categoryName }}</h2>
      <ul class="cards-list">
        <li
          v-for="row in group.rows"
          :key="row.allocation.id"
          class="pacing-card"
          data-testid="pacing-card"
          @click="toggleExpanded(row.allocation.id)"
        >
          <div class="card-main">
            <i
              class="pi card-chevron"
              :class="isExpanded(row.allocation.id) ? 'pi-chevron-down' : 'pi-chevron-right'"
            ></i>
            <span class="card-name" data-testid="pacing-row-name">{{ row.allocation.name }}</span>
          </div>
          <WeeklyPacingWeekResult :week="row.weeks[selectedWeekIndex]" />
          <div v-if="isExpanded(row.allocation.id)" class="card-detail" data-testid="card-detail">
            <span class="card-month" data-testid="pacing-row-month">
              Month:
              <EcMoneyDisplay :model-value="row.monthSpent" :highlight-mode="HighlightMode.None" />
              of
              <EcMoneyDisplay
                :model-value="row.allocation.amount"
                :highlight-mode="HighlightMode.None"
              />
            </span>
            <WeeklyPacingWeekStrip
              :weeks="row.weeks"
              :selected-index="selectedWeekIndex"
              @select="emit('selectWeek', $event)"
            />
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import EcMoneyDisplay from '../../shared/form/money-field/EcMoneyDisplay.vue';
import { HighlightMode } from '../../shared/constants/highlightMode';
import WeeklyPacingWeekResult from './WeeklyPacingWeekResult.vue';
import WeeklyPacingWeekStrip from './WeeklyPacingWeekStrip.vue';
import type { PacingGroup } from './useWeeklyPacing';

const { groups, selectedWeekIndex } = defineProps<{
  groups: PacingGroup[];
  selectedWeekIndex: number;
}>();

const emit = defineEmits<{ selectWeek: [index: number] }>();

const expandedIds = ref(new Set<number>());

function isExpanded(id: number): boolean {
  return expandedIds.value.has(id);
}

function toggleExpanded(id: number) {
  const next = new Set(expandedIds.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  expandedIds.value = next;
}
</script>

<style scoped>
.pacing-list-mobile {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.pacing-group {
  border: 1px solid var(--p-surface-300);
  border-radius: 6px;
  background-color: var(--p-surface-0);
  overflow: hidden;
}

.pacing-group__name {
  margin: 0;
  padding: 0.5rem 0.75rem;
  font-size: 0.9375rem;
  font-weight: 600;
  background-color: var(--p-primary-50);
  border-bottom: 1px solid var(--p-surface-200);
}

.cards-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.pacing-card {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.75rem;
  border-bottom: 1px solid var(--p-surface-200);
  cursor: pointer;
  user-select: none;
}

.pacing-card:last-child {
  border-bottom: none;
}

.pacing-card:active {
  background-color: var(--p-surface-100);
}

.card-main {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.card-chevron {
  color: var(--p-text-muted-color);
  font-size: 0.75rem;
}

.card-name {
  font-weight: 500;
}

.card-detail {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.card-month {
  font-size: 0.8125rem;
  color: var(--p-text-muted-color);
}
</style>
