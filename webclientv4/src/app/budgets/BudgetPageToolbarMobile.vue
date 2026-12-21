<template>
  <Button
    v-tooltip="'Back to budget list'"
    icon="pi pi-arrow-left"
    outlined
    size="small"
    data-testid="back-btn"
    @click="$emit('back')"
  />
  <Button
    v-tooltip="'View transactions for this budget'"
    icon="pi pi-list"
    text
    severity="secondary"
    size="small"
    as="a"
    :href="transactionsHref"
    data-testid="view-transactions-btn"
  />
  <Button
    v-if="weeklyPacingHref"
    v-tooltip="'See how this month\'s weekly allocations are pacing'"
    icon="pi pi-calendar"
    text
    severity="secondary"
    size="small"
    as="a"
    :href="weeklyPacingHref"
    data-testid="weekly-pacing-btn"
  />
</template>

<script setup lang="ts">
import Button from 'primevue/button';

defineProps<{
  transactionsHref: string;
  weeklyPacingHref?: string;
}>();

defineEmits<{
  back: [];
}>();
</script>
