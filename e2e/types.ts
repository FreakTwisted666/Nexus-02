/**
 * Type Definitions for Detox E2E Tests
 *
 * Provides TypeScript type safety for Detox elements, matchers, and helpers.
 * This file should be imported in test files for better IDE support.
 *
 * @module e2e/types
 */

import type { Element } from 'detox';

/**
 * Test ID constants for Manager App screens and components
 */
export const ManagerTestIds = {
  // Screens
  DASHBOARD_SCREEN: 'dashboard-screen',
  LIVE_MAP_SCREEN: 'live-map-screen',
  EXCEPTION_CENTER_SCREEN: 'exception-center-screen',
  AI_COMMAND_SCREEN: 'ai-command-screen',
  SHIPMENT_LIST_SCREEN: 'shipment-list-screen',
  SHIPMENT_NEW_SCREEN: 'shipment-new-screen',
  SETTINGS_SCREEN: 'settings-screen',
  AUDIT_LOG_SCREEN: 'audit-log-screen',

  // Navigation
  NAVIGATION_BAR: 'navigation-bar',
  TAB_DASHBOARD: 'tab-dashboard',
  TAB_MAP: 'tab-map',
  TAB_EXCEPTIONS: 'tab-exceptions',
  TAB_SHIPMENTS: 'tab-shipments',
  TAB_AI: 'tab-ai',
  TAB_SETTINGS: 'tab-settings',

  // Components
  DRIVER_PIN: 'driver-pin',
  AI_RECOMMENDATION_CARD: 'ai-recommendation-card',
  EXCEPTION_CARD: 'exception-card',
  CHAT_MESSAGE: 'chat-message',
  SHIPMENT_CARD: 'shipment-card',
  EXCEPTION_DETAIL_CARD: 'exception-detail-card',

  // Dashboard specific
  FRAUD_ALERT_BADGE: 'fraud-alert-badge',
  FRAUD_ALERT_CARD: 'fraud-alert-card',
  KPI_CARD: 'kpi-card',
  ACTIVE_ROUTE_CARD: 'active-route-card',

  // Shipment List specific
  NEW_SHIPMENT_BUTTON: 'new-shipment-button',
  SHIPMENT_SEARCH_INPUT: 'shipment-search-input',
  SHIPMENT_FILTER_BUTTON: 'shipment-filter-button',

  // Shipment New specific
  CUSTOMER_NAME_INPUT: 'customer-name-input',
  CUSTOMER_PHONE_INPUT: 'customer-phone-input',
  PICKUP_ADDRESS_INPUT: 'pickup-address-input',
  PICKUP_COORDINATES_INPUT: 'pickup-coordinates-input',
  DELIVERY_ADDRESS_INPUT: 'delivery-address-input',
  DELIVERY_COORDINATES_INPUT: 'delivery-coordinates-input',
  PICKUP_TIME_START: 'pickup-time-start',
  PICKUP_TIME_END: 'pickup-time-end',
  DELIVERY_TIME_START: 'delivery-time-start',
  DELIVERY_TIME_END: 'delivery-time-end',
  PACKAGE_WEIGHT_INPUT: 'package-weight-input',
  PACKAGE_LENGTH_INPUT: 'package-length-input',
  PACKAGE_WIDTH_INPUT: 'package-width-input',
  PACKAGE_HEIGHT_INPUT: 'package-height-input',
  PACKAGE_DESCRIPTION_INPUT: 'package-description-input',
  PACKAGE_CATEGORY_INPUT: 'package-category-input',
  PACKAGE_VALUE_INPUT: 'package-value-input',
  PRIORITY_NORMAL: 'priority-normal',
  PRIORITY_HIGH: 'priority-high',
  PRIORITY_URGENT: 'priority-urgent',
  SIGNATURE_REQUIRED_TOGGLE: 'signature-required-toggle',
  FRAGILE_TOGGLE: 'fragile-toggle',
  SPECIAL_INSTRUCTIONS_INPUT: 'special-instructions-input',
  NOTES_INPUT: 'notes-input',
  CREATE_SHIPMENT_BUTTON: 'create-shipment-button',

  // Exception Center specific
  EXCEPTION_SEARCH_INPUT: 'exception-search-input',
  EXCEPTION_FILTER_BUTTON: 'exception-filter-button',
  RESOLVE_EXCEPTION_BUTTON: 'resolve-exception-button',
  INVESTIGATING_BUTTON: 'investigating-button',
  DISMISS_BUTTON: 'dismiss-button',
  CONTACT_DRIVER_BUTTON: 'contact-driver-button',
  VIEW_ON_MAP_BUTTON: 'view-on-map-button',

  // Settings specific
  NOTIFICATIONS_TOGGLE: 'notifications-toggle',
  AUDIT_LOGS_BUTTON: 'audit-logs-button',
  AI_MODEL_SELECT: 'ai-model-select',
  TEMPERATURE_SLIDER: 'temperature-slider',
  MAX_TOKENS_INPUT: 'max-tokens-input',
  SAVE_AI_CONFIG_BUTTON: 'save-ai-config-button',
  BUDGET_INPUT: 'budget-input',
  SAVE_BUDGET_BUTTON: 'save-budget-button',
  EDIT_BUDGET_BUTTON: 'edit-budget-button',
  API_KEY_INPUT: 'api-key-input',
  SAVE_API_KEY_BUTTON: 'save-api-key-button',
  ROTATE_API_KEY_BUTTON: 'rotate-api-key-button',
  BRING_OWN_KEY_TOGGLE: 'bring-own-key-toggle',

  // Audit Log specific
  AUDIT_LOG_ENTRY: 'audit-log-entry',
  AUDIT_LOG_FILTER: 'audit-log-filter',

  // Buttons (general)
  AI_COMMAND_BUTTON: 'ai-command-button',
  SETTINGS_BUTTON: 'settings-button',
  AUTO_ASSIGN_BUTTON: 'auto-assign-button',
  SUBMIT_BUTTON: 'submit-button',
  CANCEL_BUTTON: 'cancel-button',
  BACK_BUTTON: 'back-button',
  SAVE_BUTTON: 'save-button',

  // Alert/Modal
  SUCCESS_ALERT: 'success-alert',
  ERROR_ALERT: 'error-alert',
  CONFIRMATION_MODAL: 'confirmation-modal',

  // Root
  ROOT_VIEW: 'root-view'
} as const;

/**
 * Test ID constants for Driver App screens and components
 */
export const DriverTestIds = {
  // Screens
  ROUTE_SCREEN: 'route-screen',
  POD_CAPTURE_SCREEN: 'pod-capture-screen',
  CHECKLIST_SCREEN: 'checklist-screen',
  HISTORY_SCREEN: 'history-screen',

  // Navigation
  TAB_ROUTE: 'tab-route',
  TAB_HISTORY: 'tab-history',
  SETTINGS_BUTTON: 'settings-button',

  // Components
  NAVIGATION_MAP: 'navigation-map',
  DELIVERY_CARD: 'delivery-card',
  PHOTO_CAPTURE: 'photo-capture',
  SIGNATURE_PAD: 'signature-pad',

  // Buttons
  START_ROUTE_BUTTON: 'start-route-button',
  CHECKLIST_BUTTON: 'checklist-button',
  CAPTURE_PHOTO_BUTTON: 'capture-photo-button',
  SUBMIT_SIGNATURE_BUTTON: 'submit-signature-button',

  // Status
  LOCATION_STATUS_INDICATOR: 'location-status-indicator',
  ROUTE_STATUS_INDICATOR: 'route-status-indicator',

  // Root
  ROOT_VIEW: 'root-view'
} as const;

/**
 * Screen names for navigation assertions
 */
export const Screens = {
  MANAGER_DASHBOARD: 'DashboardScreen',
  MANAGER_LIVE_MAP: 'LiveMapScreen',
  MANAGER_EXCEPTION_CENTER: 'ExceptionCenterScreen',
  MANAGER_AI_COMMAND: 'AICommandScreen',
  MANAGER_SHIPMENT_LIST: 'ShipmentListScreen',
  MANAGER_SETTINGS: 'SettingsScreen',

  DRIVER_ROUTE: 'RouteScreen',
  DRIVER_POD_CAPTURE: 'PODCaptureScreen',
  DRIVER_CHECKLIST: 'ChecklistScreen',
  DRIVER_HISTORY: 'HistoryScreen'
} as const;

/**
 * Common wait timeouts in milliseconds
 */
export const Timeouts = {
  INSTANT: 1000,
  SHORT: 3000,
  DEFAULT: 5000,
  LONG: 10000,
  VERY_LONG: 30000
} as const;

/**
 * Severity levels for exceptions
 */
export const ExceptionSeverity = {
  CRITICAL: 'critical',
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low'
} as const;

/**
 * Route status for driver app
 */
export const RouteStatus = {
  NOT_STARTED: 'not_started',
  IN_PROGRESS: 'in_progress',
  PAUSED: 'paused',
  COMPLETED: 'completed',
  FAILED: 'failed'
} as const;

/**
 * Type-safe helper to create a Detox element by testID
 */
export function byTestID(testID: string): Element {
  return element(by.id(testID));
}

/**
 * Type-safe helper to create a Detox element by text
 */
export function byTextContent(text: string): Element {
  return element(by.text(text));
}

/**
 * Type-safe helper to create a Detox element by label (accessibility)
 */
export function byLabel(label: string): Element {
  return element(by.label(label));
}

/**
 * Assert element is visible with optional timeout
 */
export async function expectVisible(
  element: Element,
  timeout: number = Timeouts.DEFAULT
): Promise<void> {
  await waitFor(element)
    .toBeVisible()
    .withTimeout(timeout);
}

/**
 * Assert element is not visible with optional timeout
 */
export async function expectNotVisible(
  element: Element,
  timeout: number = Timeouts.DEFAULT
): Promise<void> {
  await waitFor(element)
    .not.toBeVisible()
    .withTimeout(timeout);
}

/**
 * Assert element exists (may not be visible)
 */
export async function expectExists(
  element: Element,
  timeout: number = Timeouts.SHORT
): Promise<void> {
  await waitFor(element)
    .toExist()
    .withTimeout(timeout);
}

/**
 * Tap element and wait for navigation (disappearance)
 */
export async function tapAndDismiss(
  element: Element,
  timeout: number = Timeouts.SHORT
): Promise<void> {
  await element.tap();
  await waitFor(element)
    .not.toBeVisible()
    .withTimeout(timeout);
}

/**
 * Type assertion for custom test data
 */
export type TestData = {
  companyId: string;
  driverId?: string;
  shipmentId?: string;
  routeId?: string;
  [key: string]: string | number | boolean | undefined;
};
