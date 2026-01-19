#!/bin/bash

# NEXUS Fleet Management - Quality Gate Validation Script
#
# This script validates all quality gates before allowing deployment.
# It should be run in CI/CD pipelines and as a pre-deployment check.

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "======================================"
echo " NEXUS Quality Gate Validation"
echo "======================================"
echo ""

# Track overall success
SUCCESS=true

# =============================================================================
# 1. TypeScript Strict Mode Check
# =============================================================================
echo "🔍 [1/6] Running TypeScript strict mode check..."
if npx tsc --noEmit --strict 2>&1; then
  echo -e "${GREEN}✅ TypeScript strict mode passed${NC}"
else
  echo -e "${RED}❌ TypeScript strict mode failed${NC}"
  SUCCESS=false
fi
echo ""

# =============================================================================
# 2. ESLint Validation
# =============================================================================
echo "🔍 [2/6] Running ESLint validation..."
if npx eslint . --max-warnings=0 --ext .ts,.tsx --ignore-pattern "apps/**" 2>&1; then
  echo -e "${GREEN}✅ ESLint passed with 0 warnings${NC}"
else
  echo -e "${RED}❌ ESLint failed${NC}"
  echo -e "${YELLOW}Run 'npx eslint . --fix --ignore-pattern \"apps/**\"' to auto-fix issues${NC}"
  SUCCESS=false
fi
echo ""

# =============================================================================
# 3. Prettier Format Check
# =============================================================================
echo "🔍 [3/6] Running Prettier format check..."
if npx prettier --check "**/*.{ts,tsx,json,md}" 2>&1; then
  echo -e "${GREEN}✅ Prettier format check passed${NC}"
else
  echo -e "${RED}❌ Prettier format check failed${NC}"
  echo -e "${YELLOW}Run 'npx prettier --write .' to fix formatting${NC}"
  SUCCESS=false
fi
echo ""

# =============================================================================
# 4. Type Safety Audit (Check for 'any' types)
# =============================================================================
echo "🔍 [4/6] Running type safety audit (checking for 'any' types)..."
ANY_COUNT=$(grep -r ":\s*any\b" --include="*.ts" --include="*.tsx" \
  --exclude-dir=node_modules --exclude-dir=__tests__ --exclude-dir=e2e \
  --exclude="*.test.ts" --exclude="*.test.tsx" \
  convex apps/manager/src apps/driver/src ai 2>/dev/null | wc -l || echo "0")

if [ "$ANY_COUNT" -eq 0 ]; then
  echo -e "${GREEN}✅ No 'any' types found in production code${NC}"
else
  echo -e "${YELLOW}⚠️  Found $ANY_COUNT occurrences of 'any' in production code${NC}"
  echo -e "${YELLOW}Review and replace with proper TypeScript types${NC}"
  # Don't fail for 'any' in production code, just warn
fi
echo ""

# =============================================================================
# 5. TODO/FIXME Count
# =============================================================================
echo "🔍 [5/6] Checking for TODO/FIXME comments..."
TODO_COUNT=$(grep -r "TODO\|FIXME" --include="*.ts" --include="*.tsx" \
  --exclude-dir=node_modules --exclude-dir=__tests__ \
  convex apps/manager/src apps/driver/src ai 2>/dev/null | wc -l || echo "0")

if [ "$TODO_COUNT" -eq 0 ]; then
  echo -e "${GREEN}✅ No TODO/FIXME comments found${NC}"
else
  echo -e "${YELLOW}⚠️  Found $TODO_COUNT TODO/FIXME comments${NC}"
  echo -e "${YELLOW}Review and document or resolve as needed${NC}"
fi
echo ""

# =============================================================================
# 6. Test Coverage
# =============================================================================
echo "🔍 [6/6] Running test coverage check..."
if npm run test:coverage 2>&1; then
  echo -e "${GREEN}✅ Test coverage passed (80%+ threshold)${NC}"
else
  echo -e "${RED}❌ Test coverage below 80% threshold${NC}"
  echo -e "${YELLOW}Run 'npm run test:coverage' to see detailed report${NC}"
  SUCCESS=false
fi
echo ""

# =============================================================================
# Final Result
# =============================================================================
echo "======================================"
if [ "$SUCCESS" = true ]; then
  echo -e "${GREEN}✅ ALL QUALITY GATES PASSED${NC}"
  echo "======================================"
  exit 0
else
  echo -e "${RED}❌ QUALITY GATES FAILED${NC}"
  echo "======================================"
  echo ""
  echo "Please fix the issues above before deploying."
  exit 1
fi
