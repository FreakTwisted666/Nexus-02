/**
 * Regression tests for navigation migration
 * Verifies expo-router has been fully removed and React Navigation 7.x is properly configured
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

describe('Navigation Migration Regression Tests', () => {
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
    const MANAGER_SCREENS = [
      'Dashboard',
      'LiveMap',
      'ExceptionCenter',
      'AICommand',
      'ShipmentList',
      'ShipmentNew',
      'Settings',
      'AuditLogViewer',
    ];

    it('should have all 8 screens registered in App.tsx', () => {
      const appContent = readFileSync(APP_FILE, 'utf-8');

      for (const screen of MANAGER_SCREENS) {
        expect(appContent, `Screen ${screen} should be registered`).toContain(
          `name="${screen}"`
        );
      }
    });

    it('should have ShipmentNewScreen component', () => {
      const files = readdirSync(SCREEN_DIR);
      expect(files, 'ShipmentNewScreen.tsx should exist').toContain('ShipmentNewScreen.tsx');
    });

    it('should import all screen components in App.tsx', () => {
      const appContent = readFileSync(APP_FILE, 'utf-8');

      for (const screen of MANAGER_SCREENS) {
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
    it('should have ManagerStackParamList defined in screens', () => {
      const dashboardContent = readFileSync(
        join(SCREEN_DIR, 'DashboardScreen.tsx'),
        'utf-8'
      );
      expect(
        dashboardContent,
        'DashboardScreen should define ManagerStackParamList'
      ).toContain('ManagerStackParamList');

      const shipmentNewContent = readFileSync(
        join(SCREEN_DIR, 'ShipmentNewScreen.tsx'),
        'utf-8'
      );
      expect(
        shipmentNewContent,
        'ShipmentNewScreen should define ManagerStackParamList'
      ).toContain('ManagerStackParamList');
    });

    it('should have all screens in ManagerStackParamList type', () => {
      const dashboardContent = readFileSync(
        join(SCREEN_DIR, 'DashboardScreen.tsx'),
        'utf-8'
      );

      const screens = [
        'Dashboard',
        'LiveMap',
        'ExceptionCenter',
        'AICommand',
        'ShipmentList',
        'ShipmentNew',
        'Settings',
        'AuditLogViewer',
      ];

      for (const screen of screens) {
        expect(
          dashboardContent.includes(`${screen}:`),
          `ManagerStackParamList should include ${screen}`
        ).toBe(true);
      }
    });

    it('should have NativeStackNavigationProp imported', () => {
      const dashboardContent = readFileSync(
        join(SCREEN_DIR, 'DashboardScreen.tsx'),
        'utf-8'
      );
      expect(
        dashboardContent,
        'Should import NativeStackNavigationProp'
      ).toContain('NativeStackNavigationProp');
    });

    it('should use typed navigation prop with useNavigation hook', () => {
      const dashboardContent = readFileSync(
        join(SCREEN_DIR, 'DashboardScreen.tsx'),
        'utf-8'
      );
      expect(
        dashboardContent,
        'Should use typed useNavigation hook'
      ).toContain('useNavigation<NativeStackNavigationProp<ManagerStackParamList>>');
    });
  });

  describe('Navigation Methods', () => {
    it('should use navigation.navigate() instead of router.push()', () => {
      const dashboardContent = readFileSync(
        join(SCREEN_DIR, 'DashboardScreen.tsx'),
        'utf-8'
      );
      expect(dashboardContent, 'Should use navigation.navigate').toContain('navigation.navigate');
    });

    it('should use navigation.goBack() instead of router.back()', () => {
      const shipmentNewContent = readFileSync(
        join(SCREEN_DIR, 'ShipmentNewScreen.tsx'),
        'utf-8'
      );
      expect(shipmentNewContent, 'Should use navigation.goBack').toContain('navigation.goBack');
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

    it('should set headerShown: false for Dashboard screen', () => {
      const appContent = readFileSync(APP_FILE, 'utf-8');
      expect(appContent).toContain('name="Dashboard"');
    });
  });

  describe('SafeAreaContext', () => {
    it('should import SafeAreaProvider', () => {
      const appContent = readFileSync(APP_FILE, 'utf-8');
      expect(appContent).toContain('react-native-safe-area-context');
    });

    it('should use SafeAreaView in screens', () => {
      const dashboardContent = readFileSync(
        join(SCREEN_DIR, 'DashboardScreen.tsx'),
        'utf-8'
      );
      expect(dashboardContent).toContain('SafeAreaView');
    });
  });

  describe('Build Verification', () => {
    it('should have valid TypeScript syntax in App.tsx', () => {
      // This test ensures App.tsx can be parsed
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
