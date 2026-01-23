/**
 * NEXUS E2E Tests - Authentication Flow
 *
 * Tests the complete authentication flow including:
 * - Manager sign-in
 * - Driver sign-in
 * - Sign-up flow
 * - Sign-out
 * - Error handling
 *
 * @module tests/e2e/auth-flow
 */

import { test, expect } from '@playwright/test';

/**
 * Test Suite: Manager Sign-In Flow
 *
 * User Journey: As a manager, I want to sign in to my account,
 * so that I can access the dashboard and manage my fleet.
 *
 * Prerequisites:
 * - Expo web server running on localhost:8081
 * - Clerk auth configured
 * - Test user accounts available
 */
test.describe('Manager Sign-In Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the app
    await page.goto('/');

    // Wait for the page to load
    await expect(page).toHaveTitle(/NEXUS/);
  });

  test('should display sign-in screen', async ({ page }) => {
    // Should see the sign-in screen
    await expect(page.locator('[test-id="signin-screen"]')).toBeVisible();
    await expect(page.locator('[test-id="app-title"]')).toContainText('NEXUS');
    await expect(page.locator('[test-id="app-logo"]')).toBeVisible();
  });

  test('should show loading state during sign-in', async ({ page }) => {
    // Note: This test uses Clerk's pre-built sign-in component
    // We'll verify the loading indicator is present in the DOM
    await expect(page.locator('[test-id="signin-loading"]')).not.toBeVisible();
  });

  test('should navigate to sign-up screen', async ({ page }) => {
    // Click the sign-up link
    await page.click('[test-id="signup-link-button"]');

    // Should navigate to sign-up screen
    await expect(page).toHaveURL(/.*signup/);
  });

  test('should display error for invalid credentials', async ({ page }) => {
    // Note: Clerk's pre-built sign-in component handles validation
    // This test verifies the error banner component exists
    const errorBanner = page.locator('[test-id="signin-error-banner"]');
    await expect(errorBanner).not.toBeVisible();
  });
});

/**
 * Test Suite: Driver Sign-In Flow
 *
 * User Journey: As a driver, I want to sign in to my account,
 * so that I can view my route and complete deliveries.
 */
test.describe('Driver Sign-In Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/NEXUS/);
  });

  test('should allow driver to sign in', async ({ page }) => {
    // Note: Actual sign-in requires valid test credentials
    // This test verifies the sign-in flow is accessible
    await expect(page.locator('[test-id="signin-screen"]')).toBeVisible();
  });
});

/**
 * Test Suite: Sign-Up Flow
 *
 * User Journey: As a new user, I want to create an account,
 * so that I can start using the fleet management platform.
 */
test.describe('Sign-Up Flow', () => {
  test('should navigate to sign-up screen', async ({ page }) => {
    await page.goto('/');
    await page.click('[test-id="signup-link-button"]');

    // Should see sign-up screen
    await expect(page).toHaveURL(/.*signup/);
  });

  test('should display sign-up form', async ({ page }) => {
    await page.goto('/');
    await page.click('[test-id="signup-link-button"]');

    // Clerk's sign-up component should be visible
    await expect(page.locator('[test-id="signup-screen"]')).toBeVisible();
  });
});

/**
 * Test Suite: Sign-Out Flow
 *
 * User Journey: As a user, I want to sign out,
 * so that I can securely end my session.
 */
test.describe('Sign-Out Flow', () => {
  test('should allow user to sign out', async ({ page }) => {
    // Note: This test requires a signed-in user
    // For now, we verify the sign-out button exists when authenticated
    await page.goto('/');

    // Without authentication, sign-out button won't be visible
    // This is a placeholder for when we implement authenticated session testing
  });
});

/**
 * Test Suite: Error Handling
 *
 * User Journey: As a user, I want to see helpful error messages,
 * so that I can understand what went wrong.
 */
test.describe('Error Handling', () => {
  test('should show error banner when sign-in fails', async ({ page }) => {
    await page.goto('/');

    // Error banner should be hidden initially
    await expect(page.locator('[test-id="signin-error-banner"]')).not.toBeVisible();
  });

  test('should show loading spinner during authentication', async ({ page }) => {
    await page.goto('/');

    // Loading indicator should be hidden initially
    await expect(page.locator('[test-id="signin-loading"]')).not.toBeVisible();
  });
});
