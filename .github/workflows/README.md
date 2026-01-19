# CI/CD Pipeline Documentation

This document explains the CI/CD setup for the NEXUS project.

## Overview

The CI/CD pipeline consists of:

1. **GitHub Actions Workflows** - Automated testing on push/PR
2. **Husky Git Hooks** - Pre-commit and pre-push validation
3. **Codecov Integration** - Coverage tracking and reporting
4. **Lint-staged** - Fast file-based linting

## GitHub Actions Workflows

### Test Suite Workflow (`.github/workflows/test.yml`)

Runs on every push and pull request to `main` or `develop` branches.

**Jobs:**

1. **unit-tests** - Runs unit tests with coverage for both apps
2. **integration-tests** - Runs integration tests
3. **e2e-ios** - Runs E2E tests on iOS simulator
4. **e2e-android** - Runs E2E tests on Android emulator
5. **coverage-check** - Validates coverage thresholds (80% target)

### CI/CD Pipeline Workflow (`.github/workflows/ci.yml`)

Additional quality checks:

1. **lint** - ESLint and TypeScript type checking
2. **security** - npm audit for vulnerabilities
3. **build** - Build verification

## Husky Git Hooks

### Pre-Commit Hook (`.husky/pre-commit`)

Runs tests on changed test files before allowing commits:

```bash
# Only tests files matching *.test.ts or *.test.tsx
# Runs tests for the specific app (manager/driver)
```

### Pre-Commit Lint-Staged Hook (`.husky/pre-commit-lint-staged`)

Runs ESLint and Prettier on staged files:

```bash
# Auto-fixes linting issues
# Formats code with Prettier
# Runs tests for changed test files
```

### Pre-Push Hook (`.husky/pre-push`)

Runs full test suite before pushing:

```bash
# All unit tests with coverage
# Validates coverage thresholds
# Blocks push if tests fail
```

## Codecov Configuration

### `codecov.yml`

- **Project coverage target**: 80%
- **Patch coverage target**: 75%
- **Ignores**: Test files, `__tests__`, `e2e`, `node_modules`
- **GitHub annotations**: Enabled for PR comments

### Setup

1. Go to [codecov.io](https://codecov.io)
2. Connect your GitHub repository
3. Add `CODECOV_TOKEN` to GitHub Secrets

## NPM Scripts

### Root Package Scripts

```bash
# Install Husky hooks
npm run prepare

# Run all tests (CI mode)
npm run test:ci

# Run tests for changed files
npm run test:changed

# Run all tests with coverage
npm run test:coverage

# Check coverage thresholds
npm run coverage:check
```

### App-Specific Scripts (Manager/Driver)

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run integration tests
npm run test:integration

# Run unit tests only
npm run test:unit

# Check coverage thresholds
npm run coverage:check

# Generate HTML coverage report
npm run coverage:html
```

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Initialize Husky

```bash
npm run prepare
```

### 3. Configure Codecov

Add `CODECOV_TOKEN` to GitHub repository secrets:
1. Go to repository Settings → Secrets and variables → Actions
2. Add new secret: `CODECOV_TOKEN`
3. Value: Get from [codecov.io](https://codecov.io)

### 4. Configure Detox (for E2E tests)

See `apps/manager/e2e/README.md` and `apps/driver/e2e/README.md` for Detox setup.

## Workflow Status

- ✅ Unit tests run on every commit
- ✅ Integration tests run on every commit
- ✅ E2E tests run on every commit (with `continue-on-error`)
- ✅ Coverage thresholds enforced
- ✅ Pre-commit hooks validate changes
- ✅ Pre-push hooks ensure quality

## Coverage Thresholds

Current thresholds (enforced in CI):

- **Statements**: 80%
- **Branches**: 75%
- **Functions**: 80%
- **Lines**: 80%

## Troubleshooting

### Husky hooks not running

```bash
# Reinstall Husky
npm run prepare
```

### Coverage upload failing

Ensure `CODECOV_TOKEN` is set in GitHub Secrets.

### E2E tests timing out

E2E tests have `continue-on-error: true` to prevent blocking CI. Check logs for details.

### Pre-commit hook blocking valid commits

```bash
# Skip pre-commit (not recommended)
git commit --no-verify -m "message"
```

## Best Practices

1. **Run tests locally** before pushing
2. **Check coverage** after adding new features
3. **Fix linting issues** before committing (use lint-staged)
4. **Review coverage reports** in PR comments
5. **Keep E2E tests** focused and stable

## CI/CD Badge

Add to README.md:

```markdown
![CI/CD](https://github.com/your-org/nexus-02/workflows/Test%20Suite/badge.svg)
![Coverage](https://codecov.io/gh/your-org/nexus-02/branch/main/graph/badge.svg)
```
