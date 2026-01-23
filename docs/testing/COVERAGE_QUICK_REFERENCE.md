# Coverage Testing - Quick Reference Guide

## Quick Start

### Generate Coverage Reports

```bash
# Windows
powershell -ExecutionPolicy Bypass -File scripts/generate-coverage.ps1

# Linux/macOS
bash scripts/generate-coverage.sh

# Manual (per app)
cd apps/manager && npm run test:coverage
cd apps/driver && npm run test:coverage
```

### View Coverage Reports

1. Open in browser:
   - Manager: `apps/manager/coverage/index.html`
   - Driver: `apps/driver/coverage/index.html`

2. Or use CLI summary:
   ```bash
   npm run coverage:check
   ```

## Coverage Targets

| Component Type | Target |
|----------------|--------|
| Navigation Components | 85%+ |
| Screen Components | 80%+ |
| Navigation Hooks | 90%+ |
| Services/Utils | 85%+ |
| Offline/Sync Logic | 85%+ |

## Available Scripts

```bash
# Run tests with coverage
npm run test:coverage

# Watch mode with coverage
npm run test:coverage:watch

# Check coverage (fails if below threshold)
npm run coverage:check

# Generate HTML coverage report
npm run coverage:html

# Generate reports for both apps
powershell -ExecutionPolicy Bypass -File scripts/generate-coverage.ps1
```

## Test Structure

```
apps/
├── manager/src/__tests__/
│   ├── edge-cases/
│   │   ├── NavigationEdgeCases.test.tsx    # Navigation edge cases
│   │   └── ComponentEdgeCases.test.tsx     # Component edge cases
│   └── setup.ts                            # Test configuration
│
└── driver/src/__tests__/
    ├── edge-cases/
    │   ├── OfflineEdgeCases.test.tsx       # Offline/sync edge cases
    │   └── GPSEdgeCases.test.tsx           # GPS/location edge cases
    └── setup.ts                            # Test configuration
```

## Common Test Patterns

### Test Component with Empty State

```typescript
it('should handle empty state', () => {
  mockUseQuery.mockReturnValue([]);

  const Component = () => {
    const data: any[] = mockUseQuery();
    return data.length === 0 ? <EmptyState /> : <DataList data={data} />;
  };

  const { getByTestId } = render(<Component />);
  expect(getByTestId('empty-state')).toBeTruthy();
});
```

### Test Component with Loading State

```typescript
it('should handle loading state', async () => {
  mockUseQuery.mockReturnValue(undefined);

  const Component = () => {
    const data: any = mockUseQuery();
    return data === undefined ? <Loading /> : <Data data={data} />;
  };

  const { getByTestId } = render(<Component />);
  expect(getByTestId('loading')).toBeTruthy();
});
```

### Test Component with Error State

```typescript
it('should handle error state', () => {
  mockUseQuery.mockImplementation(() => {
    throw new Error('Network error');
  });

  const Component = () => {
    try {
      const data: any = mockUseQuery();
      return <Data data={data} />;
    } catch (err) {
      return <Error error={err.message} />;
    }
  };

  const { getByTestId } = render(<Component />);
  expect(getByTestId('error')).toBeTruthy();
});
```

### Test Memory Leak Cleanup

```typescript
it('should cleanup on unmount', () => {
  const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout');

  const Component = () => {
    React.useEffect(() => {
      const timer = setTimeout(() => {}, 1000);
      return () => clearTimeout(timer);
    }, []);

    return null;
  };

  const { unmount } = render(<Component />);
  unmount();

  expect(clearTimeoutSpy).toHaveBeenCalled();
});
```

## Edge Case Categories

### 1. Navigation Edge Cases
- Missing required params
- Undefined routes
- Rapid navigation
- Memory leaks
- State corruption

### 2. Component Edge Cases
- Empty states
- Loading states
- Error states
- Array boundaries
- Race conditions
- Network failures

### 3. GPS Edge Cases
- Permission denial
- GPS timeout
- Signal loss
- Mock location detection
- Teleportation detection

### 4. Offline Edge Cases
- Mode transitions
- Queue handling
- Sync failures
- Storage limits
- Duplicate prevention

## Troubleshooting

### Coverage Not Generated

**Problem**: No coverage folder created

**Solutions**:
1. Install coverage provider: `npm install -D @vitest/coverage-v8`
2. Check `vitest.config.ts` has coverage enabled
3. Run with explicit flag: `npm run test:coverage -- --coverage`

### Threshold Failures

**Problem**: Tests fail due to low coverage

**Solutions**:
1. Check `docs/COVERAGE_GAPS.md` for missing scenarios
2. Add tests for uncovered lines/branches
3. Temporarily adjust: `--coverage.thresholds.lines=70`
4. Update thresholds in `vitest.config.ts`

### Mock Issues

**Problem**: Mocks not working correctly

**Solutions**:
1. Clear mocks in `beforeEach()`: `vi.clearAllMocks()`
2. Ensure mocks defined before component imports
3. Check `setup.ts` for proper mock configuration
4. Use `vi.fn()` for function mocks

### Memory Leaks in Tests

**Problem**: Tests cause memory issues

**Solutions**:
1. Always cleanup in `useEffect` return
2. Use `cleanup()` from `@testing-library/react-native`
3. Clear intervals/timeouts in afterEach
4. Unsubscribe from event listeners

## Best Practices

### 1. Test Naming

```typescript
// Good
it('should handle empty state when query returns empty array', () => {});

// Avoid
it('test1', () => {});
```

### 2. Test Organization

```typescript
describe('Component', () => {
  describe('Edge Cases', () => {
    it('should handle empty state', () => {});
    it('should handle null data', () => {});
  });

  describe('User Interactions', () => {
    it('should call onPress handler', () => {});
  });
});
```

### 3. Mock Setup

```typescript
beforeEach(() => {
  vi.clearAllMocks();
  mockUseQuery.mockReturnValue([]);
});

afterEach(() => {
  cleanup();
});
```

### 4. Async Testing

```typescript
// Good
await waitFor(() => {
  expect(getByTestId('loaded')).toBeTruthy();
});

// Avoid
expect(getByTestId('loaded')).toBeTruthy(); // May fail
```

### 5. Coverage Verification

```bash
# Check specific file coverage
npm run test:coverage -- src/components/MyComponent.tsx

# Check coverage for pattern
npm run test:coverage -- src/**/*.test.tsx
```

## CI/CD Integration

### Pre-commit Hook (Optional)

```json
{
  "husky": {
    "hooks": {
      "pre-commit": "npm run test:coverage -- --reporter=text"
    }
  }
}
```

### GitHub Actions

```yaml
- name: Run tests with coverage
  run: npm run test:coverage

- name: Upload coverage reports
  uses: codecov/codecov-action@v3
  with:
    files: ./apps/manager/coverage/lcov.info,./apps/driver/coverage/lcov.info
```

## Coverage Reports

### HTML Report

1. Run: `npm run test:coverage`
2. Open: `apps/manager/coverage/index.html`
3. Navigate through files to see uncovered lines

### JSON Report

```bash
# Generate JSON
npm run test:coverage -- --reporter=json

# Parse with script
node scripts/check-coverage.js
```

### LCOV Report

```bash
# Generate LCOV
npm run test:coverage -- --reporter=lcov

# Upload to Codecov
codecov -f apps/manager/coverage/lcov.info
```

## Resources

- **Vitest Coverage Docs**: https://vitest.dev/guide/coverage.html
- **React Native Testing**: https://callstack.github.io/react-native-testing-library/
- **Coverage Gaps**: `docs/COVERAGE_GAPS.md`
- **Implementation Summary**: `docs/COVERAGE_IMPLEMENTATION_SUMMARY.md`

## Quick Checklist

Before committing:

- [ ] Run `npm run test:coverage`
- [ ] Check coverage meets targets (80%+ overall)
- [ ] Review uncovered lines in HTML report
- [ ] Add tests for new edge cases
- [ ] Ensure no console errors in tests
- [ ] Clean up mocks in `beforeEach`
- [ ] Use `cleanup()` in `afterEach`

---

**Last Updated**: 2025-01-17
**Version**: 1.0.0
