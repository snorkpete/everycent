import { vi } from 'vitest';

// The notification spies every spec sees: setup.ts mocks useNotifications() to
// return this object and clears it before each test. Assert on it directly,
// e.g. expect(mockNotifications.error).toHaveBeenCalledWith('Failed to save').
export const mockNotifications = {
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
};
