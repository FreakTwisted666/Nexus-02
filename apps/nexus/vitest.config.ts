import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  plugins: [],
  test: {
    globals: true,
    environment: 'node',
    root: path.resolve(__dirname),
    setupFiles: [
      './src/__tests__/setup.pre.ts', // MUST be first - patches require.cache before RN loads
      './src/__tests__/setup.ts',
    ],
    include: [
      'smoke.test.ts',
      'src/**/__tests__/**/*.{test,spec}.{ts,tsx}',
    ],
    exclude: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/.expo/**'],
    // SSR configuration to avoid transforming certain packages
    ssr: {
      noExternal: true,
    },
    server: {
      deps: {
        // Inline these packages so they get transformed
        inline: [
          'react-native-reanimated',
          'react-native-gesture-handler',
        ],
        // External packages that are mocked in setup.pre.ts or via alias
        external: [
          'react-native',
          'vite',
          'vitest',
          '@react-navigation/native',
          '@react-navigation/native-stack',
          '@react-navigation/routers',
          '@react-navigation/core',
          'react-native-safe-area-context',
          '@testing-library/react-native',
          '@testing-library/jest-native',
          'lucide-react-native',
          'expo-location',
          'expo-battery',
          'expo-network',
          'expo-file-system',
          'expo-sharing',
          'expo-status-bar',
          '@react-native-async-storage/async-storage',
          'convex',
          'convex/react',
          '@clerk/clerk-expo',
          'convex/react-clerk',
        ],
        moduleDirectories: ['node_modules'],
      },
    },
    pool: 'forks',
    poolOptions: {
      forks: {
        singleFork: true,
      },
    },
    testTimeout: 30000,
    hookTimeout: 30000,
    watch: {
      ignore: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/.expo/**'],
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov', 'text-summary'],
      cleanOnRerun: true,
      exclude: [
        'node_modules/',
        '__tests__/',
        '*.test.tsx',
        '*.test.ts',
        '*.spec.tsx',
        '*.spec.ts',
        '**/types/**',
        '**/dist/**',
        '**/build/**',
        '**/.expo/**',
        '**/coverage/**',
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80,
      },
      perFile: false,
      all: true,
      include: ['src/**/*.{ts,tsx}'],
    },
    reporters: ['default'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      // Redirect react-native to mock to avoid esbuild typeof errors
      'react-native': path.resolve(__dirname, './src/__tests__/mocks/react-native.ts'),
      // Redirect react-navigation imports to mocks
      '@react-navigation/native': path.resolve(__dirname, './src/__tests__/mocks/@react-navigation/native.ts'),
      '@react-navigation/native-stack': path.resolve(__dirname, './src/__tests__/mocks/@react-navigation/native-stack.ts'),
      '@react-navigation/routers': path.resolve(__dirname, './src/__tests__/mocks/@react-navigation/native.ts'),
      '@react-navigation/core': path.resolve(__dirname, './src/__tests__/mocks/@react-navigation/native.ts'),
      'react-native-safe-area-context': path.resolve(__dirname, './src/__tests__/mocks/react-native-safe-area-context.ts'),
      'lucide-react-native': path.resolve(__dirname, './src/__tests__/mocks/lucide-react-native.ts'),
      // Expo modules
      'expo-location': path.resolve(__dirname, './src/__tests__/mocks/expo-location.ts'),
      'expo-battery': path.resolve(__dirname, './src/__tests__/mocks/expo-battery.ts'),
      'expo-network': path.resolve(__dirname, './src/__tests__/mocks/expo-network.ts'),
      'expo-file-system': path.resolve(__dirname, './src/__tests__/mocks/expo-file-system.ts'),
      'expo-sharing': path.resolve(__dirname, './src/__tests__/mocks/expo-sharing.ts'),
      'expo-status-bar': path.resolve(__dirname, './src/__tests__/mocks/expo-status-bar.ts'),
      '@react-native-async-storage/async-storage': path.resolve(__dirname, './src/__tests__/mocks/async-storage.ts'),
      // Redirect convex imports to mocks to avoid esbuild typeof errors
      'convex': path.resolve(__dirname, './src/__tests__/mocks/convex.ts'),
      'convex/react': path.resolve(__dirname, './src/__tests__/mocks/convex-react.ts'),
    },
  },
});
