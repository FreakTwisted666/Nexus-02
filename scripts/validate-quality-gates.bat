@echo off
REM NEXUS Fleet Management - Quality Gate Validation Script (Windows)
REM This script validates all quality gates before allowing deployment.

setlocal enabledelayedexpansion

echo ======================================
echo  NEXUS Quality Gate Validation
echo ======================================
echo.

set SUCCESS=1

REM =============================================================================
REM 1. TypeScript Strict Mode Check
REM =============================================================================
echo [1/6] Running TypeScript strict mode check...
npx tsc --noEmit --strict >nul 2>&1
if %ERRORLEVEL% EQU 0 (
  echo [OK] TypeScript strict mode passed
) else (
  echo [FAIL] TypeScript strict mode failed
  set SUCCESS=0
)
echo.

REM =============================================================================
REM 2. ESLint Validation
REM =============================================================================
echo [2/6] Running ESLint validation...
npx eslint . --max-warnings=0 --ext .ts,.tsx >nul 2>&1
if %ERRORLEVEL% EQU 0 (
  echo [OK] ESLint passed with 0 warnings
) else (
  echo [FAIL] ESLint failed
  echo Run 'npx eslint . --fix' to auto-fix issues
  set SUCCESS=0
)
echo.

REM =============================================================================
REM 3. Prettier Format Check
REM =============================================================================
echo [3/6] Running Prettier format check...
npx prettier --check "**/*.{ts,tsx,json,md}" >nul 2>&1
if %ERRORLEVEL% EQU 0 (
  echo [OK] Prettier format check passed
) else (
  echo [FAIL] Prettier format check failed
  echo Run 'npx prettier --write .' to fix formatting
  set SUCCESS=0
)
echo.

REM =============================================================================
REM 4. Test Coverage
REM =============================================================================
echo [4/6] Running test coverage check...
npm run test:coverage >nul 2>&1
if %ERRORLEVEL% EQU 0 (
  echo [OK] Test coverage passed (80%+ threshold)
) else (
  echo [FAIL] Test coverage below 80% threshold
  echo Run 'npm run test:coverage' to see detailed report
  set SUCCESS=0
)
echo.

REM =============================================================================
REM Final Result
REM =============================================================================
echo ======================================
if %SUCCESS% EQU 1 (
  echo [OK] ALL QUALITY GATES PASSED
  echo ======================================
  exit /b 0
) else (
  echo [FAIL] QUALITY GATES FAILED
  echo ======================================
  echo.
  echo Please fix the issues above before deploying.
  exit /b 1
)
