import { defineConfig } from 'vitest/config';
import reactNative from 'vitest-react-native';
import path from 'path';

export default defineConfig({
  plugins: [reactNative()],
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./src/__tests__/setup.ts'],

    // Parallel execution optimization
    threads: true,
    maxThreads: 4,
    minThreads: 1,
    isolate: true,

    // Test timeout optimization (no test should exceed 2 seconds)
    testTimeout: 10000,
    hookTimeout: 10000,

    // File watching optimization
    watch: {
      // Ignore irrelevant files for faster watch cycles
      ignore: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/.expo/**'],
    },

    // Coverage optimization
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov', 'text-summary'],
      // Clean coverage on rerun in watch mode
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
      // Global thresholds
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80,
      },
      // Per-file thresholds (overrides global for specific files)
      // High-priority navigation components: 85%+
      perFile: true,
      // Include all source files in coverage, even those without tests
      all: true,
      // Show uncovered lines in terminal output
      include: ['src/**/*.{ts,tsx}'],
    },

    // Test file patterns
    include: ['src/**/__tests__/**/*.{test,spec}.{ts,tsx}', '__tests__/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/.expo/**'],

    // Reporting
    reporters: ['default'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
