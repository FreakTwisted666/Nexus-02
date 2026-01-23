/**
 * NEXUS Fleet Management - Smoke Tests
 *
 * Basic smoke tests to verify core functionality is accessible.
 * These tests should always pass and serve as a quick health check.
 *
 * Run: npx tsx tests/smoke.test.ts
 */

import { describe, it, expect } from 'vitest';

describe('NEXUS Smoke Tests', () => {
  describe('Project Structure', () => {
    it('should have all required modules', async () => {
      const fs = await import('node:fs/promises');
      const path = await import('node:path');

      const root = process.cwd();
      const requiredPaths = [
        'apps/manager/src',
        'apps/driver/src',
        'convex',
        'ai/flows',
        'ai/tools',
      ];

      for (const requiredPath of requiredPaths) {
        const fullPath = path.join(root, requiredPath);
        const exists = await fs.access(fullPath).then(() => true).catch(() => false);
        expect(exists).toBe(true);
      }
    });

    it('should have package.json in all apps', async () => {
      const fs = await import('node:fs/promises');
      const path = await import('node:path');

      const packageJsons = [
        'apps/manager/package.json',
        'apps/driver/package.json',
        'package.json',
      ];

      for (const pkgPath of packageJsons) {
        const fullPath = path.join(process.cwd(), pkgPath);
        const content = await fs.readFile(fullPath, 'utf-8');
        const pkg = JSON.parse(content);
        expect(pkg).toBeDefined();
        expect(pkg.name).toBeDefined();
      }
    });
  });

  describe('TypeScript Compilation', () => {
    it('should import Convex types', async () => {
      const types = await import('../convex/_generated/dataModel');
      expect(types).toBeDefined();
    });

    it('should import Convex API', async () => {
      const api = await import('../convex/_generated/api');
      expect(api).toBeDefined();
      expect(api.ai).toBeDefined();
      expect(api.shipments).toBeDefined();
      expect(api.drivers).toBeDefined();
    });
  });

  describe('BYOK Utilities', () => {
    it('should import BYOK utilities', async () => {
      const byok = await import('../ai/lib/byok');
      expect(byok).toBeDefined();
      expect(byok.getApiKeyForCompany).toBeInstanceOf(Function);
      expect(byok.generateWithBYOK).toBeInstanceOf(Function);
    });
  });

  describe('Location Utilities', () => {
    it('should import location utilities', async () => {
      const locUtils = await import('../apps/driver/src/utils/locationUtils');
      expect(locUtils).toBeDefined();
      expect(locUtils.calculateDistance).toBeInstanceOf(Function);
      expect(locUtils.boundsToTileCoords).toBeInstanceOf(Function);
    });
  });
});
