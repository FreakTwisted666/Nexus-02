# TDD Wave 1 - Quick Fix Guide

## Status: 110 Tests Failing Due to Import Bug

All failures share the same error: `TypeError: default is not a function`

## Fix Pattern

Replace default imports with named imports in test files:

```typescript
// WRONG:
import listByCompany from '../queries';
import createShipment from './mutations';
import getByDriver from '../queries';

// CORRECT:
import { listByCompany } from '../queries';
import { createShipment } from './mutations';
import { getByDriver } from '../queries';
```

## Files to Fix (10 files)

### 1. convex/shipments/__tests__/queries.test.ts
```typescript
// Line ~ imports section
// Change to named imports:
import { listByCompany, getByDriver, listByStatus } from '../queries';
```

### 2. convex/shipments/__tests__/crud.test.ts
```typescript
// Change to named imports:
import { create, update, remove } from './mutations';
```

### 3. convex/shipments/__tests__/assignment.test.ts
```typescript
// Change to named imports:
import { assignDriver, unassignDriver } from './mutations';
```

### 4. convex/shipments/__tests__/workflow.test.ts
```typescript
// Change to named imports:
import { updateStatus } from './mutations/updateStatus';
```

### 5-8. convex/gps_logs/__tests__/*.test.ts
```typescript
// Change to named imports for all GPS functions
```

### 9-10. convex/tracking_tokens/__tests__/*.test.ts
```typescript
// Change to named imports for all tracking token functions
```

## Verification

After fixing imports, run:

```bash
cd convex
npx vitest run --reporter=verbose

# Expected: 374 tests passed (0 failed)
```

## Expected Outcome

- **Before**: 264/374 tests passing (70.6%)
- **After**: 374/374 tests passing (100%)

## Notes

- This is a **search-and-replace** fix, not a logic fix
- All test logic is correct, only imports are wrong
- Fix should take ~10 minutes with find/replace
