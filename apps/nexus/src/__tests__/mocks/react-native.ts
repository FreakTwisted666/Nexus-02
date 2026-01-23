/**
 * Mock for react-native
 * (no vitest imports to avoid typeof errors)
 */
import React from 'react';

export const StyleSheet = {
  create: (styles: any) => styles,
  flatten: (style: any) => style,
  absoluteFillObject: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  hairlineWidth: 1,
};

export const View = ({ children, testID, ...props }: any) =>
  React.createElement('view', { 'data-testid': testID, ...props }, children);

export const Text = ({ children, testID, ...props }: any) =>
  React.createElement('text', { 'data-testid': testID, ...props }, children);

export const TextInput = ({ testID, ...props }: any) =>
  React.createElement('textinput', { 'data-testid': testID, ...props });

export const Image = ({ testID, source, ...props }: any) =>
  React.createElement('image', { 'data-testid': testID, src: source?.uri, ...props });

export const ScrollView = ({ children, testID, ...props }: any) =>
  React.createElement('scrollview', { 'data-testid': testID, ...props }, children);

export const FlatList = ({ data, renderItem, testID, ...props }: any) =>
  React.createElement('flatlist', { 'data-testid': testID, data, renderItem, ...props });

export const SectionList = FlatList;

export const ActivityIndicator = ({ testID, ...props }: any) =>
  React.createElement('activityindicator', { 'data-testid': testID || 'activity-indicator', ...props }, 'Loading...');

export const TouchableOpacity = ({ children, testID, onPress, ...props }: any) =>
  React.createElement('touchableopacity', {
    'data-testid': testID,
    onClick: onPress,
    ...props
  }, children);

export const TouchableHighlight = TouchableOpacity;

export const TouchableWithoutFeedback = TouchableOpacity;

export const Pressable = TouchableOpacity;

export const Modal = ({ children, visible, ...props }: any) =>
  visible ? React.createElement('modal', props, children) : null;

export const SafeAreaView = ({ children, testID, ...props }: any) =>
  React.createElement('safeareaview', { 'data-testid': testID, ...props }, children);

export const Switch = ({ testID, value, onValueChange, ...props }: any) =>
  React.createElement('switch', {
    'data-testid': testID,
    value,
    onValueChange,
    ...props
  });

export const StatusBar = () => null;

export const Platform = {
  OS: 'ios',
  select: (obj: any) => obj?.ios ?? obj?.default,
};

export const Dimensions = {
  get: (dim: string) => ({ width: 375, height: 812, scale: 1, fontScale: 1 }),
  addEventListener: () => {},
  removeEventListener: () => {},
};

export const PixelRatio = {
  get: () => 1,
  getFontScale: () => 1,
  getPixelSizeForLayoutSize: (size: number) => size,
};

export const Alert = {
  alert: () => {},
  prompt: () => {},
};

export const Linking = {
  openURL: () => {},
  canOpenURL: () => true,
  getInitialURL: () => null,
  addEventListener: () => {},
  removeEventListener: () => {},
};

export const Animated = {
  View: View,
  Text: Text,
  Image: Image,
  ScrollView: ScrollView,
  createAnimatedComponent: (component: any) => component,
  timing: () => ({ start: (cb: any) => cb && cb({ finished: true }) }),
  spring: () => ({ start: (cb: any) => cb && cb({ finished: true }) }),
  decay: () => ({ start: (cb: any) => cb && cb({ finished: true }) }),
  sequence: () => ({ start: (cb: any) => cb && cb({ finished: true }) }),
  parallel: () => ({ start: (cb: any) => cb && cb({ finished: true }) }),
  delay: (cb: any, time: number) => setTimeout(cb, time),
  event: (handler: any) => handler,
};

export const Easing = {
  linear: 'linear',
  ease: 'ease',
  easeInOut: 'easeInOut',
  in: (v: number) => v,
  out: (v: number) => v,
  inOut: (v: number) => v,
};

export const NativeModules = {};

export default {
  StyleSheet,
  View,
  Text,
  TextInput,
  Image,
  ScrollView,
  FlatList,
  SectionList,
  ActivityIndicator,
  TouchableOpacity,
  TouchableHighlight,
  TouchableWithoutFeedback,
  Pressable,
  Modal,
  SafeAreaView,
  Switch,
  StatusBar,
  Platform,
  Dimensions,
  PixelRatio,
  Alert,
  Linking,
  Animated,
  Easing,
  NativeModules,
};
