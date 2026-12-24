import { describe, it, expect } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import PrimeVue from 'primevue/config';
import WeeklyPacingModeToggle from './WeeklyPacingModeToggle.vue';
import { PacingMode } from './weeklyPacing.types';

function createWrapper(): VueWrapper {
  return mount(WeeklyPacingModeToggle, {
    props: { modelValue: PacingMode.Rolling },
    global: { plugins: [PrimeVue] },
  });
}

async function choose(wrapper: VueWrapper, label: string) {
  const button = wrapper.findAll('button').find((b) => b.text() === label);
  await button?.trigger('click');
}

describe('WeeklyPacingModeToggle', () => {
  it('offers Rolling and Even split', () => {
    expect(
      createWrapper()
        .findAll('button')
        .map((b) => b.text()),
    ).toEqual(['Rolling', 'Even split']);
  });

  it('switches the mode when the other option is chosen', async () => {
    const wrapper = createWrapper();

    await choose(wrapper, 'Even split');

    expect(wrapper.emitted('update:modelValue')).toEqual([[PacingMode.EvenSplit]]);
  });
});
