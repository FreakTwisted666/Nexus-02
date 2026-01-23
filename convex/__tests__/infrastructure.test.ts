/**
 * Test Infrastructure Verification
 *
 * Verifies that MockConvexContext and vitest globals are properly configured.
 */

import { describe, it, expect, vi } from 'vitest';

describe('Test Infrastructure', () => {
  it('should have access to vitest globals', () => {
    expect(describe).toBeDefined();
    expect(it).toBeDefined();
    expect(expect).toBeDefined();
    expect(vi).toBeDefined();
    expect(beforeEach).toBeDefined();
    expect(afterEach).toBeDefined();
    expect(beforeAll).toBeDefined();
    expect(afterAll).toBeDefined();
  });

  it('should have access to MockConvexContext type', () => {
    // This test verifies that MockConvexContext is available as a type
    // by using it in a type annotation
    let ctx: MockConvexContext;

    // Create a mock context
    ctx = {
      runQuery: vi.fn(),
      runMutation: vi.fn(),
      auth: {
        getUserIdentity: vi.fn().mockResolvedValue({
          subject: 'test-user',
          tokenIdentifier: 'test-token',
        }),
        getToken: vi.fn().mockResolvedValue('test-token'),
      },
      db: {
        get: vi.fn(),
        query: vi.fn(),
        insert: vi.fn(),
        patch: vi.fn(),
        replace: vi.fn(),
        delete: vi.fn(),
      },
    };

    expect(ctx.runQuery).toBeDefined();
    expect(ctx.runMutation).toBeDefined();
    expect(ctx.auth).toBeDefined();
    expect(ctx.db).toBeDefined();
  });

  it('should have access to test helpers from testHelpers.ts', async () => {
    const { mockConvexContext, createTestCompany } = await import('./testHelpers');

    expect(mockConvexContext).toBeDefined();
    expect(createTestCompany).toBeDefined();

    const mockCtx = mockConvexContext();
    expect(mockCtx).toBeDefined();
    expect(mockCtx.runQuery).toBeDefined();

    const company = createTestCompany();
    expect(company).toBeDefined();
    expect(company._id).toBeDefined();
  });
});
