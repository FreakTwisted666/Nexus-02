module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: [
      "nativewind/babel",
      // Required for Expo 54
      "react-native-reanimated/plugin",
    ],
  };
};
