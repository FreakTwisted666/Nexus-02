@echo off
REM TDD Verification Script for NEXUS App Merge (Windows)
REM This script helps verify progress through the TDD workflow

setlocal

set APP_DIR=apps\nexus
set BLUE=[94m
set GREEN=[92m
set YELLOW=[93m
set RED=[91m
set NC=[0m

echo %BLUE%=================================%NC%
echo %BLUE%NEXUS TDD Verification Script%NC%
echo %BLUE%=================================%NC%
echo.

REM Check if we're in the right directory
if not exist "%APP_DIR%" (
    echo %RED%Error: apps\nexus directory not found%NC%
    echo Please run this script from the project root
    exit /b 1
)

cd /d "%APP_DIR%"

REM Task 001-004: Verify testID props
echo %BLUE%=================================%NC%
echo %BLUE%Task 001-004: Verify testID Props%NC%
echo %BLUE%=================================%NC%
echo Checking for testID props in screen files...
echo.

REM Check auth screens
echo Auth Screens:
findstr /C:"testID" src\screens\auth\SignInScreen.tsx >nul 2>&1
if %errorlevel% equ 0 (echo   %GREEN%√%NC% SignInScreen.tsx has testID props) else (echo   %YELLOW%⚠%NC% SignInScreen.tsx missing testID props)

findstr /C:"testID" src\screens\auth\SignUpScreen.tsx >nul 2>&1
if %errorlevel% equ 0 (echo   %GREEN%√%NC% SignUpScreen.tsx has testID props) else (echo   %YELLOW%⚠%NC% SignUpScreen.tsx missing testID props)

echo.
echo Driver Screens:
findstr /C:"testID" src\screens\driver\RouteScreen.tsx >nul 2>&1
if %errorlevel% equ 0 (echo   %GREEN%√%NC% RouteScreen.tsx has testID props) else (echo   %YELLOW%⚠%NC% RouteScreen.tsx missing testID props)

findstr /C:"testID" src\screens\driver\ChecklistScreen.tsx >nul 2>&1
if %errorlevel% equ 0 (echo   %GREEN%√%NC% ChecklistScreen.tsx has testID props) else (echo   %YELLOW%⚠%NC% ChecklistScreen.tsx missing testID props)

findstr /C:"testID" src\screens\driver\HistoryScreen.tsx >nul 2>&1
if %errorlevel% equ 0 (echo   %GREEN%√%NC% HistoryScreen.tsx has testID props) else (echo   %YELLOW%⚠%NC% HistoryScreen.tsx missing testID props)

findstr /C:"testID" src\screens\driver\PODCaptureScreen.tsx >nul 2>&1
if %errorlevel% equ 0 (echo   %GREEN%√%NC% PODCaptureScreen.tsx has testID props) else (echo   %YELLOW%⚠%NC% PODCaptureScreen.tsx missing testID props)

echo.
echo Manager Screens:
for %%f in (DashboardScreen LiveMapScreen ExceptionCenterScreen AICommandScreen ShipmentListScreen ShipmentNewScreen SettingsScreen AuditLogViewerScreen) do (
    findstr /C:"testID" src\screens\manager\%%f.tsx >nul 2>&1
    if %errorlevel% equ 0 (echo   %GREEN%√%NC% %%f.tsx has testID props) else (echo   %YELLOW%⚠%NC% %%f.tsx missing testID props)
)

echo.
echo Shared Screens:
findstr /C:"testID" src\screens\shared\LoadingScreen.tsx >nul 2>&1
if %errorlevel% equ 0 (echo   %GREEN%√%NC% LoadingScreen.tsx has testID props) else (echo   %YELLOW%⚠%NC% LoadingScreen.tsx missing testID props)

echo.
echo %BLUE%=================================%NC%
echo %BLUE%Task 005: Import Verification Tests%NC%
echo %BLUE%=================================%NC%
echo Running ScreenImportVerification.test.ts...
npm test -- src/__tests__/unit/ScreenImportVerification.test.ts --run
if %errorlevel% equ 0 (
    echo %GREEN%√ All import tests passed%NC%
) else (
    echo %RED%✗ Import tests failed%NC%
)

echo.
echo %BLUE%=================================%NC%
echo %BLUE%Task 006: Unit Tests%NC%
echo %BLUE%=================================%NC%
echo Running all unit tests...
npm test -- src/__tests__/unit/**/*.test.ts --run
if %errorlevel% equ 0 (
    echo %GREEN%√ All unit tests passed%NC%
) else (
    echo %RED%✗ Unit tests failed%NC%
)

echo.
echo %BLUE%=================================%NC%
echo %BLUE%Task 007: Integration Tests%NC%
echo %BLUE%=================================%NC%
echo Running NavigationIntegration.test.tsx...
npm test -- src/__tests__/integration/NavigationIntegration.test.tsx --run
if %errorlevel% equ 0 (
    echo %GREEN%√ All integration tests passed%NC%
) else (
    echo %RED%✗ Integration tests failed%NC%
)

echo.
echo %BLUE%=================================%NC%
echo %BLUE%Task 010: Coverage Report%NC%
echo %BLUE%=================================%NC%
echo Generating coverage report...
npm run test:coverage
if %errorlevel% equ 0 (
    echo %GREEN%√ Coverage report generated%NC%
    echo Check coverage\lcov-report\index.html for detailed report
) else (
    echo %RED%✗ Coverage report failed%NC%
)

echo.
echo %BLUE%=================================%NC%
echo Summary%NC%
echo %BLUE%=================================%NC%
echo TDD Verification Complete
echo.
echo Next steps:
echo 1. If any tests failed, fix the issues and re-run
echo 2. If coverage ^< 80%%, add more tests
echo 3. When all tests pass and coverage ^>= 80%%, you're ready for REFACTOR phase
echo.
echo For detailed instructions, see: tests\TDD_WORKFLOW_GUIDE.md
echo For quick checklist, see: tests\TDD_CHECKLIST.md

endlocal
