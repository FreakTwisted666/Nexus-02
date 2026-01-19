# NEXUS Quality Tools - Quick Reference Guide

## Overview
This guide provides quick reference for all quality tools configured in PHASE 6.

## ESLint

### Run ESLint
```bash
# Check all files
npx eslint .

# Fix auto-fixable issues
npx eslint . --fix

# Check specific file
npx eslint apps/manager/src/components/DriverPin.tsx
```

### ESLint Rules
- **No `any` types**: Error level
- **No unused variables**: Error level
- **Max line length**: 100 characters
- **Max complexity**: 10
- **Import ordering**: Enforced alphabetically

### Configuration
File: `.eslintrc.js`

## Prettier

### Run Prettier
```bash
# Check formatting
npx prettier --check .

# Format all files
npx prettier --write .

# Format specific file
npx prettier --write apps/manager/src/components/DriverPin.tsx
```

### Prettier Rules
- **Semicolons**: Required
- **Quotes**: Single quotes
- **Trailing commas**: ES5
- **Line width**: 100 characters
- **Indentation**: 2 spaces

### Configuration
File: `.prettierrc`

## TypeScript

### Type Checking
```bash
# Strict mode check
npx tsc --noEmit --strict

# Check specific file
npx tsc --noEmit apps/manager/src/components/DriverPin.tsx
```

### Type Safety Standards
- **No `any` types** in production code
- **Explicit return types** on exported functions
- **Zod schemas** for validation
- **Proper interface definitions**

## Testing

### Run Tests
```bash
# Run all tests
npm run test:coverage

# Run specific workspace
npx vitest run convex
npx vitest run ai

# Watch mode (development)
npx vitest
```

### Coverage Thresholds
- **Lines**: 80%
- **Functions**: 80%
- **Branches**: 75%
- **Statements**: 80%

### View Coverage Report
```bash
# Generate HTML report
npm run test:coverage

# Open report
open test-results/index.html  # macOS
start test-results/index.html # Windows
xdg-open test-results/index.html # Linux
```

## Quality Gates

### Run All Validation
```bash
# Unix/macOS/Linux
./scripts/validate-quality-gates.sh

# Windows
scripts\validate-quality-gates.bat
```

### Pre-Commit Hooks
Husky automatically runs:
```bash
eslint --fix
prettier --write
```

## Performance Optimization

### React.memo Usage
Components using `React.memo`:
- `DriverPin` - Optimized for map updates
- `ChatMessage` - Optimized for streaming
- `ToolCallIndicator` - Optimized for status changes

### useMemo Patterns
```typescript
// Compute expensive values
const statusColor = React.useMemo(() => getStatusColor(status), [status]);

// Conditional logic
const shouldPulse = React.useMemo(
  () => isActive && !isStale && pulseAnim !== undefined,
  [isActive, isStale, pulseAnim]
);
```

## Type Safety

### Generic Types
```typescript
// Workflow types
export type WorkflowArgs = Record<string, unknown>;
export type WorkflowResult = Record<string, unknown> | null;

// Hook generics
interface UseAIWorkflowOptions<TResult = WorkflowResult> {
  onSuccess?: (result: TResult) => void;
}
```

### Convex Context Types
```typescript
// Properly typed Convex context
ctx: {
  runQuery: (query: string, args: Record<string, unknown>) => Promise<unknown>;
  auth: { getUserIdentity: () => Promise<UserIdentity | null> };
}
```

## Documentation

### JSDoc Standards
All exported functions must have:
- Description
- @param tags with types
- @returns tag
- @example tag (for complex functions)
- @throws tag (if applicable)

### Example JSDoc
```typescript
/**
 * Get company by user ID
 *
 * Finds the company associated with a given user ID.
 *
 * @param userId - Clerk user ID
 * @returns Company object or null
 *
 * @example
 * ```typescript
 * const company = await ctx.runQuery("companies:getByUserId", {
 *   userId: "user_abc123",
 * });
 * ```
 */
export const getByUserId = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    // ...
  },
});
```

## CI/CD Integration

### GitHub Actions
Quality gates run automatically on:
- Pull requests
- Push to main branch
- Release tags

### Coverage Reports
- Uploaded to Codecov
- Commented on PRs
- Tracked over time

## Troubleshooting

### ESLint Issues
```bash
# View specific errors
npx eslint . --format=verbose

# Auto-fix what's possible
npx eslint . --fix
```

### Type Errors
```bash
# Get detailed error information
npx tsc --noEmit --pretty

# Check specific file
npx tsc --noEmit path/to/file.ts
```

### Test Failures
```bash
# Run tests in verbose mode
npx vitest run --reporter=verbose

# Run specific test file
npx vitest run path/to/test.test.ts
```

## Best Practices

### Before Committing
1. Run `npx eslint . --fix`
2. Run `npx prettier --write .`
3. Run `npx tsc --noEmit`
4. Run tests: `npm run test:coverage`

### Before Creating PR
1. Run full quality gates: `./scripts/validate-quality-gates.sh`
2. Review coverage report
3. Check for TODO comments
4. Ensure all exports have JSDoc

### Code Review Checklist
- [ ] No `any` types
- [ ] All functions documented
- [ ] Tests added for new code
- [ ] Coverage above 80%
- [ ] ESLint passes
- [ ] Prettier formatted
- [ ] TypeScript strict mode passes

## Additional Resources

- [ESLint Documentation](https://eslint.org/docs/latest/)
- [Prettier Documentation](https://prettier.io/docs/en/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [Vitest Documentation](https://vitest.dev/)
- [React Performance Optimization](https://react.dev/reference/react/memo)

---

**Last Updated:** January 18, 2026
**Phase:** PHASE 6 - Quality & Polish
**Status:** ✅ Complete
