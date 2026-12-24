<template>
  <Button
    v-tooltip="tooltip"
    :icon="`pi ${icon}`"
    text
    severity="secondary"
    size="small"
    as="a"
    :href="href"
  />
</template>

<script setup lang="ts">
import Button from 'primevue/button';

// An icon-only link styled as a quiet toolbar button. Icon-only buttons always
// need a tooltip saying what they do. Attributes such as data-testid pass
// through to the link.
const { icon, tooltip, href } = defineProps<{
  // A PrimeIcons class, e.g. 'pi-calendar'.
  icon: string;
  tooltip: string;
  href: string;
}>();
</script>
