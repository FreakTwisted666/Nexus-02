# E2E Test Quick Start Guide

## Status: CONFIGURED - Ready to Install

Playwright E2E tests have been configured for NEXUS. Follow these steps to install and run tests.

---

## Step 1: Install Dependencies

```bash
npm install
```

This will install:
- `@playwright/test` - Test runner
- `playwright` - Browser automation

---

## Step 2: Install Playwright Browsers

```bash
npm run test:e2e:install
```

This downloads Chromium, Firefox, and WebKit browsers.

---

## Step 3: Start Expo Web Server

Open a new terminal and run:

```bash
npm run start:web
```

Or start manually:

```bash
cd apps/nexus
npm run web
```

The app will be available at http://localhost:8081

---

## Step 4: Run E2E Tests

In another terminal, run:

```bash
# Run all tests
npm run test:e2e

# Run with UI (interactive mode)
npm run test:e2e:ui

# Run and see browser (headed mode)
npm run test:e2e:headed
```

---

## Test Commands Reference

| Command | Purpose |
|---------|---------|
| `npm run test:e2e` | Run all E2E tests |
| `npm run test:e2e:ui` | Run tests with UI mode |
| `npm run test:e2e:headed` | Run tests with visible browser |
| `npm run test:e2e:debug` | Debug tests with inspector |
| `npm run test:e2e:chromium` | Run only Chromium tests |
| `npm run test:e2e:firefox` | Run only Firefox tests |
| `npm run test:e2e:webkit` | Run only WebKit tests |
| `npm run test:e2e:mobile` | Run mobile emulation tests |
| `npm run test:e2e:report` | Open HTML report |
| `npm run test:e2e:install` | Install Playwright browsers |

---

## Test Files

| File | Tests | Description |
|------|-------|-------------|
| `tests/e2e/smoke.spec.ts` | 12 | Critical smoke tests |
| `tests/e2e/auth-flow.spec.ts` | 10 | Authentication flows |
| `tests/e2e/navigation.spec.ts` | 12 | Role-based navigation |

**Total: 34 tests**

---

## Expected Results

Once running, tests should verify:

- App loads at http://localhost:8081
- NEXUS branding is visible
- Sign-in screen is displayed
- No console errors
- Responsive on mobile/desktop
- Navigation works for all roles

---

## Viewing Results

### HTML Report

```bash
npm run test:e2e:report
```

Opens `playwright-report/index.html` in browser.

### Test Artifacts

- Screenshots: `test-results/`
- Videos: `test-results/`
- Traces: `test-results/`
- JSON: `playwright-results.json`
- JUnit: `playwright-results.xml`

---

## Troubleshooting

### "Cannot find module '@playwright/test'"

Run: `npm install`

### "Executables don't exist"

Run: `npm run test:e2e:install`

### "Connection refused" / "ECONNREFUSED"

Start the web server: `npm run start:web`

### Tests timeout

- Check web server is running
- Verify port 8081 is available
- Check browser console for errors

---

## Next Steps

After initial test run:

1. Review test results in HTML report
2. Fix any failing tests
3. Add more test cases for critical flows
4. Set up CI/CD integration
5. Add visual regression tests

---

## Configuration File

`playwright.config.ts` contains all test settings:
- Base URL: http://localhost:8081
- Timeout: 60s per test
- Retry: 2 (in CI)
- Projects: 5 (Chromium, Firefox, WebKit, Mobile Chrome, Mobile Safari)

---

**See also:** `tests/e2e/README.md` for detailed documentation.
