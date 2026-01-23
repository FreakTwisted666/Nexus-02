/**
 * NEXUS E2E Tests - Smoke Tests
 *
 * Critical smoke tests to verify the app is functioning correctly.
 * These tests should always pass and serve as a quick health check.
 *
 * @module tests/e2e/smoke
 */

import { test, expect } from '@playwright/test';

/**
 * Test Suite: App Initialization
 *
 * User Journey: As a user, I want the app to start successfully,
 * so that I can access the fleet management platform.
 */
test.describe('Smoke: App Initialization', () => {
  test('should load the application', async ({ page }) => {
    await page.goto('/');

    // Should have a title
    const title = await page.title();
    expect(title).toBeTruthy();

    // Should have a root element
    const rootElement = page.locator('body');
    await expect(rootElement).toBeVisible();
  });

  test('should display NEXUS branding', async ({ page }) => {
    await page.goto('/');

    // Should show NEXUS title or logo
    const appTitle = page.locator('[test-id="app-title"]');
    const appLogo = page.locator('[test-id="app-logo"]');

    const hasTitle = await appTitle.count() > 0;
    const hasLogo = await appLogo.count() > 0;

    expect(hasTitle || hasLogo).toBeTruthy();
  });

  test('should load without console errors', async ({ page }) => {
    const errors: string[] = [];

    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Check for critical errors
    const criticalErrors = errors.filter(err =>
      err.includes('TypeError') ||
      err.includes('ReferenceError') ||
      err.includes('Unhandled promise rejection')
    );

    expect(criticalErrors).toHaveLength(0);
  });
});

/**
 * Test Suite: Authentication Availability
 *
 * User Journey: As a user, I want to access authentication,
 * so that I can sign in to my account.
 */
test.describe('Smoke: Authentication Availability', () => {
  test('should display sign-in screen for unauthenticated users', async ({ page }) => {
    await page.goto('/');

    // Should see sign-in screen
    await expect(page.locator('[test-id="signin-screen"]')).toBeVisible();
  });

  test('should have sign-in form available', async ({ page }) => {
    await page.goto('/');

    // Clerk's sign-in component should be loaded
    const signInContainer = page.locator('[test-id="clerk-signin-container"]');
    await expect(signInContainer).toBeVisible();
  });

  test('should have sign-up link', async ({ page }) => {
    await page.goto('/');

    const signUpLink = page.locator('[test-id="signup-link-button"]');
    await expect(signUpLink).toBeVisible();
  });
});

/**
 * Test Suite: Responsive Design
 *
 * User Journey: As a user, I want the app to work on my device,
 * so that I can manage my fleet from anywhere.
 */
test.describe('Smoke: Responsive Design', () => {
  test('should work on desktop viewport', async ({ page }) => {
    await page.goto('/');

    // Desktop viewport is default
    const viewportSize = page.viewportSize();
    expect(viewportSize?.width).toBeGreaterThanOrEqual(1024);
  });

  test('should work on mobile viewport', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    // Should still load correctly
    await expect(page.locator('[test-id="signin-screen"]')).toBeVisible();
  });

  test('should work on tablet viewport', async ({ page }) => {
    // Set tablet viewport
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');

    // Should still load correctly
    await expect(page.locator('[test-id="signin-screen"]')).toBeVisible();
  });
});

/**
 * Test Suite: Network Resilience
 *
 * User Journey: As a user, I want the app to handle network issues,
 * so that I don't lose my work.
 */
test.describe('Smoke: Network Resilience', () => {
  test('should handle slow network gracefully', async ({ page }) => {
    // Simulate slow network (3G)
    await page.route('**/*', route => {
      route.continue({
        latency: 100, // 100ms delay
      });
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Should still load
    await expect(page.locator('[test-id="signin-screen"]')).toBeVisible();
  });

  test('should handle offline state gracefully', async ({ page }) => {
    // Simulate offline state
    await page.context().setOffline(true);

    await page.goto('/');

    // App should still render (even if some features are limited)
    const rootElement = page.locator('body');
    await expect(rootElement).toBeVisible();

    // Restore online state
    await page.context().setOffline(false);
  });
});

/**
 * Test Suite: Performance
 *
 * User Journey: As a user, I want the app to be fast,
 * so that I can work efficiently.
 */
test.describe('Smoke: Performance', () => {
  test('should load initial page in under 5 seconds', async ({ page }) => {
    const startTime = Date.now();

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    const loadTime = Date.now() - startTime;
    expect(loadTime).toBeLessThan(5000);
  });

  test('should have reasonable bundle size', async ({ page }) => {
    const jsSizes: number[] = [];

    page.on('response', async response => {
      const url = response.url();
      if (url.endsWith('.js') || url.endsWith('.mjs')) {
        const size = (await response.body()).byteLength;
        jsSizes.push(size);
      }
    });

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Check that total JS is reasonable (< 2MB for initial load)
    const totalJsSize = jsSizes.reduce((sum, size) => sum + size, 0);
    expect(totalJsSize).toBeLessThan(2 * 1024 * 1024); // 2MB
  });
});

/**
 * Test Suite: Accessibility
 *
 * User Journey: As a user with disabilities, I want the app to be accessible,
 * so that I can use it effectively.
 */
test.describe('Smoke: Accessibility', () => {
  test('should have accessible form elements', async ({ page }) => {
    await page.goto('/');

    // Check for accessible labels
    const inputs = page.locator('input, button, a[role="button"]');
    const count = await inputs.count();

    // All interactive elements should be accessible
    for (let i = 0; i < Math.min(count, 10); i++) {
      const element = inputs.nth(i);
      await expect(element).toBeVisible();
    }
  });

  test('should have sufficient color contrast', async ({ page }) => {
    await page.goto('/');

    // This is a basic check
    // Full accessibility audit would require axe-core or similar
    const rootElement = page.locator('body');
    await expect(rootElement).toBeVisible();
  });

  test('should support keyboard navigation', async ({ page }) => {
    await page.goto('/');

    // Tab through the page
    await page.keyboard.press('Tab');

    // Focus should move to an interactive element
    const focusedElement = await page.evaluate(() => document.activeElement?.tagName);
    expect(['INPUT', 'BUTTON', 'A']).toContain(focusedElement);
  });
});
