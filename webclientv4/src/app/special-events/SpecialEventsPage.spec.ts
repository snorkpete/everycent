import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import type { Pinia } from 'pinia';
import PrimeVue from 'primevue/config';
import SpecialEventsPage from './SpecialEventsPage.vue';
import { specialEventApi } from './specialEventApi';
import { useHeadingStore } from '../toolbar/headingStore';
import { buildSpecialEvent, buildSpecialEventAllocation } from '../../test/factories';
import { DialogStub } from '../../test/stubs';
import AllocationTransactionsDialog from '../shared/AllocationTransactionsDialog.vue';

vi.mock('./specialEventApi', () => ({
  specialEventApi: {
    getAll: vi.fn(),
    getOne: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    updateAllocations: vi.fn(),
  },
}));

vi.mock('../budgets/budgetApi', () => ({
  budgetApi: {
    getTransactionsForAllocation: vi.fn().mockResolvedValue([]),
  },
}));

const mockIsMobile = vi.hoisted(() => ({ value: false }));
vi.mock('../shared/composables/useResponsive', async () => {
  const { computed } = await import('vue');
  return { useResponsive: () => ({ isMobile: computed(() => mockIsMobile.value) }) };
});

const mockNotifyError = vi.fn();
const mockNotifySuccess = vi.fn();
vi.mock('../notifications/useNotifications', () => ({
  useNotifications: () => ({
    error: mockNotifyError,
    success: mockNotifySuccess,
    info: vi.fn(),
  }),
}));

const mockPush = vi.fn();
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useRoute: () => ({ path: '/special-events', query: {} }),
}));

// Stub useConfirm — capture the last require call so tests can invoke accept/reject
let lastConfirmCall: { accept?: () => void; reject?: () => void } = {};
vi.mock('primevue/useconfirm', () => ({
  useConfirm: () => ({
    require: (opts: { accept?: () => void; reject?: () => void }) => {
      lastConfirmCall = opts;
    },
  }),
}));

const event1 = buildSpecialEvent({
  id: 1,
  name: 'Birthday Party',
  target_amount: 50000,
  allocated_amount: 45000,
  spent_amount: 30000,
  start_date: '2026-06-15',
  allocations: [
    buildSpecialEventAllocation({ id: 11, name: 'Cake', budget_name: 'Jun 2026' }),
    buildSpecialEventAllocation({ id: 12, name: 'Venue', budget_name: 'Jun 2026' }),
  ],
});

const event2 = buildSpecialEvent({
  id: 2,
  name: 'Wedding',
  target_amount: 200000,
  allocated_amount: 180000,
  spent_amount: 250000,
  start_date: '2026-12-01',
  allocations: [],
});

const FormStub = {
  name: 'SpecialEventForm',
  template: '<div data-testid="event-form" />',
  props: ['visible', 'specialEvent'],
  emits: ['update:visible', 'save'],
};

const ConfirmDialogStub = {
  name: 'ConfirmDialog',
  template: '<div data-testid="confirm-dialog" />',
};

function createWrapper(pinia: Pinia): VueWrapper {
  return mount(SpecialEventsPage, {
    global: {
      plugins: [PrimeVue, pinia],
      stubs: {
        SpecialEventForm: FormStub,
        ConfirmDialog: ConfirmDialogStub,
        Dialog: DialogStub,
      },
    },
  });
}

describe('SpecialEventsPage', () => {
  let pinia: Pinia;

  beforeEach(() => {
    pinia = createPinia();
    setActivePinia(pinia);
    vi.clearAllMocks();
    lastConfirmCall = {};
    mockIsMobile.value = false;
    vi.mocked(specialEventApi.getAll).mockResolvedValue([event1, event2]);
    vi.mocked(specialEventApi.create).mockResolvedValue(event1);
    vi.mocked(specialEventApi.update).mockResolvedValue(event1);
    vi.mocked(specialEventApi.delete).mockResolvedValue(undefined as never);
  });

  describe('on mount', () => {
    it('sets the page heading to "Special Events"', async () => {
      createWrapper(pinia);
      await flushPromises();

      const headingStore = useHeadingStore();
      expect(headingStore.heading).toBe('Special Events');
    });

    it('calls specialEventApi.getAll on mount', async () => {
      createWrapper(pinia);
      await flushPromises();

      expect(specialEventApi.getAll).toHaveBeenCalled();
    });
  });

  describe('data table', () => {
    it('renders event names', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      expect(wrapper.text()).toContain('Birthday Party');
      expect(wrapper.text()).toContain('Wedding');
    });

    it('renders the target, allocated and spent totals', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      const firstRow = wrapper.findAll('[data-testid="events-table"] tbody tr')[0];
      expect(firstRow.text()).toContain('500.00');
      expect(firstRow.text()).toContain('450.00');
      expect(firstRow.text()).toContain('300.00');
    });

    it('renders remaining as target minus spent', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      // event1: 50000 - 30000 = 20000; event2: 200000 - 250000 = -50000
      expect(wrapper.find('[data-testid="remaining-1"]').text()).toContain('200.00');
      expect(wrapper.find('[data-testid="remaining-2"]').text()).toContain('-500.00');
    });

    it('labels the money columns Target, Allocated, Spent and Remaining', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      const headers = wrapper.findAll('th').map((th) => th.text());
      expect(headers).toEqual(
        expect.arrayContaining(['Target', 'Allocated', 'Spent', 'Remaining']),
      );
    });

    it('right-aligns the money columns, headers included', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      const moneyHeaders = wrapper.findAll('th.col-money').map((th) => th.text());
      expect(moneyHeaders).toEqual(['Target', 'Allocated', 'Spent', 'Remaining']);
    });
  });

  describe('show transactions button', () => {
    it('is shown only for events that have allocations', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      expect(wrapper.find('[data-testid="show-transactions-btn-1"]').exists()).toBe(true);
      expect(wrapper.find('[data-testid="show-transactions-btn-2"]').exists()).toBe(false);
    });

    it("opens the transactions dialog with all of the event's allocations", async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      await wrapper.find('[data-testid="show-transactions-btn-1"]').trigger('click');

      const dialog = wrapper.findComponent(AllocationTransactionsDialog);
      expect(dialog.props('visible')).toBe(true);
      expect(dialog.props('allocationName')).toBe('Birthday Party');
      expect(dialog.props('allocations')).toEqual([
        { id: 11, name: 'Cake', label: 'Cake · Jun 2026' },
        { id: 12, name: 'Venue', label: 'Venue · Jun 2026' },
      ]);
    });

    it("opens the dialog when the mobile list asks for an event's transactions", async () => {
      mockIsMobile.value = true;
      const wrapper = createWrapper(pinia);
      await flushPromises();

      await wrapper
        .findComponent({ name: 'SpecialEventsListMobile' })
        .vm.$emit('transactions', event1);

      const dialog = wrapper.findComponent(AllocationTransactionsDialog);
      expect(dialog.props('visible')).toBe(true);
      expect(dialog.props('allocations')).toHaveLength(2);
    });

    it('closes the dialog when it asks to', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();
      await wrapper.find('[data-testid="show-transactions-btn-1"]').trigger('click');

      const dialog = wrapper.findComponent(AllocationTransactionsDialog);
      await dialog.vm.$emit('update:visible', false);

      expect(dialog.props('visible')).toBe(false);
    });
  });

  describe('event name link', () => {
    it('navigates to the event detail page when clicked', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      await wrapper.find('[data-testid="event-link-1"]').trigger('click');

      expect(mockPush).toHaveBeenCalledWith({ name: 'special-event-detail', params: { id: 1 } });
    });
  });

  describe('edit button', () => {
    it('opens the form dialog with the selected event', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      await wrapper.find('[data-testid="edit-btn-1"]').trigger('click');

      const form = wrapper.findComponent({ name: 'SpecialEventForm' });
      expect(form.props('visible')).toBe(true);
      expect(form.props('specialEvent')).toEqual(event1);
    });

    it('has a tooltip', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      const editBtn = wrapper.find('[data-testid="edit-btn-1"]');
      expect(editBtn.attributes('data-pd-tooltip')).toBeTruthy();
    });
  });

  describe('add button', () => {
    it('opens the form dialog with null event', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      await wrapper.find('[data-testid="add-btn"]').trigger('click');

      const form = wrapper.findComponent({ name: 'SpecialEventForm' });
      expect(form.props('visible')).toBe(true);
      expect(form.props('specialEvent')).toBeNull();
    });
  });

  describe('delete button', () => {
    it('opens the delete confirmation via useConfirm', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      await wrapper.find('[data-testid="delete-btn-1"]').trigger('click');

      expect(lastConfirmCall.accept).toBeDefined();
    });

    it('has a tooltip', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      const deleteBtn = wrapper.find('[data-testid="delete-btn-1"]');
      expect(deleteBtn.attributes('data-pd-tooltip')).toBeTruthy();
    });
  });

  describe('confirm delete', () => {
    it('calls specialEventApi.delete and shows success notification when confirmed', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      await wrapper.find('[data-testid="delete-btn-1"]').trigger('click');

      // Invoke the accept callback (user clicked Delete)
      await lastConfirmCall.accept?.();
      await flushPromises();

      expect(specialEventApi.delete).toHaveBeenCalledWith(1);
      expect(specialEventApi.getAll).toHaveBeenCalledTimes(2); // once on mount, once after delete
      expect(mockNotifySuccess).toHaveBeenCalledWith('Special event deleted');
    });

    it('shows error notification when delete fails', async () => {
      vi.mocked(specialEventApi.delete).mockRejectedValue(new Error('Server error'));

      const wrapper = createWrapper(pinia);
      await flushPromises();

      await wrapper.find('[data-testid="delete-btn-1"]').trigger('click');
      await lastConfirmCall.accept?.();
      await flushPromises();

      expect(mockNotifyError).toHaveBeenCalledWith('Server error');
    });

    it('does not delete when rejection (cancel) occurs', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      await wrapper.find('[data-testid="delete-btn-1"]').trigger('click');

      // Do not call accept — just verify delete was not called
      expect(specialEventApi.delete).not.toHaveBeenCalled();
    });
  });

  describe('form submission', () => {
    it('calls specialEventApi.create for a new event and shows success', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      await wrapper.find('[data-testid="add-btn"]').trigger('click');

      const form = wrapper.findComponent({ name: 'SpecialEventForm' });
      const newEventData = { name: 'New Event', target_amount: 10000 };
      await form.vm.$emit('save', newEventData);
      await flushPromises();

      expect(specialEventApi.create).toHaveBeenCalledWith(newEventData);
      expect(specialEventApi.getAll).toHaveBeenCalledTimes(2); // once on mount, once after create
      expect(mockNotifySuccess).toHaveBeenCalledWith('Special event created');
      expect(form.props('visible')).toBe(false);
    });

    it('calls specialEventApi.update for an existing event and shows success', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      await wrapper.find('[data-testid="edit-btn-1"]').trigger('click');

      const form = wrapper.findComponent({ name: 'SpecialEventForm' });
      const updatedData = { id: 1, name: 'Updated Birthday', target_amount: 60000 };
      await form.vm.$emit('save', updatedData);
      await flushPromises();

      expect(specialEventApi.update).toHaveBeenCalledWith(1, {
        name: 'Updated Birthday',
        target_amount: 60000,
      });
      expect(specialEventApi.getAll).toHaveBeenCalledTimes(2); // once on mount, once after update
      expect(mockNotifySuccess).toHaveBeenCalledWith('Special event updated');
      expect(form.props('visible')).toBe(false);
    });

    it('shows error notification when create fails', async () => {
      vi.mocked(specialEventApi.create).mockRejectedValue(new Error('Server error'));

      const wrapper = createWrapper(pinia);
      await flushPromises();

      await wrapper.find('[data-testid="add-btn"]').trigger('click');

      const form = wrapper.findComponent({ name: 'SpecialEventForm' });
      await form.vm.$emit('save', { name: 'Failing Event' });
      await flushPromises();

      expect(mockNotifyError).toHaveBeenCalledWith('Server error');
      expect(form.props('visible')).toBe(true);
    });

    it('shows error notification when update fails', async () => {
      vi.mocked(specialEventApi.update).mockRejectedValue(new Error('Server error'));

      const wrapper = createWrapper(pinia);
      await flushPromises();

      await wrapper.find('[data-testid="edit-btn-1"]').trigger('click');

      const form = wrapper.findComponent({ name: 'SpecialEventForm' });
      await form.vm.$emit('save', { id: 1, name: 'Fail Update' });
      await flushPromises();

      expect(mockNotifyError).toHaveBeenCalledWith('Server error');
      expect(form.props('visible')).toBe(true);
    });
  });

  describe('refresh button', () => {
    it('calls specialEventApi.getAll', async () => {
      const wrapper = createWrapper(pinia);
      await flushPromises();

      await wrapper.find('[data-testid="refresh-btn"]').trigger('click');
      await flushPromises();

      expect(specialEventApi.getAll).toHaveBeenCalledTimes(2); // once on mount, once on refresh
    });

    it('is disabled while loading', async () => {
      // Make getAll hang so loading stays true
      vi.mocked(specialEventApi.getAll).mockReturnValue(new Promise(() => {}));

      const wrapper = createWrapper(pinia);
      // Don't flush — loading is still in progress
      // Need a tick for the component to render with loading state
      await flushPromises().catch(() => {});

      const refreshBtn = wrapper.find('[data-testid="refresh-btn"]');
      expect(refreshBtn.attributes('data-p-disabled')).toBe('true');
    });
  });
});
