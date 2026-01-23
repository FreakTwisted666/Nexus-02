import React from 'react';
import { ReactNode } from 'react';
import { render } from '@testing-library/react-native';

/**
 * Passthrough component that renders children without a wrapper.
 * Used for mocking React Native components in tests.
 */
export const Passthrough = ({ children }: { children: React.ReactNode }) =>
  React.createElement(React.Fragment, null, children);

/**
 * Creates a mock function for testing (vitest/jest compatible).
 * Avoids importing vi directly to prevent esbuild transformation issues.
 */
const createMockFn = () => {
  const fn = (...args: unknown[]) => fn as unknown;
  fn.mockCalls = [] as unknown[][];
  fn.mockImplementation = (impl: () => unknown) => impl;
  fn.mockReturnValue = (val: unknown) => val;
  fn.mockResolvedValue = (val: unknown) => Promise.resolve(val);
  return fn;
};

/**
 * Mock navigation functions.
 */
export const mockNavigate = createMockFn() as any;
export const mockGoBack = createMockFn() as any;
export const mockReplace = createMockFn() as any;
export const mockReset = createMockFn() as any;
export const mockSetParams = createMockFn() as any;
export const mockDispatch = createMockFn() as any;

/**
 * Default navigation mock for testing.
 */
export const mockNavigation = {
  navigate: mockNavigate,
  goBack: mockGoBack,
  replace: mockReplace,
  reset: mockReset,
  setParams: mockSetParams,
  dispatch: mockDispatch,
  canGoBack: () => true,
  isFocused: () => true,
  getId: () => 'test-id',
  getParent: () => null,
  getState: () => ({
    key: 'test',
    index: 0,
    routeNames: [],
    routes: [],
    history: undefined,
    stale: false,
    type: 'stack',
  }),
};

/**
 * Mock route object for testing.
 */
export const mockRoute = {
  params: {},
  name: 'test',
  key: 'test',
  path: undefined,
};

/**
 * Creates a navigation wrapper for testing.
 */
export function createNavigationWrapper() {
  return ({ children }: { children: ReactNode }) =>
    React.createElement(React.Fragment, null, children);
}

/**
 * Renders a component with navigation context.
 */
export function renderWithNavigation(
  component: React.ReactElement,
  options?: { wrapper?: any }
) {
  const wrapper = options?.wrapper || createNavigationWrapper();
  return render(component, { wrapper });
}

/**
 * Creates a mock FlatList component for testing.
 */
export const createMockFlatList = (MockFn: any) => {
  return React.forwardRef(
    (
      {
        data,
        renderItem,
        keyExtractor,
        ListEmptyComponent,
      }: {
        data?: unknown[];
        renderItem?: (info: { item: any; index: number }) => React.ReactElement | null;
        keyExtractor?: (item: any, index: number) => string;
        ListEmptyComponent?: React.ReactElement | (() => React.ReactElement | null) | null;
      },
      _ref: unknown
    ) => {
      const listData = Array.isArray(data) ? data : [];
      if (listData.length === 0) {
        if (typeof ListEmptyComponent === 'function') return ListEmptyComponent();
        return ListEmptyComponent ?? React.createElement(React.Fragment, null);
      }

      return React.createElement(
        React.Fragment,
        null,
        ...listData.map((item, index) => {
          const key = keyExtractor ? keyExtractor(item, index) : String(index);
          const rendered = renderItem ? renderItem({ item, index }) : null;
          return React.createElement(React.Fragment, { key }, rendered);
        })
      );
    }
  );
};

/**
 * Mock FlatList component using vitest's vi.fn.
 */
export const MockFlatList = createMockFlatList(createMockFn);

/**
 * Creates a mock draggable FlatList component for testing.
 */
export const createMockDraggableFlatList = () => {
  const DraggableFlatList = ({
    data = [],
    renderItem,
    ListEmptyComponent,
  }: {
    data?: any[];
    renderItem?: (info: any) => React.ReactElement | null;
    ListEmptyComponent?: React.ReactElement | null;
  }) => {
    if (!data?.length) return ListEmptyComponent ?? null;
    return React.createElement(
      React.Fragment,
      null,
      data.map((item, index) =>
        renderItem
          ? renderItem({ item, index, drag: createMockFn(), isActive: false })
          : null
      )
    );
  };
  return DraggableFlatList;
};

/**
 * Mock DraggableFlatList component.
 */
export const MockDraggableFlatList = createMockDraggableFlatList();

/**
 * Type exports for TypeScript
 * Defined explicitly to avoid esbuild typeof issues
 */
export type MockFunction = (...args: unknown[]) => unknown;

export interface MockNavigation {
  navigate: MockFunction;
  goBack: MockFunction;
  replace: MockFunction;
  reset: MockFunction;
  setParams: MockFunction;
  dispatch: MockFunction;
  canGoBack: () => boolean;
  isFocused: () => boolean;
  getId: () => string;
  getParent: () => null;
  getState: () => {
    key: string;
    index: number;
    routeNames: string[];
    routes: unknown[];
    history: unknown;
    stale: boolean;
    type: string;
  };
}
