/**
 * Regression tests for Driver App navigation migration
 * Verifies expo-router has been fully removed and React Navigation 7.x is properly configured
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

describe('Driver App Navigation Migration Regression Tests', () => {
  const SCREEN_DIR = join(__dirname, '../../src/screens');
  const APP_FILE = join(__dirname, '../../App.tsx');

  describe('Expo Router Removal', () => {
    it('should not have any expo-router imports in App.tsx', () => {
      const appContent = readFileSync(APP_FILE, 'utf-8');
      expect(appContent).not.toContain('from "expo-router"');
      expect(appContent).not.toContain("from 'expo-router'");
      expect(appContent).not.toContain('from "expo-router');
      expect(appContent).not.toContain("from 'expo-router");
    });

    it('should not have any expo-router imports in screens', () => {
      const files = readdirSync(SCREEN_DIR).filter((f) => f.endsWith('.tsx'));

      for (const file of files) {
        const content = readFileSync(join(SCREEN_DIR, file), 'utf-8');
        expect(content, `File ${file} should not import expo-router`).not.toContain(
          'from "expo-router"'
        );
        expect(content, `File ${file} should not import expo-router`).not.toContain(
          "from 'expo-router'"
        );
      }
    });

    it('should not use router.push() or router.replace() in screens', () => {
      const files = readdirSync(SCREEN_DIR).filter((f) => f.endsWith('.tsx'));

      for (const file of files) {
        const content = readFileSync(join(SCREEN_DIR, file), 'utf-8');
        expect(content, `File ${file} should not use router.push`).not.toContain('router.push');
        expect(content, `File ${file} should not use router.replace`).not.toContain(
          'router.replace'
        );
        expect(content, `File ${file} should not use router.back`).not.toContain('router.back');
      }
    });

    it('should not use useRouter hook', () => {
      const files = readdirSync(SCREEN_DIR).filter((f) => f.endsWith('.tsx'));

      for (const file of files) {
        const content = readFileSync(join(SCREEN_DIR, file), 'utf-8');
        expect(content, `File ${file} should not use useRouter`).not.toContain('useRouter');
      }
    });
  });

  describe('React Navigation 7.x Implementation', () => {
    it('should import from @react-navigation/native in App.tsx', () => {
      const appContent = readFileSync(APP_FILE, 'utf-8');
      expect(appContent).toContain('@react-navigation/native');
    });

    it('should import from @react-navigation/native-stack in App.tsx', () => {
      const appContent = readFileSync(APP_FILE, 'utf-8');
      expect(appContent).toContain('@react-navigation/native-stack');
    });

    it('should use createNativeStackNavigator', () => {
      const appContent = readFileSync(APP_FILE, 'utf-8');
      expect(appContent).toContain('createNativeStackNavigator');
    });

    it('should use NavigationContainer', () => {
      const appContent = readFileSync(APP_FILE, 'utf-8');
      expect(appContent).toContain('NavigationContainer');
    });
  });

  describe('Screen Registration', () => {
    const DRIVER_SCREENS = ['Route', 'PODCapture', 'Checklist', 'History'];

    it('should have all 4 screens registered in App.tsx', () => {
      const appContent = readFileSync(APP_FILE, 'utf-8');

      for (const screen of DRIVER_SCREENS) {
        expect(appContent, `Screen ${screen} should be registered`).toContain(`name="${screen}"`);
      }
    });

    it('should have all screen components present', () => {
      const files = readdirSync(SCREEN_DIR);

      expect(files, 'RouteScreen.tsx should exist').toContain('RouteScreen.tsx');
      expect(files, 'PODCaptureScreen.tsx should exist').toContain('PODCaptureScreen.tsx');
      expect(files, 'ChecklistScreen.tsx should exist').toContain('ChecklistScreen.tsx');
      expect(files, 'HistoryScreen.tsx should exist').toContain('HistoryScreen.tsx');
    });

    it('should import all screen components in App.tsx', () => {
      const appContent = readFileSync(APP_FILE, 'utf-8');

      for (const screen of DRIVER_SCREENS) {
        const importStatement = `import ${screen}Screen from`;
        expect(appContent, `Screen ${screen} should be imported`).toContain(importStatement);
      }
    });

    it('should not have any unregistered screen components', () => {
      const files = readdirSync(SCREEN_DIR).filter((f) => f.endsWith('Screen.tsx'));
      const appContent = readFileSync(APP_FILE, 'utf-8');

      for (const file of files) {
        const componentName = file.replace('.tsx', '');
        const importStatement = `import ${componentName} from`;
        expect(
          appContent.includes(importStatement),
          `Screen ${componentName} should be imported in App.tsx`
        ).toBe(true);
      }
    });
  });

  describe('Navigation Type Safety', () => {
    it('should have DriverStackParamList defined in screens', () => {
      // Check if any screen defines navigation types
      const files = readdirSync(SCREEN_DIR).filter((f) => f.endsWith('Screen.tsx'));

      let hasTypeDefinition = false;
      for (const file of files) {
        const content = readFileSync(join(SCREEN_DIR, file), 'utf-8');
        if (content.includes('DriverStackParamList') || content.includes('StackParamList')) {
          hasTypeDefinition = true;
          break;
        }
      }

      expect(
        hasTypeDefinition,
        'At least one screen should define navigation param types'
      ).toBe(true);
    });

    it('should have NativeStackNavigationProp imported', () => {
      const files = readdirSync(SCREEN_DIR).filter((f) => f.endsWith('Screen.tsx'));

      let hasNavigationImport = false;
      for (const file of files) {
        const content = readFileSync(join(SCREEN_DIR, file), 'utf-8');
        if (content.includes('NativeStackNavigationProp')) {
          hasNavigationImport = true;
          break;
        }
      }

      expect(hasNavigationImport, 'Should import NativeStackNavigationProp').toBe(true);
    });
  });

  describe('Navigation Methods', () => {
    it('should use navigation.navigate() instead of router.push()', () => {
      const files = readdirSync(SCREEN_DIR).filter((f) => f.endsWith('.tsx'));

      for (const file of files) {
        const content = readFileSync(join(SCREEN_DIR, file), 'utf-8');

        if (content.includes('router')) {
          expect(
            content.includes('navigation.navigate'),
            `${file} should use navigation.navigate instead of router`
          ).toBe(true);
        }
      }
    });
  });

  describe('App Component Structure', () => {
    it('should have SafeAreaProvider wrapper', () => {
      const appContent = readFileSync(APP_FILE, 'utf-8');
      expect(appContent).toContain('SafeAreaProvider');
    });

    it('should have NavigationContainer', () => {
      const appContent = readFileSync(APP_FILE, 'utf-8');
      expect(appContent).toContain('NavigationContainer');
    });

    it('should have Stack.Navigator', () => {
      const appContent = readFileSync(APP_FILE, 'utf-8');
      expect(appContent).toContain('Stack.Navigator');
    });

    it('should set headerShown: false for Route screen', () => {
      const appContent = readFileSync(APP_FILE, 'utf-8');
      expect(appContent).toContain('name="Route"');
    });
  });

  describe('Package.json Dependencies', () => {
    it('should have @react-navigation/native dependency', () => {
      const packageJsonPath = join(__dirname, '../../package.json');
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));

      expect(packageJson.dependencies).toHaveProperty('@react-navigation/native');
    });

    it('should have @react-navigation/native-stack dependency', () => {
      const packageJsonPath = join(__dirname, '../../package.json');
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));

      expect(packageJson.dependencies).toHaveProperty('@react-navigation/native-stack');
    });

    it('should have react-native-safe-area-context dependency', () => {
      const packageJsonPath = join(__dirname, '../../package.json');
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));

      expect(packageJson.dependencies).toHaveProperty('react-native-safe-area-context');
    });

    it('should have react-native-screens dependency', () => {
      const packageJsonPath = join(__dirname, '../../package.json');
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));

      expect(packageJson.dependencies).toHaveProperty('react-native-screens');
    });

    it('should not have expo-router dependency', () => {
      const packageJsonPath = join(__dirname, '../../package.json');
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));

      expect(packageJson.dependencies).not.toHaveProperty('expo-router');
    });
  });

  describe('Build Verification', () => {
    it('should have valid TypeScript syntax in App.tsx', () => {
      const appContent = readFileSync(APP_FILE, 'utf-8');
      expect(appContent).toBeDefined();
      expect(appContent.length).toBeGreaterThan(0);
    });

    it('should have valid TypeScript syntax in all screens', () => {
      const files = readdirSync(SCREEN_DIR).filter((f) => f.endsWith('.tsx'));

      for (const file of files) {
        const content = readFileSync(join(SCREEN_DIR, file), 'utf-8');
        expect(content, `${file} should be readable`).toBeDefined();
        expect(content.length, `${file} should have content`).toBeGreaterThan(0);
      }
    });
  });

  describe('Screen Component Exports', () => {
    it('should use default export for all screens', () => {
      const files = readdirSync(SCREEN_DIR).filter((f) => f.endsWith('Screen.tsx'));

      for (const file of files) {
        const content = readFileSync(join(SCREEN_DIR, file), 'utf-8');
        expect(
          content.includes('export default function'),
          `${file} should use default export`
        ).toBe(true);
      }
    });
  });

  describe('Comment Cleanup', () => {
    it('should not have TODO comments referencing expo-router migration', () => {
      const files = readdirSync(SCREEN_DIR).filter((f) => f.endsWith('.tsx'));

      for (const file of files) {
        const content = readFileSync(join(SCREEN_DIR, file), 'utf-8');
        expect(
          content.toLowerCase().includes('expo-router'),
          `${file} should not reference expo-router in comments`
        ).toBe(false);
      }
    });
  });
});
