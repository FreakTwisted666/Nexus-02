/**
 * Minimal Smoke Test
 */

import { describe, it, expect } from 'vitest';

describe('Environment Smoke Test', () => {
  it('should run basic tests', () => {
    expect(1 + 1).toBe(2);
  });

  it('should handle ES6 imports', () => {
    expect(typeof describe).toBe('function');
    expect(typeof it).toBe('function');
    expect(typeof expect).toBe('function');
  });
});
