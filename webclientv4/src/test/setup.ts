import { config } from '@vue/test-utils';
import Tooltip from 'primevue/tooltip';

config.global.directives = {
  ...config.global.directives,
  tooltip: Tooltip,
};

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

// jsdom doesn't implement scrollIntoView (used by WeeklyPacingWeekPicker).
// Specs that assert on it replace this with their own vi.fn().
Element.prototype.scrollIntoView = () => {};
