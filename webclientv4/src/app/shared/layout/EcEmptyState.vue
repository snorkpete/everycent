<template>
  <div class="ec-empty-state" data-testid="empty-state">
    <slot />
  </div>
</template>

<style scoped>
.ec-empty-state {
  padding: 2rem;
  text-align: center;
  color: var(--p-text-muted-color);
  border: 1px solid var(--p-surface-300);
  border-radius: 6px;
  background-color: var(--p-surface-0);
}
</style>
