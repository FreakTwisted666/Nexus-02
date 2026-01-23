/**
 * Mock for expo-battery (no vitest imports to avoid typeof errors)
 */

export const BatteryState = {
  UNKNOWN: 0,
  UNPLUGGED: 1,
  CHARGING: 2,
  FULL: 3,
};

export const getBatteryLevelAsync = () => Promise.resolve(0.8);

export const getBatteryStateAsync = () => Promise.resolve(BatteryState.CHARGING);

export const isAvailableAsync = () => Promise.resolve(true);

export const addBatteryStateListener = () => ({ remove: () => {} });

export const addBatteryLevelListener = () => ({ remove: () => {} });

export const removeBatteryStateListener = () => {};

export const removeBatteryLevelListener = () => {};
