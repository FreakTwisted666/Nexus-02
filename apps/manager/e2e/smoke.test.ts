/**
 * Manager App Smoke Tests
 *
 * Basic E2E tests to verify the Manager app launches correctly
 * and core UI components are accessible.
 *
 * @module apps/manager/e2e
 */

import { describe, it, expect, beforeAll } from '@jest/globals';
import { element, by } from 'detox';
import { reloadApp, waitForElement } from '../../e2e/helpers';
import { ManagerTestIds, Timeouts } from '../../e2e/types';

describe('Manager App Smoke Tests', () => {
  beforeAll(async () => {
    await reloadApp();
  });

  it('should launch the app successfully', async () => {
    const appElement = element(by.id(ManagerTestIds.ROOT_VIEW));
    await waitFor(appElement)
      .toBeVisible()
      .withTimeout(10000);
  });

  it('should display the dashboard screen', async () => {
    const dashboardScreen = element(by.id(ManagerTestIds.DASHBOARD_SCREEN));
    await waitForElement(dashboardScreen, Timeouts.DEFAULT);
  });

  it('should have a navigation bar', async () => {
    const navigationBar = element(by.id(ManagerTestIds.NAVIGATION_BAR));
    await waitForElement(navigationBar, Timeouts.DEFAULT);
  });

  it('should have tab navigation for main screens', async () => {
    const dashboardTab = element(by.id(ManagerTestIds.TAB_DASHBOARD));
    const mapTab = element(by.id(ManagerTestIds.TAB_MAP));
    const exceptionsTab = element(by.id(ManagerTestIds.TAB_EXCEPTIONS));

    await waitForElement(dashboardTab, Timeouts.SHORT);
    expect(mapTab).toExist();
    expect(exceptionsTab).toExist();
  });

  it('should navigate to Live Map screen when map tab is tapped', async () => {
    const mapTab = element(by.id(ManagerTestIds.TAB_MAP));
    await mapTab.tap();

    const liveMapScreen = element(by.id(ManagerTestIds.LIVE_MAP_SCREEN));
    await waitForElement(liveMapScreen, Timeouts.DEFAULT);
  });

  it('should navigate to Exception Center when exceptions tab is tapped', async () => {
    const exceptionsTab = element(by.id(ManagerTestIds.TAB_EXCEPTIONS));
    await exceptionsTab.tap();

    const exceptionCenter = element(by.id(ManagerTestIds.EXCEPTION_CENTER_SCREEN));
    await waitForElement(exceptionCenter, Timeouts.DEFAULT);
  });

  it('should display AI Command Center button', async () => {
    // Navigate back to dashboard first
    const dashboardTab = element(by.id(ManagerTestIds.TAB_DASHBOARD));
    await dashboardTab.tap();

    const aiCommandButton = element(by.id(ManagerTestIds.AI_COMMAND_BUTTON));
    await waitForElement(aiCommandButton, Timeouts.DEFAULT);
  });

  it('should display user profile or settings button', async () => {
    const settingsButton = element(by.id(ManagerTestIds.SETTINGS_BUTTON));
    await waitForElement(settingsButton, Timeouts.DEFAULT);
  });
});
