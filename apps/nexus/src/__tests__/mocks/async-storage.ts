/**
 * Mock for @react-native-async-storage/async-storage
 * (no vitest imports to avoid typeof errors)
 */

export const getItem = () => Promise.resolve(null);

export const setItem = () => Promise.resolve();

export const removeItem = () => Promise.resolve();

export const clear = () => Promise.resolve();

export const getAllKeys = () => Promise.resolve([]);

export const multiGet = () => Promise.resolve([]);

export const multiSet = () => Promise.resolve();

export const multiRemove = () => Promise.resolve();

export const multiMerge = () => Promise.resolve();

export const mergeItem = () => Promise.resolve();

export const flushGetRequests = () => Promise.resolve();

export default {
  getItem,
  setItem,
  removeItem,
  clear,
  getAllKeys,
  multiGet,
  multiSet,
  multiRemove,
  multiMerge,
  mergeItem,
  flushGetRequests,
};
