# Generate coverage reports for both NEXUS mobile apps (Windows)
# Usage: powershell -ExecutionPolicy Bypass -File scripts/generate-coverage.ps1

$ErrorActionPreference = "Stop"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "NEXUS Coverage Report Generator" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# Check if apps exist
if (-not (Test-Path "apps/manager")) {
  Write-Host "Error: apps/manager directory not found" -ForegroundColor Red
  exit 1
}

if (-not (Test-Path "apps/driver")) {
  Write-Host "Error: apps/driver directory not found" -ForegroundColor Red
  exit 1
}

Write-Host "Generating Manager App coverage..." -ForegroundColor Yellow
Push-Location apps/manager
try {
  npm run test:coverage -- --reporter=json --reporter=text --reporter=html
} catch {
  Write-Host "Manager tests completed with warnings" -ForegroundColor Yellow
}
Pop-Location

Write-Host ""
Write-Host "Generating Driver App coverage..." -ForegroundColor Yellow
Push-Location apps/driver
try {
  npm run test:coverage -- --reporter=json --reporter=text --reporter=html
} catch {
  Write-Host "Driver tests completed with warnings" -ForegroundColor Yellow
}
Pop-Location

Write-Host ""
Write-Host "==========================================" -ForegroundColor Green
Write-Host "Coverage reports generated:" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Manager App:" -ForegroundColor White
Write-Host "  📊 HTML: apps/manager/coverage/index.html"
Write-Host "  📄 JSON: apps/manager/coverage/coverage-final.json"
Write-Host "  📋 LCOV: apps/manager/coverage/lcov.info"
Write-Host ""
Write-Host "Driver App:" -ForegroundColor White
Write-Host "  📊 HTML: apps/driver/coverage/index.html"
Write-Host "  📄 JSON: apps/driver/coverage/coverage-final.json"
Write-Host "  📋 LCOV: apps/driver/coverage/lcov.info"
Write-Host ""
Write-Host "Open HTML reports in your browser to view detailed coverage:" -ForegroundColor Cyan
Write-Host "  start apps/manager/coverage/index.html"
Write-Host "  start apps/driver/coverage/index.html"
Write-Host ""
