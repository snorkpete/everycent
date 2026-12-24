<template>
  <EcPageLayout page-name="special-events" variant="fixed">
    <template #toolbar>
      <Button
        v-tooltip="'Create a new special event'"
        :label="isMobile ? undefined : 'Add Special Event'"
        :icon="isMobile ? 'pi pi-plus' : undefined"
        data-testid="add-btn"
        @click="addEvent"
      />
      <Button
        v-tooltip="'Reload the special events list'"
        :label="isMobile ? undefined : 'Refresh'"
        :icon="isMobile ? 'pi pi-refresh' : undefined"
        severity="secondary"
        data-testid="refresh-btn"
        :loading="store.loading"
        @click="refresh"
      />
    </template>

    <SpecialEventsListMobile
      v-if="isMobile"
      :special-events="store.specialEvents"
      @view="viewEvent"
      @edit="editEvent"
      @delete="confirmDelete"
      @transactions="showTransactions"
    />

    <div v-else class="scroll-content">
      <DataTable :value="store.specialEvents" data-testid="events-table">
        <Column field="name" header="Name">
          <template #body="{ data }">
            <a class="event-link" :data-testid="`event-link-${data.id}`" @click="viewEvent(data)">
              {{ data.name }}
            </a>
          </template>
        </Column>
        <Column field="start_date" header="Start Date">
          <template #body="{ data }">
            {{ formatDate(data.start_date) }}
          </template>
        </Column>
        <Column field="target_amount" header="Target" class="col-money">
          <template #body="{ data }">
            <EcMoneyDisplay :model-value="data.target_amount ?? 0" highlight-mode="none" />
          </template>
        </Column>
        <Column field="allocated_amount" header="Allocated" class="col-money">
          <template #body="{ data }">
            <EcMoneyDisplay :model-value="data.allocated_amount ?? 0" highlight-mode="none" />
          </template>
        </Column>
        <Column field="spent_amount" header="Spent" class="col-money">
          <template #body="{ data }">
            <span class="spent-cell">
              <EcShowTransactionsButton
                v-if="data.allocations?.length"
                :data-testid="`show-transactions-btn-${data.id}`"
                @click="showTransactions(data)"
              />
              <EcMoneyDisplay :model-value="data.spent_amount ?? 0" highlight-mode="none" />
            </span>
          </template>
        </Column>
        <Column header="Remaining" class="col-money">
          <template #body="{ data }">
            <EcMoneyDisplay
              :data-testid="`remaining-${data.id}`"
              :model-value="calculateRemaining(data)"
              highlight-mode="balance"
            />
          </template>
        </Column>
        <Column header="Actions" style="width: 120px; text-align: center">
          <template #body="{ data }">
            <Button
              v-tooltip="'Edit special event'"
              icon="pi pi-pencil"
              text
              severity="secondary"
              size="small"
              :data-testid="`edit-btn-${data.id}`"
              @click="editEvent(data)"
            />
            <Button
              v-tooltip="'Delete special event'"
              icon="pi pi-trash"
              text
              severity="danger"
              size="small"
              :data-testid="`delete-btn-${data.id}`"
              @click="confirmDelete(data)"
            />
          </template>
        </Column>
      </DataTable>
    </div>

    <SpecialEventForm
      :visible="formVisible"
      :special-event="selectedEvent"
      @update:visible="formVisible = $event"
      @save="onSubmit"
    />

    <AllocationTransactionsDialog
      :visible="dialogVisible"
      :allocation-id="0"
      :allocation-name="dialogEventName"
      :allocations="dialogAllocations"
      :fetch-transactions="budgetApi.getTransactionsForAllocation"
      @update:visible="dialogVisible = $event"
    />

    <ConfirmDialog />
  </EcPageLayout>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import EcPageLayout from '../shared/layout/EcPageLayout.vue';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import Button from 'primevue/button';
import ConfirmDialog from 'primevue/confirmdialog';
import { useConfirm } from 'primevue/useconfirm';
import { useHeadingStore } from '../toolbar/headingStore';
import { useSpecialEventStore } from './specialEventStore';
import { useNotifications } from '../notifications/useNotifications';
import { useResponsive } from '../shared/composables/useResponsive';
import { formatDate } from '../shared/util/formatDate';
import EcMoneyDisplay from '../shared/form/money-field/EcMoneyDisplay.vue';
import SpecialEventForm from './SpecialEventForm.vue';
import SpecialEventsListMobile from './SpecialEventsListMobile.vue';
import EcShowTransactionsButton from '../shared/EcShowTransactionsButton.vue';
import AllocationTransactionsDialog from '../shared/AllocationTransactionsDialog.vue';
import { budgetApi } from '../budgets/budgetApi';
import { eventTransactionsDialogAllocations } from './eventTransactionsDialogAllocations';
import type { TransactionsDialogAllocation } from '../shared/allocationTransactions.types';
import type { SpecialEventData } from './specialEvent.types';

const router = useRouter();
const store = useSpecialEventStore();
const headingStore = useHeadingStore();
const notifications = useNotifications();
const confirm = useConfirm();
const { isMobile } = useResponsive();

const formVisible = ref(false);
const selectedEvent = ref<SpecialEventData | null>(null);
const dialogVisible = ref(false);
const dialogEventName = ref('');
const dialogAllocations = ref<TransactionsDialogAllocation[]>([]);

onMounted(() => {
  headingStore.setHeading('Special Events');
  refresh();
});

function refresh() {
  store.fetchAll();
}

function addEvent() {
  selectedEvent.value = null;
  formVisible.value = true;
}

function editEvent(event: SpecialEventData) {
  selectedEvent.value = event;
  formVisible.value = true;
}

function viewEvent(event: SpecialEventData) {
  router.push({ name: 'special-event-detail', params: { id: event.id } });
}

function confirmDelete(event: SpecialEventData) {
  confirm.require({
    header: 'Confirm Delete',
    message: `Are you sure you want to delete "${event.name}"?`,
    acceptLabel: 'Delete',
    rejectLabel: 'Cancel',
    acceptClass: 'p-button-danger',
    accept: () => deleteEvent(event),
  });
}

async function deleteEvent(event: SpecialEventData) {
  if (!event.id) {
    return;
  }
  try {
    await store.remove(event.id);
    notifications.success('Special event deleted');
  } catch {
    notifications.error(store.error ?? 'Failed to delete special event');
  }
}

async function onSubmit(data: Partial<SpecialEventData>) {
  try {
    if (data.id) {
      const { id, ...payload } = data;
      await store.update(id, payload);
      notifications.success('Special event updated');
    } else {
      await store.create(data);
      notifications.success('Special event created');
    }
    formVisible.value = false;
  } catch {
    notifications.error(store.error ?? 'Failed to save special event');
  }
}

function calculateRemaining(event: SpecialEventData): number {
  return (event.target_amount ?? 0) - (event.spent_amount ?? 0);
}

function showTransactions(event: SpecialEventData) {
  dialogEventName.value = event.name ?? '';
  dialogAllocations.value = eventTransactionsDialogAllocations(event);
  dialogVisible.value = true;
}
</script>

<style scoped>
.scroll-content {
  flex: 1;
  overflow: auto;
  min-height: 0;
}

.event-link {
  color: var(--p-primary-color);
  cursor: pointer;
  text-decoration: none;
}

.event-link:hover {
  text-decoration: underline;
}

.spent-cell {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.25rem;
}

.spent-cell :deep(.p-button) {
  opacity: 0;
  transition: opacity 0.15s ease;
}

.spent-cell:hover :deep(.p-button) {
  opacity: 1;
}
</style>
