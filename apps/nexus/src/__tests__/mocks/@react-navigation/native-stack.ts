/**
 * Mock for @react-navigation/native-stack
 */
import React from 'react';

export const createNativeStackNavigator = () => ({
  Navigator: ({ children }: any) => children,
  Screen: ({ children }: any) => children,
});

export const NativeStackView = 'NativeStackView';
export const NativeStackScreen = 'NativeStackScreen';
