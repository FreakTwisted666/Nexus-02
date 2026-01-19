import { ReactNode } from 'react';
import { render } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { vi } from 'vitest';

export const mockNavigate = vi.fn();
export const mockGoBack = vi.fn();
export const mockReplace = vi.fn();
export const mockReset = vi.fn();
export const mockSetParams = vi.fn();
export const mockDispatch = vi.fn();

export const mockNavigation = {
  navigate: mockNavigate,
  goBack: mockGoBack,
  replace: mockReplace,
  reset: mockReset,
  setParams: mockSetParams,
  dispatch: mockDispatch,
  canGoBack: vi.fn(() => true),
  isFocused: vi.fn(() => true),
  getId: vi.fn(),
  getParent: vi.fn(),
  getState: vi.fn(),
};

export type DriverStackParamList = {
  Route: undefined;
  PODCapture: { shipmentId: string };
  Checklist: { routeId: string };
  History: undefined;
};

export type MockNavigation = typeof mockNavigation;

export function createNavigationWrapper() {
  const Stack = createNativeStackNavigator();

  return ({ children }: { children: ReactNode }) => (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen
          name="TestScreen"
          component={() => children}
          options={{ headerShown: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export function renderWithNavigation(
  component: React.ReactElement,
  options?: { wrapper?: any }
) {
  const wrapper = options?.wrapper || createNavigationWrapper();
  return render(component, { wrapper });
}
