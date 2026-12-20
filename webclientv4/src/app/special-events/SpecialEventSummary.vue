<template>
  <div class="summary-grid">
    <span class="summary-item" data-testid="summary-target">
      <span class="summary-label">Target</span>
      <EcMoneyDisplay :model-value="target" highlight-mode="none" />
    </span>
    <span class="summary-item" data-testid="summary-allocated">
      <span class="summary-label">Allocated</span>
      <EcMoneyDisplay :model-value="allocated" highlight-mode="none" />
    </span>
    <span class="summary-item" data-testid="summary-unallocated">
      <span class="summary-label">Unallocated</span>
      <EcMoneyDisplay :model-value="target - allocated" highlight-mode="balance" />
    </span>
    <span class="summary-item" data-testid="summary-spent">
      <span class="summary-label">Spent</span>
      <EcMoneyDisplay :model-value="spent" highlight-mode="none" />
    </span>
    <span class="summary-item" data-testid="summary-remaining">
      <span class="summary-label">Remaining</span>
      <EcMoneyDisplay :model-value="target - spent" highlight-mode="balance" />
    </span>
    <span v-if="startDate" class="summary-item" data-testid="summary-date">
      <span class="summary-label">Start</span>
      <span>{{ formatDate(startDate) }}</span>
    </span>
  </div>
</template>

<!--
  SpecialEventSummary — the event's headline figures, shared by the detail page,
  its mobile layout and the allocations editor so they always read the same.

  - Target: the figure typed in for the event.
  - Allocated: total budgeted on the event's allocations.
  - Unallocated: Target − Allocated, the room in the target not yet given to allocations.
  - Spent: net spent on the event's allocations.
  - Remaining: Target − Spent.
-->
<script setup lang="ts">
import EcMoneyDisplay from '../shared/form/money-field/EcMoneyDisplay.vue';
import { formatDate } from '../shared/util/formatDate';

defineProps<{
  target: number;
  allocated: number;
  spent: number;
  startDate?: string;
}>();
</script>

<style scoped>
.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
  gap: 0.5rem 1.5rem;
}

.summary-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.125rem;
}

.summary-label {
  font-size: 0.75rem;
  color: var(--p-text-muted-color);
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
</style>
