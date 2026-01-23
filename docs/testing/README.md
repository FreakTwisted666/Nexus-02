# Testing Documentation

Comprehensive testing guides for the NEXUS Fleet Management Platform.

## Quick Start

- [Quick Start](quick-start.md) - Get started with testing
- [Requirements](requirements.md) - Testing requirements and standards
- [Strategy](strategy.md) - Overall testing strategy

## Coverage

- [Coverage Report](coverage-report.md) - Current coverage metrics
- [Coverage Gaps](coverage-gaps.md) - Areas needing coverage
- [Coverage Implementation](coverage-implementation.md) - Implementation notes
- [Coverage Quick Reference](coverage-quick-ref.md) - Quick coverage guide

## Testing Types

- [E2E Testing Guide](e2e-guide.md) - End-to-end testing with Playwright
- [Best Practices](best-practices.md) - Testing best practices
- [Infrastructure](infrastructure.md) - Test infrastructure setup
- [Navigation Strategy](navigation-strategy.md) - Navigation testing approach

## Optimization

- [Optimization](optimization.md) - Test optimization techniques
- [Optimization Summary](optimization-summary.md) - Optimization results
- [Implementation Roadmap](implementation-roadmap.md) - Implementation plan

## Minimum Coverage Target

**80%** - All core logistics logic must have 80%+ test coverage.

## Running Tests

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test file
npm test -- path/to/test.test.ts
```

## See Also

- [System Specification](../SPEC.md) - Complete architecture
- [Deployment Guide](../deployment/guide.md) - CI/CD testing integration
