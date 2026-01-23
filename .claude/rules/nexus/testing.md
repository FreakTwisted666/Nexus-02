---
paths:
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "**/*.spec.ts"
  - "**/*.spec.tsx"
  - "**/__tests__/**/*"
---

# NEXUS Testing Requirements

## Test Coverage Target

**Minimum 80% coverage** on core logistics logic (dispatching, fraud detection).

## Test Types

| Type | Purpose | Tool |
|------|---------|------|
| **Unit Tests** | Individual functions, utilities, components | Vitest |
| **Integration Tests** | API endpoints, database operations | Vitest |
| **E2E Tests** | Critical user flows | Detox (mobile) |

## Test-Driven Development (TDD)

### MANDATORY Workflow
1. Write test first (RED)
2. Run test - it should FAIL
3. Write minimal implementation (GREEN)
4. Run test - it should PASS
5. Refactor (IMPROVE)
6. Verify coverage (80%+)

## Unit Tests (Vitest)

### Convex Functions
```typescript
// convex/shipments/__tests__/create.test.ts
import { describe, it, expect, vi } from 'vitest';
import { createShipment } from '../create';

describe('createShipment', () => {
  it('should create a shipment with valid data', async () => {
    const mockCtx = {
      db: { insert: vi.fn().mockResolvedValue('id_123') },
      auth: { getUserIdentity: vi.fn() },
    };

    const result = await createShipment(mockCtx, {
      customerId: 'customer_123',
      pickupLocation: { lat: 14.5995, lng: 120.9842 },
      deliveryLocation: { lat: 14.6095, lng: 120.9942 },
    });

    expect(result).toBe('id_123');
  });
});
```

### Genkit Flows
```typescript
// ai/flows/__tests__/autoDispatch.test.ts
import { describe, it, expect, vi } from 'vitest';
import { autoDispatchFlow } from '../autoDispatch';

describe('Auto-Dispatch Flow', () => {
  it('should recommend 3 drivers for 3 pending shipments', async () => {
    const mockContext = {
      runQuery: vi.fn()
        .mockResolvedValueOnce([/* shipments */])
        .mockResolvedValueOnce([/* drivers */]),
      runMutation: vi.fn(),
      traceId: 'test-trace-123',
      userId: 'test-user',
    };

    const result = await autoDispatchFlow(
      { companyId: 'comp_test', timeWindow: '2 hours' },
      mockContext
    );

    expect(result.recommendations).toHaveLength(3);
    expect(result.recommendations[0].confidence).toBeGreaterThan(0.7);
  });
});
```

## Integration Tests

### Convex Actions
```typescript
// convex/actions/__tests__/autoDispatch.test.ts
import { describe, it, expect } from 'vitest';
import { autoDispatchAction } from '../autoDispatch';

describe('Auto-Dispatch Action', () => {
  it('should call Genkit flow and log results', async () => {
    // Test the full integration with mocked Genkit
  });
});
```

## E2E Tests (Detox)

### Manager App
```typescript
// apps/manager/e2e/autoDispatch.test.ts
describe('AI Auto-Dispatch', () => {
  it('should display AI recommendations when tapping "Auto-Assign"', async () => {
    await element(by.id('shipments-tab')).tap();
    await element(by.id('auto-assign-button')).tap();

    await waitFor(element(by.id('ai-recommendations')))
      .toBeVisible()
      .withTimeout(5000);

    await expect(element(by.id('recommendation-card-0'))).toBeVisible();
  });
});
```

### Driver App
```typescript
// apps/driver/e2e/podCapture.test.ts
describe('POD Capture', () => {
  it('should capture photo and signature', async () => {
    await element(by.id('capture-photo-button')).tap();
    await waitFor(element(by.id('photo-preview'))).toBeVisible();

    await element(by.id('signature-pad')).tap();
    // Simulate signature drawing

    await element(by.id('submit-pod-button')).tap();
    await waitFor(element(by.id('success-message'))).toBeVisible();
  });
});
```

## Test Commands

```bash
# Unit/Integration tests
npm test

# Coverage report
npm run test:coverage

# E2E tests
npm run test:e2e:ios
npm run test:e2e:android

# Genkit flow tests
npm run test:genkit
```

## Test File Locations

| Type | Location |
|------|----------|
| Convex unit tests | `convex/**/__tests__/*.test.ts` |
| Genkit flow tests | `ai/flows/__tests__/*.test.ts` |
| Mobile component tests | `apps/**/__tests__/*.test.tsx` |
| E2E tests | `apps/**/e2e/*.test.ts` |

## Mocking Guidelines

### External Dependencies
- Mock all external APIs (OpenRouteService, Gemini)
- Use Viest's `vi.fn()` for mocking
- Reset mocks between tests

### Example Mock
```typescript
const mockOpenRouteService = vi.fn().mockResolvedValue({
  routes: [{ distance: 5000, duration: 900 }]
});
```

## Test Quality Checklist

Before marking tests complete:
- [ ] Tests written BEFORE implementation (TDD)
- [ ] All edge cases covered
- [ ] Error scenarios tested
- [ ] Coverage ≥ 80%
- [ ] No skipped tests
- [ ] Tests are deterministic (no flaky tests)
- [ ] Mocks are properly cleaned up

## Troubleshooting Test Failures

1. Use **tdd-guide** agent
2. Check test isolation
3. Verify mocks are correct
4. Fix implementation, not tests (unless tests are wrong)
