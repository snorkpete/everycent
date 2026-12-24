<template>
  <!-- display: contents lets these children sit directly in the page's column layout. -->
  <div class="budget-view">
    <WeeklyPacingModeExplainer :mode="mode" />
    <WeeklyPacingWeekPicker
      :options="weekOptions"
      :selected-index="selectedWeekIndex"
      @select="selectWeek"
    />
    <WeeklyPacingSummary
      :week="weekOptions[selectedWeekIndex]"
      :totals="totalsForWeek(pacing, selectedWeekIndex)"
    />
    <WeeklyPacingListMobile
      v-if="isMobile"
      :groups="groups"
      :selected-week-index="selectedWeekIndex"
      @select-week="selectWeek"
    />
    <WeeklyPacingList
      v-else
      :groups="groups"
      :selected-week-index="selectedWeekIndex"
      @select-week="selectWeek"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, toRef } from 'vue';
import { useResponsive } from '../../shared/composables/useResponsive';
import { useWeeklyPacing } from './useWeeklyPacing';
import { totalsForWeek } from './weeklyPacingSelectors';
import { todayIsoDate } from './weekLabels';
import type { PacingMode, WeeklyBudgetData } from './weeklyPacing.types';
import type { AllocationCategoryData } from '../../allocation-categories/allocationCategory.types';
import WeeklyPacingModeExplainer from './WeeklyPacingModeExplainer.vue';
import WeeklyPacingWeekPicker from './WeeklyPacingWeekPicker.vue';
import WeeklyPacingSummary from './WeeklyPacingSummary.vue';
import WeeklyPacingList from './WeeklyPacingList.vue';
import WeeklyPacingListMobile from './WeeklyPacingListMobile.vue';

// The pacing for a loaded budget that has weekly allocations: the week picker,
// that week's summary, and a row per allocation.
const props = defineProps<{
  budget: WeeklyBudgetData;
  categories: AllocationCategoryData[];
  mode: PacingMode;
}>();

const { isMobile } = useResponsive();

const { pacing, currentWeekIndex, weekOptions, groups } = useWeeklyPacing({
  budget: toRef(props, 'budget'),
  categories: toRef(props, 'categories'),
  mode: toRef(props, 'mode'),
  today: ref(todayIsoDate()),
});

// Opens on the current week until a week is picked.
const pickedWeekIndex = ref<number | null>(null);
const selectedWeekIndex = computed(() => pickedWeekIndex.value ?? currentWeekIndex.value);

function selectWeek(index: number) {
  pickedWeekIndex.value = index;
}
</script>

<style scoped>
.budget-view {
  display: contents;
}
</style>
