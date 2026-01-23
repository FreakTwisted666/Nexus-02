/**
 * Mock for expo-network (no vitest imports to avoid typeof errors)
 */

export const NetworkStateType = {
  NONE: 'none',
  UNKNOWN: 'unknown',
  CELLULAR: 'cellular',
  WIFI: 'wifi',
  OTHER: 'other',
};

export const getNetworkStateAsync = () =>
  Promise.resolve({
    type: NetworkStateType.WIFI,
    isConnected: true,
    isInternetReachable: true,
  });

export const getIpAddressAsync = () => Promise.resolve('127.0.0.1');

export const isAirplaneModeEnabledAsync = () => Promise.resolve(false);

export const addNetworkStateListener = () => ({ remove: () => {} });

export const removeNetworkStateListener = () => {};
