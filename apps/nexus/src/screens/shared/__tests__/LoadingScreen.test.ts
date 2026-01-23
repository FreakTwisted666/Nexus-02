/**
 * LoadingScreen Module Tests
 *
 * Tests that verify the LoadingScreen module can be imported
 * and has the correct exports without trying to render it.
 */

import { describe, it, expect, vi } from 'vitest';

// Use dynamic import to avoid JSX transformation issues during the test collection phase
describe('LoadingScreen Module', () => {
  it('should be importable', async () => {
    const module = await import('../LoadingScreen');
    expect(module).toBeDefined();
    expect(module.LoadingScreen).toBeDefined();
  });

  it('should export LoadingScreen as a named export', async () => {
    const module = await import('../LoadingScreen');
    expect(typeof module.LoadingScreen).toBe('function');
  });

  it('should have correct file structure', async () => {
    // Verify the module has expected structure
    const module = await import('../LoadingScreen');
    const exports = Object.keys(module);
    expect(exports).toContain('LoadingScreen');
  });
});
