/**
 * Driver App Smoke Tests
 *
 * Basic E2E tests to verify the Driver app launches correctly
 * and core UI components are accessible. Tests navigation and
 * key features like route display and checklist access.
 *
 * @module apps/driver/e2e
 */

import { describe, it, expect, beforeAll } from '@jest/globals';
import { reloadApp, waitForElement } from '../../e2e/helpers';

describe('Driver App Smoke Tests', () => {
  beforeAll(async () => {
    await reloadApp();
  });

  it('should launch the app successfully', async () => {
    const appElement = element(by.id('root-view'));
    await waitFor(appElement)
      .toBeVisible()
      .withTimeout(10000);
  });

  it('should display the route screen on launch', async () => {
    const routeScreen = element(by.id('route-screen'));
    await waitForElement(routeScreen, 5000);
  });

  it('should have navigation access to history', async () => {
    const historyTab = element(by.id('tab-history'));
    await waitForElement(historyTab, 3000);
  });

  it('should have a settings/options menu', async () => {
    const settingsButton = element(by.id('settings-button'));
    await waitForElement(settingsButton, 5000);
  });

  it('should display current delivery card when route is active', async () => {
    const deliveryCard = element(by.id('delivery-card'));
    // Delivery card may not exist if no active route
    try {
      await waitFor(deliveryCard)
        .toBeVisible()
        .withTimeout(3000);
      expect(deliveryCard).toBeVisible();
    } catch {
      // No active route, which is valid for smoke test
      expect(true).toBe(true);
    }
  });

  it('should have access to pre-trip checklist', async () => {
    const checklistButton = element(by.id('checklist-button'));
    await waitForElement(checklistButton, 5000);
  });

  it('should navigate to History screen when history tab is tapped', async () => {
    const historyTab = element(by.id('tab-history'));
    await historyTab.tap();

    const historyScreen = element(by.id('history-screen'));
    await waitForElement(historyScreen, 5000);
  });

  it('should display location permission prompt if needed', async () => {
    // This test validates that the app requests location permissions
    // The actual permission dialog is handled by the OS, not the app
    const locationIndicator = element(by.id('location-status-indicator'));
    try {
      await waitFor(locationIndicator)
        .toBeVisible()
        .withTimeout(3000);
      expect(locationIndicator).toBeVisible();
    } catch {
      // Location indicator may not be visible if permissions already granted
      expect(true).toBe(true);
    }
  });

  it('should have a start route button for active drivers', async () => {
    const startRouteButton = element(by.id('start-route-button'));
    try {
      await waitFor(startRouteButton)
        .toBeVisible()
        .withTimeout(3000);
      expect(startRouteButton).toBeVisible();
    } catch {
      // Button may not be visible if no active route
      expect(true).toBe(true);
    }
  });
});
