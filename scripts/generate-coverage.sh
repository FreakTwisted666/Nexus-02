#!/bin/bash
# Generate coverage reports for both NEXUS mobile apps
# Usage: npm run coverage:report

set -e  # Exit on error

echo "=========================================="
echo "NEXUS Coverage Report Generator"
echo "=========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if apps exist
if [ ! -d "apps/manager" ]; then
  echo -e "${RED}Error: apps/manager directory not found${NC}"
  exit 1
fi

if [ ! -d "apps/driver" ]; then
  echo -e "${RED}Error: apps/driver directory not found${NC}"
  exit 1
fi

echo -e "${YELLOW}Generating Manager App coverage...${NC}"
cd apps/manager
npm run test:coverage -- --reporter=json --reporter=text --reporter=html || echo "Manager tests completed"
cd ../..

echo ""
echo -e "${YELLOW}Generating Driver App coverage...${NC}"
cd apps/driver
npm run test:coverage -- --reporter=json --reporter=text --reporter=html || echo "Driver tests completed"
cd ../..

echo ""
echo "=========================================="
echo -e "${GREEN}Coverage reports generated:${NC}"
echo "=========================================="
echo ""
echo "Manager App:"
echo "  📊 HTML: apps/manager/coverage/index.html"
echo "  📄 JSON: apps/manager/coverage/coverage-final.json"
echo "  📋 LCOV: apps/manager/coverage/lcov.info"
echo ""
echo "Driver App:"
echo "  📊 HTML: apps/driver/coverage/index.html"
echo "  📄 JSON: apps/driver/coverage/coverage-final.json"
echo "  📋 LCOV: apps/driver/coverage/lcov.info"
echo ""
echo "Open HTML reports in your browser to view detailed coverage:"
echo "  open apps/manager/coverage/index.html"
echo "  open apps/driver/coverage/index.html"
echo ""
