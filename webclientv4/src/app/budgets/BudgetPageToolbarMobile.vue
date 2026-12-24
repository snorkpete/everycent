<template>
  <Button
    v-tooltip="'Back to budget list'"
    icon="pi pi-arrow-left"
    outlined
    size="small"
    data-testid="back-btn"
    @click="$emit('back')"
  />
  <EcIconLinkButton
    icon="pi-list"
    tooltip="View transactions for this budget"
    :href="transactionsHref"
    data-testid="view-transactions-btn"
  />
  <EcIconLinkButton
    v-if="weeklyPacingHref"
    icon="pi-calendar"
    tooltip="See how this month's weekly allocations are pacing"
    :href="weeklyPacingHref"
    data-testid="weekly-pacing-btn"
  />
</template>

<script setup lang="ts">
import Button from 'primevue/button';
import EcIconLinkButton from '../shared/controls/EcIconLinkButton.vue';

defineProps<{
  transactionsHref: string;
  weeklyPacingHref?: string;
}>();

defineEmits<{
  back: [];
}>();
</script>
