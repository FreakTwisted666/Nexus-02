#!/bin/bash

# CI/CD Setup Verification Script
# This script verifies that all CI/CD components are properly configured

set -e

echo "🔍 Verifying CI/CD Setup..."
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check functions
check_pass() {
    echo -e "${GREEN}✓${NC} $1"
}

check_fail() {
    echo -e "${RED}✗${NC} $1"
}

check_warn() {
    echo -e "${YELLOW}⚠${NC} $1"
}

# Verify directory structure
echo "📁 Checking directory structure..."

if [ -d ".github/workflows" ]; then
    check_pass "GitHub workflows directory exists"
else
    check_fail "GitHub workflows directory missing"
fi

if [ -d ".husky" ]; then
    check_pass "Husky directory exists"
else
    check_fail "Husky directory missing"
fi

echo ""

# Verify GitHub Actions workflows
echo "🔧 Checking GitHub Actions workflows..."

if [ -f ".github/workflows/test.yml" ]; then
    check_pass "Test workflow exists"
else
    check_fail "Test workflow missing: .github/workflows/test.yml"
fi

if [ -f ".github/workflows/ci.yml" ]; then
    check_pass "CI workflow exists"
else
    check_fail "CI workflow missing: .github/workflows/ci.yml"
fi

echo ""

# Verify Husky hooks
echo "🪝 Checking Husky hooks..."

if [ -f ".husky/pre-commit" ]; then
    if [ -x ".husky/pre-commit" ]; then
        check_pass "Pre-commit hook exists and is executable"
    else
        check_warn "Pre-commit hook exists but is not executable"
        chmod +x .husky/pre-commit
        check_pass "Made pre-commit hook executable"
    fi
else
    check_fail "Pre-commit hook missing"
fi

if [ -f ".husky/pre-push" ]; then
    if [ -x ".husky/pre-push" ]; then
        check_pass "Pre-push hook exists and is executable"
    else
        check_warn "Pre-push hook exists but is not executable"
        chmod +x .husky/pre-push
        check_pass "Made pre-push hook executable"
    fi
else
    check_fail "Pre-push hook missing"
fi

if [ -f ".husky/pre-commit-lint-staged" ]; then
    check_pass "Lint-staged hook exists"
else
    check_warn "Lint-staged hook missing (optional)"
fi

echo ""

# Verify configuration files
echo "📄 Checking configuration files..."

if [ -f "codecov.yml" ]; then
    check_pass "Codecov configuration exists"
else
    check_fail "Codecov configuration missing: codecov.yml"
fi

echo ""

# Verify package.json scripts
echo "📦 Checking package.json scripts..."

if grep -q '"prepare": "husky install"' package.json; then
    check_pass "Husky prepare script configured"
else
    check_fail "Husky prepare script missing"
fi

if grep -q '"test:ci"' package.json; then
    check_pass "CI test script configured"
else
    check_fail "CI test script missing"
fi

if grep -q '"test:coverage"' package.json; then
    check_pass "Coverage script configured"
else
    check_fail "Coverage script missing"
fi

if grep -q '"lint-staged"' package.json; then
    check_pass "Lint-staged configured"
else
    check_fail "Lint-staged configuration missing"
fi

echo ""

# Verify dependencies
echo "📚 Checking dependencies..."

if [ -d "node_modules/husky" ]; then
    check_pass "Husky installed"
else
    check_fail "Husky not installed (run: npm install)"
fi

if [ -d "node_modules/lint-staged" ]; then
    check_pass "Lint-staged installed"
else
    check_fail "Lint-staged not installed (run: npm install)"
fi

echo ""

# Verify app dependencies
echo "📱 Checking app dependencies..."

if [ -d "apps/manager/node_modules" ]; then
    check_pass "Manager app dependencies installed"
else
    check_warn "Manager app dependencies not installed (run: cd apps/manager && npm install)"
fi

if [ -d "apps/driver/node_modules" ]; then
    check_pass "Driver app dependencies installed"
else
    check_warn "Driver app dependencies not installed (run: cd apps/driver && npm install)"
fi

echo ""

# Verify git repository
echo "🔃 Checking git repository..."

if [ -d ".git" ]; then
    check_pass "Git repository initialized"
else
    check_warn "Git repository not initialized (run: git init)"
fi

echo ""

# Summary
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📋 Verification Complete!"
echo ""
echo "🎯 Next Steps:"
echo "   1. If dependencies are missing: npm install"
echo "   2. Initialize git hooks: npm run prepare"
echo "   3. If git not initialized: git init"
echo "   4. Configure Codecov token in GitHub Secrets"
echo "   5. Test by running: npm run test:ci"
echo ""
echo "📚 Documentation:"
echo "   - CI/CD Setup Guide: CI_CD_SETUP.md"
echo "   - CI/CD Documentation: .github/workflows/README.md"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
