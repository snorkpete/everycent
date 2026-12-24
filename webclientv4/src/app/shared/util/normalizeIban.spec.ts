import { describe, it, expect } from 'vitest';
import { normalizeIban } from './normalizeIban';

describe('normalizeIban', () => {
  it('removes spaces', () => {
    expect(normalizeIban('NL62 ABNA 0123 4567 89')).toEqual('NL62ABNA0123456789');
  });

  it('upper-cases the letters', () => {
    expect(normalizeIban('nl62abna0123456789')).toEqual('NL62ABNA0123456789');
  });
});
