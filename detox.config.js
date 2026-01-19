/**
 * Detox E2E Testing Configuration
 *
 * Supports both Manager and Driver apps on iOS simulator and Android emulator.
 * Compatible with Expo 54 and React Native 0.81.5.
 *
 * @see https://wix.github.io/Detox/docs/api/config
 */

module.exports = {
  testRunner: {
    args: {
      '$0': 'jest',
      config: 'e2e/jest.config.js'
    },
    jest: {
      setupTimeout: 120000
    }
  },
  apps: {
    'manager.ios.debug': {
      type: 'ios.app',
      binaryPath: 'apps/manager/ios/build/Build/Products/Debug-iphonesimulator/Manager.app'
    },
    'manager.android.debug': {
      type: 'android.apk',
      binaryPath: 'apps/manager/android/app/build/outputs/apk/debug/app-debug.apk'
    },
    'driver.ios.debug': {
      type: 'ios.app',
      binaryPath: 'apps/driver/ios/build/Build/Products/Debug-iphonesimulator/Driver.app'
    },
    'driver.android.debug': {
      type: 'android.apk',
      binaryPath: 'apps/driver/android/app/build/outputs/apk/debug/app-debug.apk'
    }
  },
  devices: {
    simulator: {
      type: 'ios.simulator',
      device: { type: 'iPhone 15' }
    },
    emulator: {
      type: 'android.emulator',
      device: { avdName: 'Pixel_5_API_33' }
    }
  },
  configurations: {
    'manager.ios.sim.debug': {
      device: 'simulator',
      app: 'manager.ios.debug'
    },
    'manager.android.emu.debug': {
      device: 'emulator',
      app: 'manager.android.debug'
    },
    'driver.ios.sim.debug': {
      device: 'simulator',
      app: 'driver.ios.debug'
    },
    'driver.android.emu.debug': {
      device: 'emulator',
      app: 'driver.android.debug'
    }
  },
  behavior: {
    init: { exposeGlobals: false }
  }
};
