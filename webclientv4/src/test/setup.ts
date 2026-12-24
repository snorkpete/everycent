import { config } from '@vue/test-utils';
import Tooltip from 'primevue/tooltip';
import { beforeEach, vi } from 'vitest';
import { mockNotifications } from './mockNotifications';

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

// Specs never talk to the real server: every spec gets a mocked apiGateway.
// Set responses with buildApiGatewayMock(). The gateway's own spec opts out
// with vi.unmock().
vi.mock('../api/api-gateway', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn(), patch: vi.fn() },
}));

// Notifications show as toasts, which unit specs can't see; assert on
// mockNotifications instead. useNotifications' own spec opts out with vi.unmock().
// vi.mock is hoisted above the imports, so the factory loads the spies itself.
vi.mock('../app/notifications/useNotifications', async () => {
  const spies = await import('./mockNotifications');
  return { useNotifications: () => spies.mockNotifications };
});

beforeEach(() => {
  Object.values(mockNotifications).forEach((spy) => spy.mockClear());
});
