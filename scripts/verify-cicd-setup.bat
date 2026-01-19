@echo off
REM CI/CD Setup Verification Script for Windows
REM This script verifies that all CI/CD components are properly configured

setlocal enabledelayedexpansion

echo 🔍 Verifying CI/CD Setup...
echo.

set PASS=0
set FAIL=0
set WARN=0

REM Check functions
:check_pass
set /a PASS+=1
echo [✓] %~1
goto :eof

:check_fail
set /a FAIL+=1
echo [✗] %~1
goto :eof

:check_warn
set /a WARN+=1
echo [⚠] %~1
goto :eof

REM Verify directory structure
echo 📁 Checking directory structure...
echo.

if exist ".github\workflows" (
    call :check_pass "GitHub workflows directory exists"
) else (
    call :check_fail "GitHub workflows directory missing"
)

if exist ".husky" (
    call :check_pass "Husky directory exists"
) else (
    call :check_fail "Husky directory missing"
)

echo.
echo 🔧 Checking GitHub Actions workflows...
echo.

if exist ".github\workflows\test.yml" (
    call :check_pass "Test workflow exists"
) else (
    call :check_fail "Test workflow missing: .github\workflows\test.yml"
)

if exist ".github\workflows\ci.yml" (
    call :check_pass "CI workflow exists"
) else (
    call :check_fail "CI workflow missing: .github\workflows\ci.yml"
)

echo.
echo 🪝 Checking Husky hooks...
echo.

if exist ".husky\pre-commit" (
    call :check_pass "Pre-commit hook exists"
) else (
    call :check_fail "Pre-commit hook missing"
)

if exist ".husky\pre-push" (
    call :check_pass "Pre-push hook exists"
) else (
    call :check_fail "Pre-push hook missing"
)

if exist ".husky\pre-commit-lint-staged" (
    call :check_pass "Lint-staged hook exists"
) else (
    call :check_warn "Lint-staged hook missing (optional)"
)

echo.
echo 📄 Checking configuration files...
echo.

if exist "codecov.yml" (
    call :check_pass "Codecov configuration exists"
) else (
    call :check_fail "Codecov configuration missing: codecov.yml"
)

echo.
echo 📦 Checking package.json scripts...
echo.

findstr /C:"\"prepare\": \"husky install\"" package.json >nul
if %errorlevel% equ 0 (
    call :check_pass "Husky prepare script configured"
) else (
    call :check_fail "Husky prepare script missing"
)

findstr /C:"\"test:ci\"" package.json >nul
if %errorlevel% equ 0 (
    call :check_pass "CI test script configured"
) else (
    call :check_fail "CI test script missing"
)

findstr /C:"\"test:coverage\"" package.json >nul
if %errorlevel% equ 0 (
    call :check_pass "Coverage script configured"
) else (
    call :check_fail "Coverage script missing"
)

findstr /C:"lint-staged" package.json >nul
if %errorlevel% equ 0 (
    call :check_pass "Lint-staged configured"
) else (
    call :check_fail "Lint-staged configuration missing"
)

echo.
echo 📚 Checking dependencies...
echo.

if exist "node_modules\husky" (
    call :check_pass "Husky installed"
) else (
    call :check_fail "Husky not installed (run: npm install)"
)

if exist "node_modules\lint-staged" (
    call :check_pass "Lint-staged installed"
) else (
    call :check_fail "Lint-staged not installed (run: npm install)"
)

echo.
echo 📱 Checking app dependencies...
echo.

if exist "apps\manager\node_modules" (
    call :check_pass "Manager app dependencies installed"
) else (
    call :check_warn "Manager app dependencies not installed (run: cd apps\manager && npm install)"
)

if exist "apps\driver\node_modules" (
    call :check_pass "Driver app dependencies installed"
) else (
    call :check_warn "Driver app dependencies not installed (run: cd apps\driver && npm install)"
)

echo.
echo 🔃 Checking git repository...
echo.

if exist ".git" (
    call :check_pass "Git repository initialized"
) else (
    call :check_warn "Git repository not initialized (run: git init)"
)

echo.
echo ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
echo 📋 Verification Complete!
echo.
echo Passed: %PASS%
echo Failed: %FAIL%
echo Warnings: %WARN%
echo.
echo 🎯 Next Steps:
echo    1. If dependencies are missing: npm install
echo    2. Initialize git hooks: npm run prepare
echo    3. If git not initialized: git init
echo    4. Configure Codecov token in GitHub Secrets
echo    5. Test by running: npm run test:ci
echo.
echo 📚 Documentation:
echo    - CI/CD Setup Guide: CI_CD_SETUP.md
echo    - CI/CD Documentation: .github\workflows\README.md
echo ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

endlocal
