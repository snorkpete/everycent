<template>
  <SelectButton
    v-model="mode"
    :options="options"
    option-label="label"
    option-value="value"
    :allow-empty="false"
    size="small"
    aria-label="Pacing mode"
    data-testid="pacing-mode-toggle"
  />
</template>

<script setup lang="ts">
import SelectButton from 'primevue/selectbutton';
import { PacingMode } from './weeklyPacing.types';

const mode = defineModel<PacingMode>({ required: true });

const options = [
  { label: 'Rolling', value: PacingMode.Rolling },
  { label: 'Even split', value: PacingMode.EvenSplit },
];
</script>
