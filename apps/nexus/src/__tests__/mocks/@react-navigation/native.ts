/**
 * Mock for @react-navigation/native
 */
import React from 'react';

export const NavigationContainer = ({ children }: any) => children;

export const useNavigation = () => ({
  navigate: () => {},
  goBack: () => {},
  replace: () => {},
  reset: () => {},
  setParams: () => {},
  dispatch: () => {},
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
});

export const useRoute = () => ({
  params: {},
  name: 'Test',
  path: undefined,
});

export const useIsFocused = () => true;

export const useFocusEffect = (fn: any) => {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  React.useEffect(fn, []);
};

export const NavigationContext = React.createContext(null);

export const NavigationHelpersContext = React.createContext(null);

export const useNavigationState = () => [];

export const ServerContext = React.createContext(null);

export const useTheme = () => ({
  dark: false,
  colors: {},
});

export const useLocale = () => 'en';
