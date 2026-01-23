/**
 * Screen File Verification Tests
 *
 * TDD Approach: Tests written FIRST to detect missing files
 * before running the full app.
 *
 * Note: This test verifies files exist rather than trying to import them.
 * Import-based tests would require jsdom environment which has setup issues.
 *
 * @module __tests__/unit/ScreenImportVerification
 */

import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

const srcDir = join(__dirname, '../..');

// Helper function to verify a file exists and is not empty
const verifyFile = (relativePath: string): { exists: boolean; hasContent: boolean; error?: string } => {
  const fullPath = join(srcDir, relativePath);
  try {
    if (!existsSync(fullPath)) {
      return { exists: false, hasContent: false, error: 'File does not exist' };
    }
    const content = readFileSync(fullPath, 'utf-8');
    if (content.trim().length === 0) {
      return { exists: true, hasContent: false, error: 'File is empty' };
    }
    return { exists: true, hasContent: true };
  } catch (error) {
    return { exists: false, hasContent: false, error: String(error) };
  }
};

describe('Auth Screens: File Verification', () => {
  it('should have SignInScreen file', () => {
    const result = verifyFile('screens/auth/SignInScreen.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });

  it('should have SignUpScreen file', () => {
    const result = verifyFile('screens/auth/SignUpScreen.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });
});

describe('Driver Screens: File Verification', () => {
  it('should have RouteScreen file', () => {
    const result = verifyFile('screens/driver/RouteScreen.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });

  it('should have ChecklistScreen file', () => {
    const result = verifyFile('screens/driver/ChecklistScreen.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });

  it('should have HistoryScreen file', () => {
    const result = verifyFile('screens/driver/HistoryScreen.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });

  it('should have PODCaptureScreen file', () => {
    const result = verifyFile('screens/driver/PODCaptureScreen.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });
});

describe('Manager Screens: File Verification', () => {
  it('should have DashboardScreen file', () => {
    const result = verifyFile('screens/manager/DashboardScreen.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });

  it('should have LiveMapScreen file', () => {
    const result = verifyFile('screens/manager/LiveMapScreen.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });

  it('should have ExceptionCenterScreen file', () => {
    const result = verifyFile('screens/manager/ExceptionCenterScreen.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });

  it('should have AICommandScreen file', () => {
    const result = verifyFile('screens/manager/AICommandScreen.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });

  it('should have ShipmentListScreen file', () => {
    const result = verifyFile('screens/manager/ShipmentListScreen.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });

  it('should have ShipmentNewScreen file', () => {
    const result = verifyFile('screens/manager/ShipmentNewScreen.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });

  it('should have SettingsScreen file', () => {
    const result = verifyFile('screens/manager/SettingsScreen.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });

  it('should have AuditLogViewerScreen file', () => {
    const result = verifyFile('screens/manager/AuditLogViewerScreen.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });
});

describe('Shared Screens: File Verification', () => {
  it('should have LoadingScreen file', () => {
    const result = verifyFile('screens/shared/LoadingScreen.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });
});

describe('Navigation Components: File Verification', () => {
  it('should have AuthStack file', () => {
    const result = verifyFile('navigation/AuthStack.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });

  it('should have ManagerStack file', () => {
    const result = verifyFile('navigation/ManagerStack.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });

  it('should have DriverStack file', () => {
    const result = verifyFile('navigation/DriverStack.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });

  it('should have AppNavigator file', () => {
    const result = verifyFile('navigation/AppNavigator.tsx');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });
});

describe('Hooks: File Verification', () => {
  it('should have useUserRole hook file', () => {
    const result = verifyFile('hooks/useUserRole.ts');
    expect(result.exists).toBe(true);
    expect(result.hasContent).toBe(true);
  });
});

describe('Screen Content Verification: testID Props', () => {
  it('should verify screens have testID props for E2E testing', () => {
    const screens = [
      'screens/auth/SignInScreen.tsx',
      'screens/auth/SignUpScreen.tsx',
      'screens/driver/RouteScreen.tsx',
      'screens/driver/ChecklistScreen.tsx',
      'screens/driver/HistoryScreen.tsx',
      'screens/driver/PODCaptureScreen.tsx',
      'screens/manager/DashboardScreen.tsx',
      'screens/manager/LiveMapScreen.tsx',
      'screens/manager/ExceptionCenterScreen.tsx',
      'screens/manager/AICommandScreen.tsx',
      'screens/manager/ShipmentListScreen.tsx',
      'screens/manager/ShipmentNewScreen.tsx',
      'screens/manager/SettingsScreen.tsx',
      'screens/manager/AuditLogViewerScreen.tsx',
      'screens/shared/LoadingScreen.tsx',
    ];

    const screensWithoutTestID: string[] = [];

    for (const screen of screens) {
      const content = verifyFile(screen);
      if (content.exists && content.hasContent) {
        const fileContent = readFileSync(join(srcDir, screen), 'utf-8');
        if (!fileContent.includes('testID=')) {
          screensWithoutTestID.push(screen);
        }
      }
    }

    expect(screensWithoutTestID).toEqual([]);
  });
});
