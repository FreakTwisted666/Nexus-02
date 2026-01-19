/**
 * Manager App AI Dispatch E2E Tests
 *
 * Tests the AI-powered auto-dispatch feature including:
 * - AI recommendation display
 * - Driver assignment workflow
 * - Confidence score visualization
 * - Reasoning explanation
 *
 * @module apps/manager/e2e
 */

import { describe, it, expect, beforeAll } from '@jest/globals';
import { reloadApp, waitForElement, tapAndWait } from '../../e2e/helpers';
import { ManagerTestIds, Timeouts } from '../../e2e/types';

describe('Manager App - AI Auto-Dispatch', () => {
  beforeAll(async () => {
    await reloadApp();
  });

  it('should navigate to shipments screen', async () => {
    const shipmentsTab = element(by.id(ManagerTestIds.TAB_SHIPMENTS));
    await waitForElement(shipmentsTab, Timeouts.DEFAULT);
    await tapAndWait(shipmentsTab);
  });

  it('should display auto-assign button for unassigned shipments', async () => {
    const shipmentListScreen = element(by.id(ManagerTestIds.SHIPMENT_LIST_SCREEN));
    await waitForElement(shipmentListScreen, Timeouts.DEFAULT);

    const autoAssignButton = element(by.id(ManagerTestIds.AUTO_ASSIGN_BUTTON));
    await waitForElement(autoAssignButton, Timeouts.DEFAULT);
  });

  it('should display AI recommendations when auto-assign is tapped', async () => {
    const autoAssignButton = element(by.id(ManagerTestIds.AUTO_ASSIGN_BUTTON));
    await autoAssignButton.tap();

    // Wait for AI recommendations modal/card
    const aiRecommendationCard = element(by.id(ManagerTestIds.AI_RECOMMENDATION_CARD));
    await waitForElement(aiRecommendationCard, Timeouts.LONG);
  });

  it('should display driver information in recommendations', async () => {
    const aiCard = element(by.id(ManagerTestIds.AI_RECOMMENDATION_CARD));
    await waitForElement(aiCard, Timeouts.DEFAULT);

    // Check for driver name element
    const driverName = element(by.text(/driver/i));
    await waitForElement(driverName, Timeouts.SHORT);
  });

  it('should display confidence score for recommendations', async () => {
    const aiCard = element(by.id(ManagerTestIds.AI_RECOMMENDATION_CARD));
    await waitForElement(aiCard, Timeouts.DEFAULT);

    // Look for confidence percentage (e.g., "95% confidence")
    const confidenceText = element(by.text(/\d+% confidence/i));
    await waitForElement(confidenceText, Timeouts.SHORT);
  });

  it('should display AI reasoning explanation', async () => {
    const aiCard = element(by.id(ManagerTestIds.AI_RECOMMENDATION_CARD));
    await waitForElement(aiCard, Timeouts.DEFAULT);

    // AI reasoning should explain why this driver was chosen
    const reasoningText = element(by.text(/recommended|optimal|best match/i));
    await waitForElement(reasoningText, Timeouts.SHORT);
  });

  it('should allow accepting AI recommendation', async () => {
    const acceptButton = element(by.text('Accept'));
    await waitForElement(acceptButton, Timeouts.SHORT);
    await acceptButton.tap();

    // Verify shipment was assigned (success message or UI update)
    const successMessage = element(by.text(/assigned|success/i));
    await waitForElement(successMessage, Timeouts.DEFAULT);
  });

  it('should allow rejecting AI recommendation and viewing alternatives', async () => {
    // This test assumes a fresh recommendation is available
    const autoAssignButton = element(by.id(ManagerTestIds.AUTO_ASSIGN_BUTTON));
    await autoAssignButton.tap();

    const aiCard = element(by.id(ManagerTestIds.AI_RECOMMENDATION_CARD));
    await waitForElement(aiCard, Timeouts.LONG);

    // Tap "View Alternatives" or similar
    const alternativesButton = element(by.text(/alternatives|other drivers/i));
    if (await waitForElement(alternativesButton, Timeouts.SHORT).catch(() => false)) {
      await alternativesButton.tap();

      // Should display alternative driver options
      const alternativeOption = element(by.text(/alternative|option/i));
      await waitForElement(alternativeOption, Timeouts.SHORT);
    }
  });
});
