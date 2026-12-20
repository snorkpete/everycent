import { describe, it, expect, beforeEach } from 'vitest';
import { nextTick } from 'vue';
import { mount, VueWrapper } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';
import PrimeVue from 'primevue/config';
import SpecialEventForm from './SpecialEventForm.vue';
import type { SpecialEventData, SpecialEventFormData } from './specialEvent.types';

import { DialogStub } from '../../test/stubs';

function createWrapper(
  overrides: {
    visible?: boolean;
    specialEvent?: SpecialEventData | null;
  } = {},
): VueWrapper {
  return mount(SpecialEventForm, {
    props: {
      visible: overrides.visible ?? true,
      specialEvent: overrides.specialEvent ?? null,
    },
    global: {
      plugins: [PrimeVue, createPinia()],
      stubs: { Dialog: DialogStub },
    },
  });
}

function formDataOf(wrapper: VueWrapper): SpecialEventFormData {
  return (wrapper.vm as unknown as { formData: SpecialEventFormData }).formData;
}

function firstPayload(wrapper: VueWrapper, event: string): unknown {
  const calls = wrapper.emitted(event) ?? [];
  expect(calls.length).toBeGreaterThan(0);
  return calls[0]?.[0];
}

describe('SpecialEventForm', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  describe('dialog title', () => {
    it('shows "Add Special Event" when no specialEvent is provided', () => {
      const wrapper = createWrapper({ specialEvent: null });

      const dialog = wrapper.findComponent({ name: 'Dialog' });
      expect(dialog.props('header')).toBe('Add Special Event');
    });

    it('shows "Edit Special Event" when a specialEvent with id is provided', () => {
      const wrapper = createWrapper({
        specialEvent: { id: 1, name: 'Birthday', target_amount: 50000 },
      });

      const dialog = wrapper.findComponent({ name: 'Dialog' });
      expect(dialog.props('header')).toBe('Edit Special Event');
    });
  });

  describe('save button label', () => {
    it('shows "Add" when creating a new event', () => {
      const wrapper = createWrapper({ specialEvent: null });

      const saveBtn = wrapper.find('[data-testid="save-btn"]');
      expect(saveBtn.text()).toBe('Add');
    });

    it('shows "Save" when editing an existing event', () => {
      const wrapper = createWrapper({
        specialEvent: { id: 1, name: 'Birthday', target_amount: 50000 },
      });

      const saveBtn = wrapper.find('[data-testid="save-btn"]');
      expect(saveBtn.text()).toBe('Save');
    });
  });

  describe('form submission', () => {
    it('emits save with form data for a new event', async () => {
      const wrapper = createWrapper({ specialEvent: null });

      // The form fields are rendered inside the dialog stub
      // Simulate filling in data by triggering the internal state
      const formData = formDataOf(wrapper);
      formData.name = 'Wedding';
      formData.target_amount = 100000;
      formData.start_date = '2026-06-15';
      await nextTick();

      await wrapper.find('[data-testid="save-btn"]').trigger('click');

      expect(wrapper.emitted('save')).toBeTruthy();
      expect(firstPayload(wrapper, 'save')).toEqual({
        name: 'Wedding',
        target_amount: 100000,
        start_date: '2026-06-15',
      });
    });

    it('includes id when editing an existing event', async () => {
      const wrapper = createWrapper({
        specialEvent: { id: 5, name: 'Birthday', target_amount: 50000, start_date: '2026-06-15' },
      });

      await wrapper.find('[data-testid="save-btn"]').trigger('click');

      expect(wrapper.emitted('save')).toBeTruthy();
      expect(firstPayload(wrapper, 'save')).toMatchObject({ id: 5 });
    });
  });

  describe('save button disabled state', () => {
    it('is disabled when name is empty', () => {
      const wrapper = createWrapper({ specialEvent: null });

      const saveBtn = wrapper.find('[data-testid="save-btn"]');
      expect(saveBtn.attributes('disabled')).toBeDefined();
    });

    it('is disabled when the start date is empty', () => {
      const wrapper = createWrapper({
        specialEvent: { id: 1, name: 'Birthday', target_amount: 50000 },
      });

      const saveBtn = wrapper.find('[data-testid="save-btn"]');
      expect(saveBtn.attributes('disabled')).toBeDefined();
    });

    it('is enabled when name and start date are provided', async () => {
      const wrapper = createWrapper({
        specialEvent: { id: 1, name: 'Birthday', target_amount: 50000, start_date: '2026-06-15' },
      });

      const saveBtn = wrapper.find('[data-testid="save-btn"]');
      expect(saveBtn.attributes('disabled')).toBeUndefined();
    });
  });

  describe('cancel button', () => {
    it('emits update:visible with false', async () => {
      const wrapper = createWrapper();

      await wrapper.find('[data-testid="cancel-btn"]').trigger('click');

      expect(wrapper.emitted('update:visible')).toBeTruthy();
      expect(firstPayload(wrapper, 'update:visible')).toBe(false);
    });
  });

  describe('form reset on open', () => {
    it('resets form data when dialog becomes visible', async () => {
      const wrapper = createWrapper({
        visible: false,
        specialEvent: { id: 1, name: 'Birthday', target_amount: 50000, start_date: '2026-01-01' },
      });

      // Modify internal state
      const formData = formDataOf(wrapper);
      formData.name = 'Changed';
      await nextTick();

      // Simulate opening the dialog
      await wrapper.setProps({ visible: true });
      await nextTick();

      expect(formData.name).toBe('Birthday');
      expect(formData.target_amount).toBe(50000);
      expect(formData.start_date).toBe('2026-01-01');
    });

    it('resets to empty form when opening for a new event', async () => {
      const wrapper = createWrapper({
        visible: false,
        specialEvent: null,
      });

      const formData = formDataOf(wrapper);
      formData.name = 'Leftover';
      await nextTick();

      await wrapper.setProps({ visible: true });
      await nextTick();

      expect(formData.name).toBe('');
      expect(formData.target_amount).toBe(0);
      expect(formData.start_date).toBe('');
    });
  });
});
