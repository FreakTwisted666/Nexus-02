# CI/CD Flow Diagram

## Developer Workflow

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         DEVELOPER WORKFLOW                             │
└─────────────────────────────────────────────────────────────────────────┘

1. Developer makes changes
   ↓
2. git add .
   ↓
3. git commit -m "message"
   ↓
   ┌─────────────────────────────────────┐
   │      PRE-COMMIT HOOKS               │
   │  ┌───────────────────────────────┐  │
   │  │ 1. Lint-staged                │  │
   │  │    • ESLint --fix             │  │
   │  │    • Prettier --write         │  │
   │  └───────────────────────────────┘  │
   │  ┌───────────────────────────────┐  │
   │  │ 2. Test Changed Files         │  │
   │  │    • Run *.test.ts/.tsx       │  │
   │  │    • Target app detection     │  │
   │  └───────────────────────────────┘  │
   │                                     │
   │  ✅ Pass → Commit allowed           │
   │  ❌ Fail → Commit blocked           │
   └─────────────────────────────────────┘
   ↓
4. git push
   ↓
   ┌─────────────────────────────────────┐
   │      PRE-PUSH HOOKS                 │
   │  ┌───────────────────────────────┐  │
   │  │ 1. Full Test Suite            │  │
   │  │    • Manager app tests        │  │
   │  │    • Driver app tests         │  │
   │  └───────────────────────────────┘  │
   │  ┌───────────────────────────────┐  │
   │  │ 2. Coverage Thresholds        │  │
   │  │    • Check 80% target         │  │
   │  │    • Validate statements      │  │
   │  │    • Validate branches        │  │
   │  └───────────────────────────────┘  │
   │                                     │
   │  ✅ Pass → Push allowed             │
   │  ❌ Fail → Push blocked             │
   └─────────────────────────────────────┘
   ↓
5. Push to GitHub
   ↓
   ┌───────────────────────────────────────────────────────────────────┐
   │                    GITHUB ACTIONS WORKFLOWS                        │
   └───────────────────────────────────────────────────────────────────┘

   ┌─────────────────────────────────────────────────────────────────┐
   │  WORKFLOW 1: Test Suite (.github/workflows/test.yml)            │
   │  ┌───────────────────────────────────────────────────────────┐  │
   │  │ Job 1: Unit Tests (ubuntu-latest)                        │  │
   │  │  • Install dependencies                                   │  │
   │  │  • Run Manager app tests                                  │  │
   │  │  • Run Driver app tests                                   │  │
   │  │  • Upload coverage to Codecov                             │  │
   │  └───────────────────────────────────────────────────────────┘  │
   │  ┌───────────────────────────────────────────────────────────┐  │
   │  │ Job 2: Integration Tests (ubuntu-latest)                  │  │
   │  │  • Install dependencies                                   │  │
   │  │  • Run Manager integration tests                          │  │
   │  │  • Run Driver integration tests                           │  │
   │  └───────────────────────────────────────────────────────────┘  │
   │  ┌───────────────────────────────────────────────────────────┐  │
   │  │ Job 3: E2E iOS (macos-latest)                             │  │
   │  │  • Setup iOS simulator                                    │  │
   │  │  • Build Manager E2E tests                                │  │
   │  │  • Run Manager E2E tests (non-blocking)                   │  │
   │  │  • Build Driver E2E tests                                 │  │
   │  │  • Run Driver E2E tests (non-blocking)                    │  │
   │  └───────────────────────────────────────────────────────────┘  │
   │  ┌───────────────────────────────────────────────────────────┐  │
   │  │ Job 4: E2E Android (ubuntu-latest)                        │  │
   │  │  • Setup Android emulator                                 │  │
   │  │  • Build Manager E2E tests                                │  │
   │  │  • Run Manager E2E tests (non-blocking)                   │  │
   │  │  • Build Driver E2E tests                                 │  │
   │  │  • Run Driver E2E tests (non-blocking)                    │  │
   │  └───────────────────────────────────────────────────────────┘  │
   │  ┌───────────────────────────────────────────────────────────┐  │
   │  │ Job 5: Coverage Check (ubuntu-latest)                     │  │
   │  │  • Check Manager coverage thresholds                      │  │
   │  │  • Check Driver coverage thresholds                       │  │
   │  │  • Generate HTML reports                                  │  │
   │  │  • Upload coverage artifacts                              │  │
   │  └───────────────────────────────────────────────────────────┘  │
   └─────────────────────────────────────────────────────────────────┘

   ┌─────────────────────────────────────────────────────────────────┐
   │  WORKFLOW 2: CI/CD Pipeline (.github/workflows/ci.yml)          │
   │  ┌───────────────────────────────────────────────────────────┐  │
   │  │ Job 1: Lint (ubuntu-latest)                               │  │
   │  │  • ESLint for Manager app                                 │  │
   │  │  • ESLint for Driver app                                  │  │
   │  │  • TypeScript type check for Manager                      │  │
   │  │  • TypeScript type check for Driver                       │  │
   │  └───────────────────────────────────────────────────────────┘  │
   │  ┌───────────────────────────────────────────────────────────┐  │
   │  │ Job 2: Security (ubuntu-latest)                           │  │
   │  │  • npm audit for root dependencies                       │  │
   │  │  • npm audit for Manager app                              │  │
   │  │  • npm audit for Driver app                               │  │
   │  └───────────────────────────────────────────────────────────┘  │
   │  ┌───────────────────────────────────────────────────────────┐  │
   │  │ Job 3: Build (ubuntu-latest)                              │  │
   │  │  • Build verification for Manager app                     │  │
   │  │  • Build verification for Driver app                      │  │
   │  └───────────────────────────────────────────────────────────┘  │
   └─────────────────────────────────────────────────────────────────┘

   ↓
   ┌───────────────────────────────────────────────────────────────────┐
   │                        CODECOV INTEGRATION                         │
   │  ┌─────────────────────────────────────────────────────────────┐  │
   │  │ • Upload coverage reports                                   │  │
   │  │ • Generate PR comments with coverage diff                   │  │
   │  │ • Track coverage trends over time                           │  │
   │  │ • Enforce coverage thresholds (informational)               │  │
   │  │ • Add GitHub annotations for files with low coverage        │  │
   │  └─────────────────────────────────────────────────────────────┘  │
   └───────────────────────────────────────────────────────────────────┘
   ↓
6. PR Review
   ↓
   ┌───────────────────────────────────────────────────────────────────┐
   │                         QUALITY GATES                             │
   │  ✅ All checks must pass                                         │
   │  ✅ Coverage thresholds met                                      │
   │  ✅ No blocking security issues                                  │
   │  ✅ Build succeeds                                               │
   │  ✅ Code review approved                                         │
   └───────────────────────────────────────────────────────────────────┘
   ↓
7. Merge to main/develop
```

## File Triggers

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        FILE TRIGGER FLOW                               │
└─────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│ TypeScript Files (*.ts, *.tsx)                                       │
└──────────────────────────────────────────────────────────────────────┘
                              ↓
                    ┌─────────────────────┐
                    │   Lint-staged       │
                    │   • ESLint --fix    │
                    │   • Prettier        │
                    └─────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│ Test Files (*.test.ts, *.test.tsx, *.spec.ts, *.spec.tsx)           │
└──────────────────────────────────────────────────────────────────────┘
                              ↓
                    ┌─────────────────────┐
                    │   Test Execution    │
                    │   • Unit tests      │
                    │   • Integration     │
                    │   • Coverage        │
                    └─────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│ All Files                                                            │
└──────────────────────────────────────────────────────────────────────┘
                              ↓
                    ┌─────────────────────┐
                    │   Pre-push Hook     │
                    │   • Full suite      │
                    │   • Coverage check  │
                    └─────────────────────┘
```

## Coverage Flow

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         COVERAGE FLOW                                  │
└─────────────────────────────────────────────────────────────────────────┘

1. Tests Run (Vitest)
   ↓
2. Coverage Collected
   ↓
   ┌───────────────────────────────────────────────────────────────────┐
   │                    COVERAGE REPORTS                               │
   │  ┌─────────────────────────────────────────────────────────────┐  │
   │  │ JSON Coverage (coverage-final.json)                         │  │
   │  │ • Uploaded to Codecov                                       │  │
   │  │ • Used for PR comments                                      │  │
   │  └─────────────────────────────────────────────────────────────┘  │
   │  ┌─────────────────────────────────────────────────────────────┐  │
   │  │ HTML Coverage (coverage/index.html)                         │  │
   │  │ • Uploaded as artifacts                                     │  │
   │  │ • Viewable in GitHub Actions                               │  │
   │  └─────────────────────────────────────────────────────────────┘  │
   │  ┌─────────────────────────────────────────────────────────────┐  │
   │  │ Text Coverage (terminal output)                             │  │
   │  │ • Displayed in CI logs                                      │  │
   │  │ • Shows coverage % by category                              │  │
   │  └─────────────────────────────────────────────────────────────┘  │
   └───────────────────────────────────────────────────────────────────┘
   ↓
3. Codecov Analysis
   ↓
   ┌───────────────────────────────────────────────────────────────────┐
   │                    THRESHOLD CHECKS                               │
   │  • Statements: 80%                                               │
   │  • Branches: 75%                                                 │
   │  • Functions: 80%                                                │
   │  • Lines: 80%                                                    │
   └───────────────────────────────────────────────────────────────────┘
   ↓
4. PR Comment with Coverage Diff
   ↓
5. Merge Decision
```

## Parallel Execution

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      PARALLEL EXECUTION                                │
└─────────────────────────────────────────────────────────────────────────┘

GitHub Actions runs jobs in parallel:

┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│  Unit Tests  │  │ Integration  │  │  E2E Tests   │  │    Lint      │
│  (ubuntu)    │  │  (ubuntu)    │  │  (mac/win)   │  │  (ubuntu)    │
└──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘
        │                 │                 │                 │
        └─────────────────┴─────────────────┴─────────────────┘
                                    │
                                    ↓
                         ┌──────────────────┐
                         │ Coverage Check   │
                         │ (depends on unit)│
                         └──────────────────┘

Total time: ~10-15 minutes (vs 30+ minutes sequentially)
```

## Error Handling

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        ERROR HANDLING                                   │
└─────────────────────────────────────────────────────────────────────────┘

Pre-Commit Hook:
  ❌ Linting errors → Auto-fix if possible, else block
  ❌ Test failures → Block commit, show error details

Pre-Push Hook:
  ❌ Test failures → Block push, show full test output
  ❌ Coverage below threshold → Block push, show coverage % by file

GitHub Actions:
  ❌ Unit test failures → Block PR, show logs
  ⚠️  E2E test failures → Non-blocking, show warning
  ❌ Coverage below threshold → Warning in PR comment
  ⚠️  Security issues → Warning, review required
  ❌ Build failures → Block PR, show build errors
```

## Status Badges

Add to README.md:

```markdown
![Test Suite](https://github.com/your-username/nexus-02/workflows/Test%20Suite/badge.svg)
![CI/CD Pipeline](https://github.com/your-username/nexus-02/workflows/CI%2FCD%20Pipeline/badge.svg)
![Coverage](https://codecov.io/gh/your-username/nexus-02/branch/main/graph/badge.svg)
```

## Key Benefits

1. **Fast Feedback:** Pre-commit hooks catch issues early
2. **Quality Gates:** Multiple layers of validation
3. **Automation:** Tests run automatically on every commit
4. **Parallel Execution:** CI runs jobs concurrently
5. **Coverage Tracking:** Codecov provides detailed reports
6. **Security:** Automated vulnerability scanning
7. **Documentation:** Comprehensive guides for developers
