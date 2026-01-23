/**
 * E2E Test Setup and Utilities
 *
 * Provides helper functions for Detox E2E tests including:
 * - Authentication helpers
 * - Navigation helpers
 * - Test data generators
 *
 * @module e2e/init
 */

import { device, element, by } from 'detox';

/**
 * Test credentials for E2E testing
 * These should match users created in your test database
 */
export const TEST_CREDENTIALS = {
  manager: {
    email: 'manager@example.com',
    password: 'password123',
    expectedRole: 'manager',
  },
  driver: {
    email: 'driver@example.com',
    password: 'password123',
    expectedRole: 'driver',
  },
  admin: {
    email: 'admin@example.com',
    password: 'password123',
    expectedRole: 'admin',
  },
};

/**
 * Sign in with given credentials
 */
export async function signIn(credentials: typeof TEST_CREDENTIALS.manager): Promise<void> {
  await element(by.id('email-input')).typeText(credentials.email);
  await element(by.id('password-input')).typeText(credentials.password);
  await element(by.id('sign-in-button')).tap();
}

/**
 * Sign out current user
 */
export async function signOut(): Promise<void> {
  try {
    await element(by.id('sign-out-button')).tap();
  } catch (error) {
    // Already signed out or button not visible
  }
}

/**
 * Navigate to a specific screen by button ID
 */
export async function navigateTo(buttonId: string, expectedText: string): Promise<void> {
  await element(by.id(buttonId)).tap();
  await waitFor(element(by.text(expectedText)))
    .toBeVisible()
    .withTimeout(2000);
}

/**
 * Wait for an element to be visible
 */
export async function waitFor(elementId: string, timeout = 5000): Promise<void> {
  await waitFor(element(by.id(elementId)))
    .toBeVisible()
    .withTimeout(timeout);
}

/**
 * Clear text input
 */
export async function clearInput(inputId: string): Promise<void> {
  await element(by.id(inputId)).clearText();
}

/**
 * Reload the app
 */
export async function reloadApp(): Promise<void> {
  await device.reloadReactNative();
}

/**
 * Take screenshot (useful for debugging)
 */
export async function screenshot(name: string): Promise<void> {
  await device.takeScreenshot(name);
}

/**
 * Set device to landscape mode
 */
export async function setLandscape(): Promise<void> {
  await device.setOrientation('landscape');
}

/**
 * Set device to portrait mode
 */
export async function setPortrait(): Promise<void> {
  await device.setOrientation('portrait');
}
