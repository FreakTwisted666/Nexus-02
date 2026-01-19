/**
 * Detox E2E Test Helpers
 *
 * Reusable utility functions for E2E tests across Manager and Driver apps.
 *
 * @module e2e/helpers
 */

const { device } = require('detox');

/**
 * Reloads the React Native app, clearing all state and navigation.
 * Useful for resetting the app state between test scenarios.
 *
 * @async
 * @returns {Promise<void>}
 */
async function reloadApp() {
  await device.reloadReactNative();
}

/**
 * Waits for a Detox element to become visible within a specified timeout.
 *
 * @async
 * @param {Detox.NativeElement} element - The Detox element matcher to wait for
 * @param {number} timeout - Maximum time to wait in milliseconds (default: 5000)
 * @returns {Promise<void>}
 * @throws {Error} If the element doesn't become visible within the timeout
 */
async function waitForElement(element, timeout = 5000) {
  await waitFor(element)
    .toBeVisible()
    .withTimeout(timeout);
}

/**
 * Taps an element and waits for it to disappear (useful for navigation).
 *
 * @async
 * @param {Detox.NativeElement} element - The element to tap
 * @param {number} timeout - Maximum time to wait for disappearance in milliseconds
 * @returns {Promise<void>}
 */
async function tapAndWait(element, timeout = 3000) {
  await element.tap();
  await waitFor(element)
    .not.toBeVisible()
    .withTimeout(timeout);
}

/**
 * Checks if an element exists and is visible (non-assertive).
 *
 * @async
 * @param {Detox.NativeElement} element - The element to check
 * @returns {Promise<boolean>} True if element exists and is visible
 */
async function isElementVisible(element) {
  try {
    await waitFor(element)
      .toBeVisible()
      .withTimeout(1000);
    return true;
  } catch {
    return false;
  }
}

/**
 * Scrolls until an element becomes visible.
 *
 * @async
 * @param {Detox.NativeElement} scrollableElement - The scrollable container
 * @param {Detox.NativeElement} targetElement - The element to scroll into view
 * @param {number} maxScrolls - Maximum number of scroll attempts (default: 5)
 * @returns {Promise<void>}
 */
async function scrollIntoView(scrollableElement, targetElement, maxScrolls = 5) {
  let scrolls = 0;
  while (scrolls < maxScrolls) {
    try {
      await waitFor(targetElement)
        .toBeVisible()
        .withTimeout(500);
      return;
    } catch {
      await scrollableElement.scrollTo('bottom', 500, 0.5);
      scrolls++;
    }
  }
  throw new Error(`Element not visible after ${maxScrolls} scrolls`);
}

module.exports = {
  reloadApp,
  waitForElement,
  tapAndWait,
  isElementVisible,
  scrollIntoView
};
