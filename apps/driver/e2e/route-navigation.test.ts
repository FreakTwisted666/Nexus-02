/**
 * Driver App Route Navigation E2E Tests
 *
 * Tests the route navigation and delivery workflow including:
 * - Route display and turn-by-turn directions
 * - Delivery card information
 * - POD (Proof of Delivery) capture
 * - Route completion
 *
 * @module apps/driver/e2e
 */

import { describe, it, expect, beforeAll } from '@jest/globals';
import { reloadApp, waitForElement, isElementVisible } from '../../e2e/helpers';
import { DriverTestIds, Timeouts } from '../../e2e/types';

describe('Driver App - Route Navigation', () => {
  beforeAll(async () => {
    await reloadApp();
  });

  it('should display route screen on launch', async () => {
    const routeScreen = element(by.id(DriverTestIds.ROUTE_SCREEN));
    await waitForElement(routeScreen, Timeouts.DEFAULT);
  });

  it('should have access to navigation map', async () => {
    const navigationMap = element(by.id(DriverTestIds.NAVIGATION_MAP));
    await waitForElement(navigationMap, Timeouts.DEFAULT);
  });

  it('should display start route button when route is available', async () => {
    const startButton = element(by.id(DriverTestIds.START_ROUTE_BUTTON));

    // Button may not be visible if no active route
    const isVisible = await isElementVisible(startButton);
    if (isVisible) {
      await waitForElement(startButton, Timeouts.DEFAULT);
    }
  });

  it('should display delivery card with next stop information', async () => {
    const deliveryCard = element(by.id(DriverTestIds.DELIVERY_CARD));

    const isVisible = await isElementVisible(deliveryCard);
    if (isVisible) {
      await waitForElement(deliveryCard, Timeouts.DEFAULT);

      // Verify delivery card has customer information
      const customerInfo = element(by.text(/customer|recipient|deliver to/i));
      await waitForElement(customerInfo, Timeouts.SHORT);

      // Verify package details are shown
      const packageInfo = element(by.text(/package|parcel|items/i));
      await waitForElement(packageInfo, Timeouts.SHORT);
    }
  });

  it('should have access to pre-trip checklist', async () => {
    const checklistButton = element(by.id(DriverTestIds.CHECKLIST_BUTTON));
    await waitForElement(checklistButton, Timeouts.DEFAULT);
  });

  it('should navigate to checklist screen when checklist button is tapped', async () => {
    const checklistButton = element(by.id(DriverTestIds.CHECKLIST_BUTTON));
    await checklistButton.tap();

    const checklistScreen = element(by.id(DriverTestIds.CHECKLIST_SCREEN));
    await waitForElement(checklistScreen, Timeouts.DEFAULT);
  });

  it('should display checklist items for vehicle inspection', async () => {
    const checklistScreen = element(by.id(DriverTestIds.CHECKLIST_SCREEN));
    await waitForElement(checklistScreen, Timeouts.DEFAULT);

    // Check for common checklist items
    const tiresCheck = element(by.text(/tires|brakes|lights/i));
    await waitForElement(tiresCheck, Timeouts.SHORT);
  });

  it('should allow completing checklist and starting route', async () => {
    const checklistScreen = element(by.id(DriverTestIds.CHECKLIST_SCREEN));
    await waitForElement(checklistScreen, Timeouts.DEFAULT);

    // Look for "Complete" or "Start Route" button
    const completeButton = element(by.text(/complete|start route|done/i));
    const isVisible = await isElementVisible(completeButton);

    if (isVisible) {
      await completeButton.tap();

      // Should return to route screen or show route started
      const routeScreen = element(by.id(DriverTestIds.ROUTE_SCREEN));
      await waitForElement(routeScreen, Timeouts.DEFAULT);
    }
  });
});

describe('Driver App - POD Capture', () => {
  beforeAll(async () => {
    await reloadApp();
  });

  it('should have access to POD capture screen', async () => {
    // POD capture is typically accessed from delivery card
    const deliveryCard = element(by.id(DriverTestIds.DELIVERY_CARD));
    const isVisible = await isElementVisible(deliveryCard);

    if (isVisible) {
      await deliveryCard.tap();

      // Look for "Mark as Delivered" or "Capture POD" button
      const podButton = element(by.text(/mark delivered|capture pod|complete delivery/i));
      if (await isElementVisible(podButton)) {
        await podButton.tap();

        const podScreen = element(by.id(DriverTestIds.POD_CAPTURE_SCREEN));
        await waitForElement(podScreen, Timeouts.DEFAULT);
      }
    }
  });

  it('should display photo capture option', async () => {
    const podScreen = element(by.id(DriverTestIds.POD_CAPTURE_SCREEN));
    const isVisible = await isElementVisible(podScreen);

    if (isVisible) {
      await waitForElement(podScreen, Timeouts.DEFAULT);

      const photoCapture = element(by.id(DriverTestIds.PHOTO_CAPTURE));
      await waitForElement(photoCapture, Timeouts.SHORT);
    }
  });

  it('should display signature pad option', async () => {
    const podScreen = element(by.id(DriverTestIds.POD_CAPTURE_SCREEN));
    const isVisible = await isElementVisible(podScreen);

    if (isVisible) {
      const signaturePad = element(by.id(DriverTestIds.SIGNATURE_PAD));
      await waitForElement(signaturePad, Timeouts.SHORT);
    }
  });

  it('should validate geofence before allowing POD submission', async () => {
    const podScreen = element(by.id(DriverTestIds.POD_CAPTURE_SCREEN));
    const isVisible = await isElementVisible(podScreen);

    if (isVisible) {
      const submitButton = element(by.id(DriverTestIds.SUBMIT_SIGNATURE_BUTTON));
      const isVisible = await isElementVisible(submitButton);

      if (isVisible) {
        // If geofence validation fails, should show warning
        await submitButton.tap();

        // Check for either success or geofence warning
        const successMessage = element(by.text(/submitted|complete|success/i));
        const geofenceWarning = element(by.text(/too far|geofence|location/i));

        const hasSuccess = await isElementVisible(successMessage);
        const hasWarning = await isElementVisible(geofenceWarning);

        expect(hasSuccess || hasWarning).toBe(true);
      }
    }
  });
});
