<template>
  <Button
    v-tooltip="'Back to this budget'"
    icon="pi pi-arrow-left"
    outlined
    size="small"
    as="a"
    :href="budgetHref"
    data-testid="back-to-budget-link"
  />
  <WeeklyPacingModeToggle v-model="mode" />
</template>

<script setup lang="ts">
import Button from 'primevue/button';
import WeeklyPacingModeToggle from './WeeklyPacingModeToggle.vue';
import type { PacingMode } from './weeklyPacing.types';

const { budgetHref } = defineProps<{ budgetHref: string }>();

const mode = defineModel<PacingMode>('mode', { required: true });
</script>
