import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import WeeklyPacingModeExplainer from './WeeklyPacingModeExplainer.vue';
import { PacingMode } from './weeklyPacing.types';

function explanationFor(mode: PacingMode): string {
  return mount(WeeklyPacingModeExplainer, { props: { mode } }).text();
}

describe('WeeklyPacingModeExplainer', () => {
  it('explains rolling mode', () => {
    expect(explanationFor(PacingMode.Rolling)).toContain(
      "Rolling: each week gets its share (by days) of what's left",
    );
  });

  it('explains even split mode', () => {
    expect(explanationFor(PacingMode.EvenSplit)).toContain(
      'Even split: each week gets a fixed share',
    );
  });
});
