/**
 * Mock for expo-sharing (no vitest imports to avoid typeof errors)
 */

export const shareAsync = () => Promise.resolve();

export const isAvailableAsync = () => Promise.resolve(true);
