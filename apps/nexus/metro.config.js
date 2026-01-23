/**
 * Metro Bundler Configuration for NEXUS
 *
 * Integrates NativeWind 4.x for Tailwind CSS support in React Native.
 * @see https://www.nativewind.dev/
 */

const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: './global.css' });
