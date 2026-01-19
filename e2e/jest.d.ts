/**
 * Jest Type Definitions for Detox E2E Tests
 *
 * Extends Jest global types with Detox-specific globals.
 * This file should be included in your tsconfig.json or referenced
 * in test files.
 *
 * @module e2e/jest.d
 */

import type { Detox } from 'detox';

declare global {
  /**
   * Detox device instance - controls the emulator/simulator and app
   */
  const device: Detox.Device;
  /**
   * Detox element matcher factory - creates element matchers
   */
  const element: Detox.ElementFacade;
  /**
   * Detox expect interface - extends Jest expect with Detox matchers
   */
  const expect: Detox.Expect;
  /**
   * Detox waitFor interface - for waiting on element conditions
   */
  const waitFor: Detox.WaitForFacade;
  /**
   * Detox by matcher - creates matchers for element selection
   */
  const by: Detox.ByFacade;
}

/**
 * Test environment global extensions
 */
declare namespace NodeJS {
  interface Global {
    device: Detox.Device;
    element: Detox.ElementFacade;
    expect: Detox.Expect;
    waitFor: Detox.WaitForFacade;
    by: Detox.ByFacade;
  }
}

export {};
