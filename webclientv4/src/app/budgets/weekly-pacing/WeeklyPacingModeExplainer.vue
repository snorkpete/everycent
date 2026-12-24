<template>
  <p class="mode-explainer" data-testid="mode-explainer">{{ explanations[mode] }}</p>
</template>

<script setup lang="ts">
import { PacingMode } from './weeklyPacing.types';

// One line under the toolbar saying how the chosen mode sets each week's allowance.
const { mode } = defineProps<{ mode: PacingMode }>();

const explanations: Record<PacingMode, string> = {
  [PacingMode.Rolling]:
    "Rolling: each week gets its share (by days) of what's left, so overspending shrinks the weeks that follow.",
  [PacingMode.EvenSplit]:
    "Even split: each week gets a fixed share (by days) of the whole allocation. Overspending is flagged but doesn't change later weeks.",
};
</script>

<style scoped>
.mode-explainer {
  margin: 0;
  font-size: 0.875rem;
  color: var(--p-text-muted-color);
}
</style>
