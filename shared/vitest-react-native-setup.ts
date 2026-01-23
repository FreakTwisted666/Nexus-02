/**
 * Shared React Native test setup for Vitest.
 * This file provides stubs for React Native and related packages
 * to work in a Node.js test environment without native binaries.
 *
 * Apps should import this in their setup.pre.ts files.
 */

import { createRequire } from 'node:module';

export interface SetupOptions {
  /** Additional modules to stub (e.g., @react-navigation/native) */
  additionalStubs?: Record<string, unknown>;
}

/**
 * Creates the React Native stub components
 */
export const createReactNativeStub = (React: any) => {
  const createComponent = (name: string) => {
    const Component = ({ children, ...props }: any) =>
      React.createElement(name, props, children);
    Component.displayName = name;
    return Component;
  };

  const stub: any = {
    __esModule: true,
    View: createComponent('View'),
    Text: createComponent('Text'),
    TextInput: createComponent('TextInput'),
    Image: createComponent('Image'),
    Switch: createComponent('Switch'),
    ScrollView: createComponent('ScrollView'),
    Modal: createComponent('Modal'),
    Pressable: createComponent('Pressable'),
    TouchableOpacity: createComponent('TouchableOpacity'),
    TouchableHighlight: createComponent('TouchableHighlight'),
    TouchableWithoutFeedback: createComponent('TouchableWithoutFeedback'),
    StyleSheet: {
      create: (styles: any) => styles,
      flatten: (style: any) => style,
      absoluteFillObject: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
      hairlineWidth: 1,
    },
    Platform: { OS: 'ios', select: (obj: any) => obj?.ios ?? obj?.default },
    Alert: { alert: () => {} },
    NativeModules: {},
    Dimensions: { get: () => ({ width: 0, height: 0, scale: 1, fontScale: 1 }) },
  };
  stub.default = stub;
  return stub;
};

/**
 * Creates a generic TurboModule stub
 */
export const createGenericTurboModule = () =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  new Proxy(
    {},
    {
      get: (_target, prop: string | symbol) => {
        if (prop === 'getConstants') {
          return () => ({});
        }
        return () => {};
      },
    }
  );

/**
 * Sets up the TurboModule registry mock
 */
export const setupTurboModuleRegistry = (require: any, createGenericTurboModule: () => any) => {
  const turboModuleRegistryId = require.resolve(
    'react-native/Libraries/TurboModule/TurboModuleRegistry'
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (require.cache as any)[turboModuleRegistryId] = {
    id: turboModuleRegistryId,
    filename: turboModuleRegistryId,
    loaded: true,
    exports: {
      get: () => ({}),
      getEnforcing: (name: string) => {
        if (name === 'SourceCode') {
          return { getConstants: () => ({ scriptURL: null }) };
        }
        if (name === 'DeviceInfo') {
          return {
            getConstants: () => ({
              Dimensions: {
                windowPhysicalPixels: {
                  width: 0,
                  height: 0,
                  scale: 1,
                  fontScale: 1,
                  densityDpi: 160,
                },
                screenPhysicalPixels: {
                  width: 0,
                  height: 0,
                  scale: 1,
                  fontScale: 1,
                  densityDpi: 160,
                },
              },
              isEdgeToEdge: false,
            }),
          };
        }
        return createGenericTurboModule();
      },
    },
  };
};

/**
 * Main setup function to patch require.cache with React Native stubs
 */
export const setupReactNativeStubs = (options: SetupOptions = {}) => {
  const require = createRequire(import.meta.url);

  // Load React
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const React = require('react');

  // Setup react-native stub
  const reactNativeId = require.resolve('react-native');
  const reactNativeStub = createReactNativeStub(React);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (require.cache as any)[reactNativeId] = {
    id: reactNativeId,
    filename: reactNativeId,
    loaded: true,
    exports: reactNativeStub,
  };

  // Setup Platform stub
  const platformId = require.resolve('react-native/Libraries/Utilities/Platform');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (require.cache as any)[platformId] = {
    id: platformId,
    filename: platformId,
    loaded: true,
    exports: {
      __esModule: true,
      default: reactNativeStub.Platform,
    },
  };

  // Setup TurboModule registry
  setupTurboModuleRegistry(require, createGenericTurboModule);

  // Setup additional stubs (e.g., react-navigation)
  if (options.additionalStubs) {
    for (const [moduleName, moduleExports] of Object.entries(options.additionalStubs)) {
      try {
        const moduleId = require.resolve(moduleName);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (require.cache as any)[moduleId] = {
          id: moduleId,
          filename: moduleId,
          loaded: true,
          exports: moduleExports,
        };
      } catch {
        // Module not found, skip
      }
    }
  }
};
