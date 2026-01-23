# CI/CD Setup Guide

This guide will help you set up the CI/CD pipeline for the NEXUS project.

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

This will install:
- `husky` - Git hooks
- `lint-staged` - File-based linting
- `detox` - E2E testing
- All other dev dependencies

### 2. Initialize Git Hooks

```bash
npm run prepare
```

This sets up the Husky git hooks in `.husky/`.

### 3. Configure Codecov (Optional but Recommended)

1. Go to [codecov.io](https://codecov.io) and sign up
2. Add your repository
3. Get your token
4. Add to GitHub Secrets:
   - Go to: Repository → Settings → Secrets and variables → Actions
   - Name: `CODECOV_TOKEN`
   - Value: Your token from codecov.io

### 4. Initialize Git Repository (if not already done)

```bash
git init
git add .
git commit -m "Initial commit with CI/CD setup"
```

## What's Included

### GitHub Actions Workflows

Two workflows are automatically run on push and pull requests:

1. **Test Suite** (`.github/workflows/test.yml`)
   - Unit tests with coverage
   - Integration tests
   - E2E tests (iOS & Android)
   - Coverage threshold checks

2. **CI/CD Pipeline** (`.github/workflows/ci.yml`)
   - Linting (ESLint)
   - Type checking (TypeScript)
   - Security audit (npm audit)
   - Build verification

### Git Hooks

**Pre-Commit:**
- Runs tests on changed test files
- Auto-fixes linting issues
- Formats code with Prettier

**Pre-Push:**
- Runs full test suite
- Validates coverage thresholds
- Blocks push if tests fail

## Usage

### Daily Development

```bash
# Make changes
git add .
git commit -m "feat: add new feature"

# Pre-commit hooks automatically:
# 1. Run tests on changed files
# 2. Fix linting issues
# 3. Format code
# 4. Block commit if tests fail

# When ready to push
git push

# Pre-push hooks automatically:
# 1. Run full test suite
# 2. Check coverage thresholds
# 3. Block push if any test fails
```

### Running Tests Locally

```bash
# Run all tests with coverage
npm run test:coverage

# Run tests for changed files only
npm run test:changed

# Run CI test suite
npm run test:ci

# Check coverage thresholds
npm run coverage:check
```

### App-Specific Testing

```bash
# Manager app
cd apps/manager
npm test                    # Watch mode
npm run test:coverage      # With coverage
npm run test:integration   # Integration tests only

# Driver app
cd apps/driver
npm test                    # Watch mode
npm run test:coverage      # With coverage
npm run test:integration   # Integration tests only
```

## Coverage Thresholds

The CI pipeline enforces these coverage thresholds:

- **Statements**: 80%
- **Branches**: 75%
- **Functions**: 80%
- **Lines**: 80%

## Troubleshooting

### Git hooks not running

```bash
# Reinitialize Husky
npm run prepare

# Or manually check hooks are executable
ls -la .husky/
```

### Tests failing in CI but passing locally

1. Check Node version (CI uses Node 20)
2. Clear cache: `npm run clean && npm install`
3. Check for environment-specific code

### Coverage not uploading

1. Verify `CODECOV_TOKEN` is set in GitHub Secrets
2. Check coverage files are being generated: `apps/*/coverage/`
3. Look for Codecov errors in GitHub Actions logs

### Pre-commit hook blocking valid commit

```bash
# Skip the hook (not recommended)
git commit --no-verify -m "message"

# Or fix the issues:
# 1. Run tests: npm run test:changed
# 2. Fix linting: npm run lint -- --fix
# 3. Try committing again
```

### E2E tests timing out in CI

E2E tests have `continue-on-error: true` to prevent blocking the pipeline. Check the logs for specific failures.

## CI/CD Status Badges

Add these to your README.md:

```markdown
![Test Suite](https://github.com/your-username/nexus-02/workflows/Test%20Suite/badge.svg)
![CI/CD Pipeline](https://github.com/your-username/nexus-02/workflows/CI%2FCD%20Pipeline/badge.svg)
![Coverage](https://codecov.io/gh/your-username/nexus-02/branch/main/graph/badge.svg)
```

Replace `your-username` with your GitHub username.

## Next Steps

1. ✅ Install dependencies: `npm install`
2. ✅ Initialize git hooks: `npm run prepare`
3. ✅ Configure Codecov (optional)
4. ✅ Make your first commit to test the hooks
5. ✅ Push to GitHub to trigger CI workflows

For more details, see:
- [`.github/workflows/README.md`](.github/workflows/README.md) - Complete CI/CD documentation
- [`CLAUDE.md`](CLAUDE.md) - Project overview and standards
- [`apps/manager/SPEC.md`](apps/manager/SPEC.md) - Manager app specs
- [`apps/driver/SPEC.md`](apps/driver/SPEC.md) - Driver app specs

## Best Practices

1. **Run tests locally** before pushing
2. **Check coverage** after adding features
3. **Fix linting issues** before committing (hooks will auto-fix)
4. **Review PR comments** for coverage reports
5. **Keep E2E tests** focused and stable

Happy testing! 🚀
