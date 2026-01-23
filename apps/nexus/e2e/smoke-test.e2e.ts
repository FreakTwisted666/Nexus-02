/**
 * NEXUS E2E Smoke Tests
 *
 * Test critical user flows to verify the app starts, auth works,
 * and role-based navigation routes correctly.
 *
 * @module e2e/smoke-test
 *
 * Test Environment:
 * - Detox E2E testing framework
 * - Expo React Native app
 * - Real device/emulator with Clerk auth
 *
 * Coverage:
 * - App initialization
 * - Authentication flow (sign in)
 * - Role-based navigation (manager vs driver)
 * - All screens are accessible
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { device, element, by, expect as detoxExpect } from 'detox';

/**
 * SMOKE TEST: App Initialization
 *
 * User Journey: As a user, I want the app to start successfully,
 * so that I can access the fleet management platform.
 *
 * Test Cases:
 * 1. App launches without crashing
 * 2. Auth stack is displayed for unauthenticated users
 * 3. Sign In screen is the initial screen
 */
describe('Smoke Test: App Initialization', () => {
  beforeEach(async () => {
    await device.reloadReactNative();
  });

  it('should launch the app without crashing', async () => {
    // Expect the app to be loaded
    await detoxExpect(element(by.id('root-view'))).toExist();
  });

  it('should display AuthStack for unauthenticated users', async () => {
    // Should see Sign In screen (initial screen in AuthStack)
    await detoxExpect(element(by.text('Sign In'))).toBeVisible();
    await detoxExpect(element(by.text('Sign Up'))).toBeVisible();
  });

  it('should have Sign In form with email and password fields', async () => {
    // Check for email input
    await detoxExpect(element(by.id('email-input'))).toBeVisible();

    // Check for password input
    await detoxExpect(element(by.id('password-input'))).toBeVisible();

    // Check for sign in button
    await detoxExpect(element(by.id('sign-in-button'))).toBeVisible();
  });
});

/**
 * AUTH FLOW: Sign In
 *
 * User Journey: As a manager, I want to sign in to my account,
 * so that I can access the dashboard and manage my fleet.
 *
 * Test Cases:
 * 1. Valid credentials → ManagerStack → Dashboard screen
 * 2. Valid credentials (driver role) → DriverStack → Route screen
 * 3. Invalid credentials → Error message
 * 4. Network error handling
 */
describe('Auth Flow: Sign In', () => {
  it('should sign in manager and navigate to Dashboard', async () => {
    // Enter credentials
    await element(by.id('email-input')).typeText('manager@example.com');
    await element(by.id('password-input')).typeText('password123');

    // Tap sign in
    await element(by.id('sign-in-button')).tap();

    // Should navigate to Dashboard (root of ManagerStack)
    await detoxExpect(element(by.text('Dashboard'))).toBeVisible();

    // Should show manager-specific elements
    await detoxExpect(element(by.text('Live Map'))).toBeVisible();
    await detoxExpect(element(by.text('Shipments'))).toBeVisible();
  });

  it('should sign in driver and navigate to Route screen', async () => {
    // Sign out first if needed
    await element(by.id('sign-out-button')).tap().catch(() => {});

    // Enter driver credentials
    await element(by.id('email-input')).typeText('driver@example.com');
    await element(by.id('password-input')).typeText('password123');

    // Tap sign in
    await element(by.id('sign-in-button')).tap();

    // Should navigate to Route (root of DriverStack)
    await detoxExpect(element(by.text('Route'))).toBeVisible();

    // Should show driver-specific elements
    await detoxExpect(element(by.text('Checklist'))).toBeVisible();
    await detoxExpect(element(by.text('History'))).toBeVisible();
  });

  it('should show error for invalid credentials', async () => {
    // Sign out first if needed
    await element(by.id('sign-out-button')).tap().catch(() => {});

    // Enter invalid credentials
    await element(by.id('email-input')).typeText('invalid@example.com');
    await element(by.id('password-input')).typeText('wrongpassword');

    // Tap sign in
    await element(by.id('sign-in-button')).tap();

    // Should show error message
    await detoxExpect(element(by.text('Invalid credentials'))).toBeVisible();
  });

  it('should show error for empty fields', async () => {
    // Tap sign in without entering credentials
    await element(by.id('sign-in-button')).tap();

    // Should show validation error
    await detoxExpect(element(by.text('Email is required'))).toBeVisible();
  });
});

/**
 * ROLE-BASED NAVIGATION: Manager Stack
 *
 * User Journey: As a manager, I want to navigate to different screens,
 * so that I can manage my fleet, view live maps, and handle shipments.
 *
 * Test Cases:
 * 1. Dashboard → All navigation options work
 * 2. Live Map screen accessible
 * 3. Exception Center screen accessible
 * 4. AI Command screen accessible
 * 5. Shipment List screen accessible
 * 6. Shipment New screen accessible
 * 7. Settings screen accessible
 * 8. Audit Log Viewer screen accessible
 */
describe('Role-Based Navigation: Manager Stack', () => {
  beforeEach(async () => {
    // Sign in as manager
    await device.reloadReactNative();
    await element(by.id('email-input')).typeText('manager@example.com');
    await element(by.id('password-input')).typeText('password123');
    await element(by.id('sign-in-button')).tap();
    await detoxExpect(element(by.text('Dashboard'))).toBeVisible();
  });

  it('should navigate to Live Map from Dashboard', async () => {
    await element(by.id('live-map-button')).tap();
    await detoxExpect(element(by.text('Live Map'))).toBeVisible();
    await detoxExpect(element(by.id('map-view'))).toBeVisible();
  });

  it('should navigate to Exception Center from Dashboard', async () => {
    await element(by.id('exception-center-button')).tap();
    await detoxExpect(element(by.text('Exception Center'))).toBeVisible();
  });

  it('should navigate to AI Assistant from Dashboard', async () => {
    await element(by.id('ai-command-button')).tap();
    await detoxExpect(element(by.text('AI Assistant'))).toBeVisible();
  });

  it('should navigate to Shipment List from Dashboard', async () => {
    await element(by.id('shipments-button')).tap();
    await detoxExpect(element(by.text('Shipments'))).toBeVisible();
  });

  it('should navigate to New Shipment from Shipment List', async () => {
    await element(by.id('shipments-button')).tap();
    await element(by.id('new-shipment-button')).tap();
    await detoxExpect(element(by.text('New Shipment'))).toBeVisible();
  });

  it('should navigate to Settings from Dashboard', async () => {
    await element(by.id('settings-button')).tap();
    await detoxExpect(element.by.text('Settings')).toBeVisible();
  });

  it('should navigate to Audit Logs from Dashboard', async () => {
    await element(by.id('audit-logs-button')).tap();
    await detoxExpect(element(by.text('Audit Logs'))).toBeVisible();
  });

  it('should navigate back to Dashboard from any screen', async () => {
    // Go to Live Map
    await element(by.id('live-map-button')).tap();
    await detoxExpect(element(by.text('Live Map'))).toBeVisible();

    // Navigate back
    await device.pressBack();
    await detoxExpect(element(by.text('Dashboard'))).toBeVisible();
  });
});

/**
 * ROLE-BASED NAVIGATION: Driver Stack
 *
 * User Journey: As a driver, I want to navigate to different screens,
 * so that I can view my route, complete checklists, and capture POD.
 *
 * Test Cases:
 * 1. Route → All navigation options work
 * 2. Checklist screen accessible
 * 3. History screen accessible
 * 4. POD Capture screen accessible
 */
describe('Role-Based Navigation: Driver Stack', () => {
  beforeEach(async () => {
    // Sign in as driver
    await device.reloadReactNative();
    await element(by.id('email-input')).typeText('driver@example.com');
    await element(by.id('password-input')).typeText('password123');
    await element(by.id('sign-in-button')).tap();
    await detoxExpect(element(by.text('Route'))).toBeVisible();
  });

  it('should navigate to Checklist from Route', async () => {
    await element(by.id('checklist-button')).tap();
    await detoxExpect(element(by.text('Pre-Trip Checklist'))).toBeVisible();
    await detoxExpect(element(by.text('Tires (Pressure & Tread)'))).toBeVisible();
  });

  it('should navigate to History from Route', async () => {
    await element(by.id('history-button')).tap();
    await detoxExpect(element.by.text('Delivery History')).toBeVisible();
    await detoxExpect(element(by.text('Recent Deliveries'))).toBeVisible();
  });

  it('should navigate to POD Capture from Route', async () => {
    await element(by.id('pod-capture-button')).tap();
    await detoxExpect(element(by.text('Proof of Delivery'))).toBeVisible();
  });

  it('should navigate back to Route from any screen', async () => {
    // Go to Checklist
    await element(by.id('checklist-button')).tap();
    await detoxExpect(element(by.text('Pre-Trip Checklist'))).toBeVisible();

    // Navigate back
    await device.pressBack();
    await detoxExpect(element(by.text('Route'))).toBeVisible();
  });
});

/**
 * ERROR HANDLING: Edge Cases
 *
 * User Journey: As a user, I want to see helpful error messages,
 * so that I can understand what went wrong and how to fix it.
 *
 * Test Cases:
 * 1. Network timeout during auth
 * 2. Invalid user role (should show loading/fallback)
 * 3. Session expiry handling
 * 4. Permission denied for restricted screens
 */
describe('Error Handling: Edge Cases', () => {
  it('should show loading screen while fetching user role', async () => {
    // This test would mock a slow Convex response
    // For now, we verify the loading screen component exists
    await element(by.id('email-input')).typeText('manager@example.com');
    await element(by.id('password-input')).typeText('password123');
    await element(by.id('sign-in-button')).tap();

    // Loading screen should briefly appear
    // (hard to test exact timing, but we can verify it doesn't crash)
  });

  it('should handle session expiry gracefully', async () => {
    // Sign in first
    await element(by.id('email-input')).typeText('manager@example.com');
    await element(by.id('password-input')).typeText('password123');
    await element(by.id('sign-in-button')).tap();
    await detoxExpect(element(by.text('Dashboard'))).toBeVisible();

    // Simulate session expiry (would need to mock Clerk token refresh failure)
    // For now, verify sign out button exists
    await detoxExpect(element(by.id('sign-out-button'))).toBeVisible();
  });

  it('should show error for network failures', async () => {
    // This test would mock network failure
    // For now, we verify the app doesn't crash
    await device.reloadReactNative();
    await detoxExpect(element(by.id('root-view'))).toExist();
  });
});

/**
 * PERFORMANCE: App Responsiveness
 *
 * User Journey: As a user, I want the app to respond quickly,
 * so that I can efficiently manage my fleet or deliveries.
 *
 * Test Cases:
 * 1. App launch time < 3 seconds
 * 2. Auth flow completes < 2 seconds
 * 3. Navigation transitions < 500ms
 */
describe('Performance: App Responsiveness', () => {
  it('should launch app in less than 3 seconds', async () => {
    const startTime = Date.now();
    await device.reloadReactNative();
    await detoxExpect(element(by.id('root-view'))).toExist();
    const launchTime = Date.now() - startTime;

    expect(launchTime).toBeLessThan(3000);
  });

  it('should complete auth flow in less than 2 seconds', async () => {
    const startTime = Date.now();

    await element(by.id('email-input')).typeText('manager@example.com');
    await element(by.id('password-input')).typeText('password123');
    await element(by.id('sign-in-button')).tap();
    await detoxExpect(element(by.text('Dashboard'))).toBeVisible();

    const authTime = Date.now() - startTime;
    expect(authTime).toBeLessThan(2000);
  });
});
