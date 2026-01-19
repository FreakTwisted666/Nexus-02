# NEXUS Test Strategy

**Version**: 1.0
**Date**: 2025-01-17
**Project**: NEXUS Fleet Management Platform
**Coverage Target**: 80%+ overall

---

## Executive Summary

NEXUS currently has **8% test coverage** (14/175 components tested). This strategy document outlines a comprehensive approach to achieving **80%+ coverage** across all critical domains, with priority given to security-critical authentication, AI workflows, and core business logic.

### Current State
- **Tested**: 14 components (utility functions only)
- **Untested**: 161 components
- **Critical gaps**: Authentication, AI workflows, mobile apps

### Target State
- **Overall coverage**: ≥80%
- **Critical paths**: ≥95%
- **Business logic**: ≥90%
- **Components**: ≥75%

---

## 1. Testing Stack

### 1.1 Unit & Integration Tests
- **Framework**: Vitest
- **Assertions**: Vitest built-in + Chai
- **Mocking**: Vitest vi.mock()
- **Coverage**: c8 (built into Vitest)

### 1.2 E2E Tests
- **Framework**: Detox (for React Native)
- **Platform**: iOS Simulator, Android Emulator

### 1.3 Test Utilities
- **Convex Test Helpers**: `@convex-dev/unit-tests`
- **React Testing Library**: `@testing-library/react-native`
- **Genkit Test Utilities**: `@genkit-ai/core/testing`

---

## 2. Test Structure

### 2.1 Directory Layout

```
nexus-02/
├── convex/
│   ├── __tests__/
│   │   ├── fixtures/           # Test data factories
│   │   ├── helpers/            # Test utilities
│   │   ├── lib/                # Auth tests
│   │   ├── shipments/          # Shipment logic tests
│   │   ├── gps_logs/           # GPS & fraud tests
│   │   ├── cost_tracking/      # Cost tracking tests
│   │   ├── drivers/            # Driver management tests
│   │   ├── companies/          # Multi-tenancy tests
│   │   └── exceptions/         # Exception handling tests
│
├── ai/
│   ├── __tests__/
│   │   ├── fixtures/           # AI test data
│   │   ├── flows/              # Genkit flow tests
│   │   ├── tools/              # Genkit tools tests
│   │   └── rag/                # RAG system tests
│
├── apps/manager/
│   ├── __tests__/
│   │   ├── fixtures/           # Manager app test data
│   │   ├── screens/            # Screen component tests
│   │   ├── components/         # Reusable component tests
│   │   ├── hooks/              # Custom hook tests
│   │   └── services/           # Service layer tests
│   └── e2e/                    # E2E tests
│       ├── auth.e2e.ts
│       ├── dispatch.e2e.ts
│       └── ai_command.e2e.ts
│
└── apps/driver/
    ├── __tests__/
    │   ├── fixtures/           # Driver app test data
    │   ├── screens/            # Screen component tests
    │   ├── components/         # Reusable component tests
    │   ├── hooks/              # Custom hook tests
    │   └── services/           # Service layer tests
    └── e2e/                    # E2E tests
        ├── route.e2e.ts
        ├── pod_capture.e2e.ts
        └── offline_sync.e2e.ts
```

### 2.2 Test File Naming

| Type | Pattern | Example |
|------|---------|---------|
| Unit Test | `<filename>.test.ts` | `auth.test.ts` |
| Integration Test | `<module>.integration.test.ts` | `shipments.integration.test.ts` |
| E2E Test | `<feature>.e2e.ts` | `dispatch_flow.e2e.ts` |

---

## 3. Test Templates

### 3.1 Convex Function Test Template

```typescript
/**
 * <Module> - Test Suite
 *
 * Tests for <functionality>
 *
 * Run with: npx vitest convex/<path>/__tests__
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { convexTest } from '@convex-dev/unit-tests';
import type { ApiFromModules } from '../_generated/api';

describe('<Module>', () => {
  let ctx: any;

  beforeEach(async () => {
    ctx = await convexTest();
  });

  describe('happy path', () => {
    it('should <do something>', async () => {
      // Arrange
      const input = { /* test data */ };

      // Act
      const result = await ctx.runQuery('apiName:queryName', input);

      // Assert
      expect(result).toBeDefined();
      expect(result.someField).toEqual('expectedValue');
    });
  });

  describe('edge cases', () => {
    it('should handle <edge case>', async () => {
      // Test edge case
    });
  });

  describe('error cases', () => {
    it('should throw error for <invalid input>', async () => {
      await expect(
        ctx.runQuery('apiName:queryName', { invalid: 'data' })
      ).rejects.toThrow('Expected error message');
    });
  });
});
```

### 3.2 Genkit Flow Test Template

```typescript
/**
 * <Flow> - Test Suite
 *
 * Tests for <AI workflow>
 *
 * Run with: npx vitest ai/flows/__tests__
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { z } from 'zod';
import { <flowName> } from '../<flowFile>';
import type { FlowContext } from '@genkit-ai/core';

describe('<Flow>', () => {
  let mockContext: FlowContext;

  beforeEach(() => {
    mockContext = {
      runQuery: vi.fn(),
      runMutation: vi.fn(),
      traceId: 'test-trace-123',
      userId: 'test-user-id',
    } as unknown as FlowContext;
  });

  describe('input validation', () => {
    it('should accept valid input', async () => {
      const input = { /* valid input */ };
      const result = await <flowName>(input, mockContext);
      expect(result).toBeDefined();
    });

    it('should reject invalid input', async () => {
      const input = { /* invalid input */ };
      await expect(<flowName>(input, mockContext)).rejects.toThrow();
    });
  });

  describe('AI response', () => {
    it('should return valid output schema', async () => {
      const input = { /* valid input */ };
      const result = await <flowName>(input, mockContext);
      // Validate with Zod schema
      expect(() => outputSchema.parse(result)).not.toThrow();
    });
  });

  describe('cost tracking', () => {
    it('should log AI workflow run', async () => {
      const input = { /* valid input */ };
      await <flowName>(input, mockContext);
      expect(mockContext.runMutation).toHaveBeenCalledWith(
        'ai_workflow_runs:create',
        expect.objectContaining({
          flowName: '<flowName>',
          status: 'success'
        })
      );
    });
  });
});
```

### 3.3 React Component Test Template

```typescript
/**
 * <Component> - Test Suite
 *
 * Tests for <component functionality>
 *
 * Run with: npx vitest apps/<app>/__tests__
 */

import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { <ComponentName> } from '../<ComponentName>';

describe('<ComponentName>', () => {
  const mockProps = {
    /* default props */
  };

  describe('rendering', () => {
    it('should render correctly', () => {
      render(<<ComponentName> {...mockProps} />);
      expect(screen.getByTestId('<component-id>')).toBeTruthy();
    });

    it('should display <content>', () => {
      render(<<ComponentName> {...mockProps} />);
      expect(screen.getByText('Expected Text')).toBeTruthy();
    });
  });

  describe('user interactions', () => {
    it('should handle <action>', () => {
      render(<<ComponentName> {...mockProps} />);
      const button = screen.getByTestId('button-id');
      fireEvent.press(button);
      // Assert expected behavior
    });
  });

  describe('edge cases', () => {
    it('should handle empty state', () => {
      render(<<ComponentName> {...mockProps} empty={true} />);
      expect(screen.getByText('No data')).toBeTruthy();
    });
  });
});
```

### 3.4 Custom Hook Test Template

```typescript
/**
 * <Hook> - Test Suite
 *
 * Tests for <hook functionality>
 *
 * Run with: npx vitest apps/<app>/__tests__
 */

import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { <HookName> } from '../<hookFile>';

describe('<HookName>', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('initial state', () => {
    it('should return default state', () => {
      const { result } = renderHook(() => <HookName>());
      expect(result.current.<state>).toEqual(<expected>);
    });
  });

  describe('data fetching', () => {
    it('should fetch data successfully', async () => {
      const { result } = renderHook(() => <HookName>());
      await waitFor(() => {
        expect(result.current.data).toBeDefined();
      });
    });
  });

  describe('error handling', () => {
    it('should handle errors gracefully', async () => {
      // Mock error scenario
      const { result } = renderHook(() => <HookName>());
      await waitFor(() => {
        expect(result.current.error).toBeDefined();
      });
    });
  });
});
```

---

## 4. Mocking Strategy

### 4.1 External Services

#### Clerk Authentication
```typescript
vi.mock('@clerk/clerk-expo', () => ({
  useAuth: () => ({
    getToken: vi.fn().mockResolvedValue('mock-jwt-token'),
    userId: 'test-user-id',
  }),
}));
```

#### OpenRouteService (Maps API)
```typescript
vi.mock('../services/mapService', () => ({
  calculateRoute: vi.fn().mockResolvedValue({
    distance: 10000,
    duration: 1200,
    geometry: 'encoded_polyline',
  }),
}));
```

#### Gemini AI
```typescript
vi.mock('@genkit-ai/googleai', () => ({
  gemini15Flash: vi.fn().mockResolvedValue({
    text: 'mocked AI response',
    usage: { inputTokens: 100, outputTokens: 50 },
  }),
}));
```

### 4.2 Convex Context

```typescript
const mockCtx = {
  runQuery: vi.fn(),
  runMutation: vi.fn(),
  auth: {
    getUserIdentity: vi.fn().mockResolvedValue({
      subject: 'test-user-id',
      tokenIdentifier: 'test@example.com',
    }),
  },
};
```

### 4.3 Genkit Flow Context

```typescript
const mockFlowContext = {
  runQuery: vi.fn().mockResolvedValue({ /* mock data */ }),
  runMutation: vi.fn().mockResolvedValue({ /* mock id */ }),
  traceId: 'test-trace-123',
  userId: 'test-user-id',
};
```

---

## 5. Coverage Targets

| Domain | Target | Rationale |
|--------|--------|-----------|
| **Authentication** | 95% | Security-critical, RBAC enforcement |
| **AI Flows** | 90% | Business-critical, cost-sensitive |
| **GPS/Fraud** | 90% | Security-critical, revenue protection |
| **Shipments** | 85% | Business-critical, core operations |
| **Cost Tracking** | 85% | Financial-critical, budget enforcement |
| **Utilities** | 80% | Standard target |
| **Components** | 75% | UI-heavy, visual testing preferred |

---

## 6. Test Data Management

### 6.1 Fixtures

```typescript
// convex/__tests__/fixtures/index.ts
export const mockCompany = {
  _id: 'comp_test123',
  name: 'Test Fleet Corp',
  tier: 'pro' as const,
  monthlyBudget: 100,
  bringOwnKey: false,
  preferredModel: 'gemini-2.0-flash',
  createdAt: Date.now(),
};

export const mockDriver = {
  _id: 'driver_test123',
  companyId: 'comp_test123',
  userId: 'user_test123',
  name: 'Test Driver',
  status: 'active' as const,
  phone: '+639123456789',
  vehicleId: 'vehicle_test123',
  completionRate: 0.95,
  avgDeliveryTime: 30,
  fraudIncidents: 0,
};

export const mockShipment = {
  _id: 'ship_test123',
  companyId: 'comp_test123',
  status: 'pending' as const,
  pickupLocation: {
    lat: 14.5995,
    lng: 120.9842,
    address: '123 Manila St',
  },
  deliveryLocation: {
    lat: 14.6045,
    lng: 120.9892,
    address: '456 Makati Ave',
  },
  packageDetails: {
    weight: 5,
    volume: 0.1,
    parcelCount: 1,
    description: 'Test package',
  },
  timeWindow: {
    start: Date.now(),
    end: Date.now() + 2 * 60 * 60 * 1000, // 2 hours
  },
  priority: 'normal' as const,
};
```

### 6.2 Factories

```typescript
// convex/__tests__/factories/index.ts
export const createGPSLog = (overrides = {}) => ({
  _id: 'gps_test_' + Math.random().toString(36).substr(2, 9),
  driverId: 'driver_test123',
  timestamp: Date.now(),
  location: {
    lat: 14.5995,
    lng: 120.9842,
  },
  accuracy: 10,
  speed: 30,
  heading: 90,
  battery: 85,
  isMockLocation: false,
  isVPNDetected: false,
  ...overrides,
});

export const createException = (overrides = {}) => ({
  _id: 'exc_test_' + Math.random().toString(36).substr(2, 9),
  companyId: 'comp_test123',
  driverId: 'driver_test123',
  type: 'teleportation',
  severity: 'high' as const,
  confidence: 0.95,
  evidence: 'Speed exceeded 200 km/h',
  status: 'open' as const,
  timestamp: Date.now(),
  ...overrides,
});
```

---

## 7. Critical Path Testing

### 7.1 Authentication & Authorization

**Functions**: `requireRole`, `getCompanyForUser`, `canAccessDriverData`

**Test Scenarios**:
1. Valid manager accessing company data
2. Driver accessing own data only
3. Unauthorized access attempts
4. Multi-tenancy data isolation
5. JWT token validation
6. Role-based permission checks

**Example**:
```typescript
describe('requireRole', () => {
  it('should allow access for authorized role', async () => {
    const ctx = await convexTest();
    await ctx.runMutation('users:create', {
      userId: 'test-user',
      role: 'manager',
      companyId: 'comp_test',
    });

    const result = await ctx.runAction('lib:requireRole', {
      allowedRoles: ['manager', 'admin'],
    });

    expect(result.role).toBe('manager');
  });

  it('should deny access for unauthorized role', async () => {
    const ctx = await convexTest();
    await ctx.runMutation('users:create', {
      userId: 'test-user',
      role: 'driver',
      companyId: 'comp_test',
    });

    await expect(
      ctx.runAction('lib:requireRole', {
        allowedRoles: ['manager', 'admin'],
      })
    ).rejects.toThrow('Forbidden');
  });
});
```

### 7.2 AI Workflows

**Flows**: `autoDispatchFlow`, `fraudDetectionFlow`, `managerAssistantFlow`

**Test Scenarios**:
1. Valid input processing
2. Output schema validation
3. Cost calculation accuracy
4. Token counting
5. Error handling (API failures)
6. Rate limiting enforcement

**Example**:
```typescript
describe('autoDispatchFlow', () => {
  it('should recommend drivers for pending shipments', async () => {
    const mockContext = {
      runQuery: vi.fn()
        .mockResolvedValueOnce([mockShipment])
        .mockResolvedValueOnce([mockDriver]),
      runMutation: vi.fn(),
      traceId: 'test-trace',
      userId: 'test-user',
    };

    const result = await autoDispatchFlow(
      { companyId: 'comp_test', timeWindow: '2 hours' },
      mockContext
    );

    expect(result.recommendations).toBeDefined();
    expect(result.recommendations[0].confidence).toBeGreaterThan(0.7);
    expect(mockContext.runMutation).toHaveBeenCalledWith(
      'ai_workflow_runs:create',
      expect.objectContaining({
        flowName: 'autoDispatchFlow',
        tokensUsed: expect.any(Object),
      })
    );
  });
});
```

### 7.3 GPS & Fraud Detection

**Functions**: `logGPSPoint`, `markMockLocation`, `markVPNDetected`

**Test Scenarios**:
1. Valid GPS point logging
2. Teleportation detection (already tested)
3. Mock location flagging
4. VPN detection
5. Geofence violation detection

---

## 8. CI/CD Integration

### 8.1 Pre-commit Hooks

```json
// .husky/pre-commit
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

# Run tests for changed files only
npx vitest related --run

# Run type check
npx tsc --noEmit

# Lint changed files
npx eslint --cache
```

### 8.2 Pre-push Hooks

```json
// .husky/pre-push
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

# Run full test suite with coverage
npx vitest --coverage --reporter=verbose

# Fail if coverage < 80%
npx vitest --coverage --reporter=json | \
  node -e "const data=require('/dev/stdin'); \
    const total=data.total.lines.pct; \
    if(total<80)process.exit(1);"
```

### 8.3 CI Pipeline

```yaml
# .github/workflows/test.yml
name: Test Suite

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'

      - name: Install dependencies
        run: npm ci

      - name: Run unit tests
        run: npm run test:unit

      - name: Run integration tests
        run: npm run test:integration

      - name: Check coverage
        run: npm run test:coverage-check

      - name: Upload coverage
        uses: codecov/codecov-action@v3
```

---

## 9. Success Metrics

### 9.1 Coverage Metrics
- [ ] Overall statements: ≥80%
- [ ] Overall branches: ≥75%
- [ ] Overall functions: ≥80%
- [ ] Overall lines: ≥80%

### 9.2 Quality Metrics
- [ ] All critical paths covered
- [ ] All AI flows tested
- [ ] Zero flaky tests
- [ ] Test suite runs in <5 minutes
- [ ] No skipped tests in critical paths

### 9.3 Maintenance Metrics
- [ ] Test code is well-documented
- [ ] Fixtures are reusable
- [ ] Mocks are centralized
- [ ] Test data is realistic

---

## 10. Best Practices

### 10.1 Test Organization
- Group related tests with `describe`
- Use descriptive test names (`should <do something> when <condition>`)
- Follow AAA pattern (Arrange, Act, Assert)
- One assertion per test when possible

### 10.2 Test Data
- Use factories for dynamic test data
- Use fixtures for static test data
- Keep test data realistic but minimal
- Avoid hardcoded timestamps

### 10.3 Mocking
- Mock only external dependencies
- Test real implementations when possible
- Keep mocks close to real behavior
- Reset mocks between tests

### 10.4 Performance
- Run tests in parallel (Vitest default)
- Use `test.concurrent` for independent tests
- Avoid unnecessary beforeEach/afterEach
- Mock slow operations (API calls, DB)

---

## Appendix A: Running Tests

```bash
# Run all tests
npx vitest

# Run tests in watch mode
npx vitest --watch

# Run tests for specific directory
npx vitest convex/__tests__

# Run tests with coverage
npx vitest --coverage

# Run specific test file
npx vitest convex/lib/__tests__/auth.test.ts

# Run tests matching pattern
npx vitest --testNamePattern="authentication"
```

---

## Appendix B: Debugging Tests

```bash
# Run tests with UI
npx vitest --ui

# Run tests in debug mode
node --inspect-brk node_modules/.bin/vitest

# Run tests with verbose output
npx vitest --reporter=verbose
```

---

**Document Owner**: Master Orchestrator
**Last Updated**: 2025-01-17
**Status**: Ready for Implementation
