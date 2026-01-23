/**
 * Mock for expo-status-bar (no vitest imports to avoid typeof errors)
 */

export const setStatusBarStyle = () => {};

export const setStatusBarHidden = () => {};

export const setStatusBarBackgroundColor = () => {};

export const setStatusBarTranslucent = () => {};

export const getStatusBarHeightAsync = () => Promise.resolve(0);

export const StatusBarStyle = {
  LIGHT: 'light-content',
  DARK: 'dark-content',
  DEFAULT: 'default',
};

export const StatusBarAnimation = {
  NONE: 'none',
  FADE: 'fade',
  SLIDE: 'slide',
};
