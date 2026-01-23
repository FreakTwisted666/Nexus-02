/**
 * Navigation Mock Utilities
 *
 * Provides mock objects and helper functions for testing React Navigation.
 *
 * @module __tests__/utils/navigationMocks
 */

import { vi } from 'vitest';
import React from 'react';
import { render } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';

/**
 * Mock navigation object
 * Mimics the navigation prop passed to screens by React Navigation
 */
export const mockNavigation = {
  navigate: vi.fn(),
  replace: vi.fn(),
  goBack: vi.fn(),
  reset: vi.fn(),
  push: vi.fn(),
  pop: vi.fn(),
  popToTop: vi.fn(),
  setParams: vi.fn(),
  dispatch: vi.fn(),
  isFocused: jest.fn(() => true),
  canGoBack: jest.fn(() => true),
  getId: vi.fn(),
  getParent: vi.fn(),
  getState: vi.fn(),
};

/**
 * Mock route object
 * Mimics the route prop passed to screens by React Navigation
 */
export const mockRoute = {
  key: 'mock-route-key',
  name: 'MockScreen',
  params: {},
};

/**
 * Render component with navigation context
 *
 * @param component - The component to render
 * @param navigation - Optional custom navigation object
 * @param route - Optional custom route object
 */
export function renderWithNavigation(
  component: React.ReactElement,
  navigation = mockNavigation,
  route = mockRoute
) {
  return render(
    <NavigationContainer>
      {React.cloneElement(component, {
        navigation,
        route,
      })}
    </NavigationContainer>
  );
}

/**
 * Create a mock navigation object with custom methods
 *
 * @param overrides - Object with methods to override
 */
export function createMockNavigation(overrides: Partial<typeof mockNavigation> = {}) {
  return {
    ...mockNavigation,
    ...overrides,
  };
}

/**
 * Mock navigation state for testing
 */
export const mockNavigationState = {
  index: 0,
  routes: [
    { key: 'Home', name: 'Home' },
    { key: 'Profile', name: 'Profile' },
  ],
  history: [
    { type: 'route', key: 'Home' },
  ],
  key: 'mock-navigation-key',
  routeNames: ['Home', 'Profile'],
  type: 'stack',
  stale: false,
};

/**
 * Mock focusing listener
 */
export const mockFocusListener = {
  add: vi.fn(),
  remove: vi.fn(),
};

/**
 * Reset all mocks between tests
 */
export function resetNavigationMocks() {
  mockNavigation.navigate.mockReset();
  mockNavigation.replace.mockReset();
  mockNavigation.goBack.mockReset();
  mockNavigation.reset.mockReset();
  mockNavigation.push.mockReset();
  mockNavigation.pop.mockReset();
  mockNavigation.popToTop.mockReset();
  mockNavigation.setParams.mockReset();
  mockNavigation.dispatch.mockReset();
}

/**
 * Assert that navigation.navigate was called with specific params
 *
 * @param screenName - Expected screen name
 * @param params - Expected params
 */
export function expectNavigateTo(screenName: string, params?: any) {
  expect(mockNavigation.navigate).toHaveBeenCalledWith(screenName, params);
}

/**
 * Assert that navigation.replace was called with specific params
 *
 * @param screenName - Expected screen name
 * @param params - Expected params
 */
export function expectReplaceWith(screenName: string, params?: any) {
  expect(mockNavigation.replace).toHaveBeenCalledWith(screenName, params);
}

/**
 * Assert that navigation.goBack was called
 */
export function expectGoBack() {
  expect(mockNavigation.goBack).toHaveBeenCalled();
}

/**
 * Assert that navigation.setParams was called with specific params
 *
 * @param params - Expected params
 */
export function expectSetParams(params: any) {
  expect(mockNavigation.setParams).toHaveBeenCalledWith(params);
}
