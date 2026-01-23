#!/bin/bash

# TDD Verification Script for NEXUS App Merge
# This script helps verify progress through the TDD workflow

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# App directory
APP_DIR="apps/nexus"

echo -e "${BLUE}=================================${NC}"
echo -e "${BLUE}NEXUS TDD Verification Script${NC}"
echo -e "${BLUE}=================================${NC}"
echo ""

# Check if we're in the right directory
if [ ! -d "$APP_DIR" ]; then
    echo -e "${RED}Error: apps/nexus directory not found${NC}"
    echo "Please run this script from the project root"
    exit 1
fi

cd "$APP_DIR"

# Function to print section header
print_section() {
    echo ""
    echo -e "${BLUE}=================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}=================================${NC}"
}

# Function to check test result
check_result() {
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✓ PASS${NC}"
        return 0
    else
        echo -e "${RED}✗ FAIL${NC}"
        return 1
    fi
}

# Task 001-004: Verify testID props
print_section "Task 001-004: Verify testID Props"
echo "Checking for testID props in screen files..."

AUTH_SCREENS=("src/screens/auth/SignInScreen.tsx" "src/screens/auth/SignUpScreen.tsx")
DRIVER_SCREENS=("src/screens/driver/RouteScreen.tsx" "src/screens/driver/ChecklistScreen.tsx" "src/screens/driver/HistoryScreen.tsx" "src/screens/driver/PODCaptureScreen.tsx")
MANAGER_SCREENS=("src/screens/manager/DashboardScreen.tsx" "src/screens/manager/LiveMapScreen.tsx" "src/screens/manager/ExceptionCenterScreen.tsx" "src/screens/manager/AICommandScreen.tsx" "src/screens/manager/ShipmentListScreen.tsx" "src/screens/manager/ShipmentNewScreen.tsx" "src/screens/manager/SettingsScreen.tsx" "src/screens/manager/AuditLogViewerScreen.tsx")
SHARED_SCREENS=("src/screens/shared/LoadingScreen.tsx")

all_screens=("${AUTH_SCREENS[@]}" "${DRIVER_SCREENS[@]}" "${MANAGER_SCREENS[@]}" "${SHARED_SCREENS[@]}")

total_screens=${#all_screens[@]}
screens_with_testid=0

for screen in "${all_screens[@]}"; do
    if [ -f "$screen" ]; then
        if grep -q "testID" "$screen"; then
            screens_with_testid=$((screens_with_testid + 1))
            echo -e "  ${GREEN}✓${NC} $screen has testID props"
        else
            echo -e "  ${YELLOW}⚠${NC} $screen missing testID props"
        fi
    else
        echo -e "  ${RED}✗${NC} $screen not found"
    fi
done

echo ""
echo "Screens with testID: $screens_with_testid / $total_screens"
if [ $screens_with_testid -eq $total_screens ]; then
    echo -e "${GREEN}✓ All screens have testID props${NC}"
else
    echo -e "${YELLOW}⚠ Some screens missing testID props${NC}"
fi

# Task 005: Import verification
print_section "Task 005: Import Verification Tests"
echo "Running ScreenImportVerification.test.ts..."

if npm test -- src/__tests__/unit/ScreenImportVerification.test.ts --run 2>&1 | tee /tmp/test_output.txt; then
    echo -e "${GREEN}✓ All import tests passed${NC}"
else
    echo -e "${RED}✗ Import tests failed${NC}"
    echo "Check /tmp/test_output.txt for details"
fi

# Task 006: Unit tests
print_section "Task 006: Unit Tests"
echo "Running all unit tests..."

if npm test -- src/__tests__/unit/**/*.test.ts --run 2>&1 | tee /tmp/unit_test_output.txt; then
    echo -e "${GREEN}✓ All unit tests passed${NC}"
else
    echo -e "${RED}✗ Unit tests failed${NC}"
    echo "Check /tmp/unit_test_output.txt for details"
fi

# Task 007: Integration tests
print_section "Task 007: Integration Tests"
echo "Running NavigationIntegration.test.tsx..."

if npm test -- src/__tests__/integration/NavigationIntegration.test.tsx --run 2>&1 | tee /tmp/integration_test_output.txt; then
    echo -e "${GREEN}✓ All integration tests passed${NC}"
else
    echo -e "${RED}✗ Integration tests failed${NC}"
    echo "Check /tmp/integration_test_output.txt for details"
fi

# Task 010: Coverage report
print_section "Task 010: Coverage Report"
echo "Generating coverage report..."

if npm run test:coverage 2>&1 | tee /tmp/coverage_output.txt; then
    echo -e "${GREEN}✓ Coverage report generated${NC}"
    echo "Check coverage/lcov-report/index.html for detailed report"
else
    echo -e "${RED}✗ Coverage report failed${NC}"
    echo "Check /tmp/coverage_output.txt for details"
fi

# Summary
print_section "Summary"
echo "TDD Verification Complete"
echo ""
echo "Next steps:"
echo "1. If any tests failed, fix the issues and re-run"
echo "2. If coverage < 80%, add more tests"
echo "3. When all tests pass and coverage >= 80%, you're ready for REFACTOR phase"
echo ""
echo "For detailed instructions, see: tests/TDD_WORKFLOW_GUIDE.md"
echo "For quick checklist, see: tests/TDD_CHECKLIST.md"
