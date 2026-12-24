<template>
  <i
    class="pi ec-expand-chevron"
    :class="expanded ? 'pi-chevron-down' : 'pi-chevron-right'"
    aria-hidden="true"
    data-testid="expand-chevron"
  ></i>
</template>

<script setup lang="ts">
// The arrow on a tap-to-expand card: right when collapsed, down when expanded.
const { expanded } = defineProps<{ expanded: boolean }>();
</script>

<style scoped>
.ec-expand-chevron {
  color: var(--p-text-muted-color);
  font-size: 0.75rem;
}
</style>
