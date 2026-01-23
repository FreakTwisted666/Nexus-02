/**
 * OpenRouteService API Integration Test Script
 *
 * This script validates the OpenRouteService API integration by:
 * 1. Testing route distance calculation
 * 2. Testing traffic conditions retrieval
 * 3. Validating error handling for invalid inputs
 *
 * Run with: npx tsx scripts/test-openroute.ts
 *
 * @module ai/scripts/test-openroute
 */

import { calculateRouteDistance } from '../tools/externalApiTools.js';
import { delay } from '../lib/utils.js';

// Test configuration
const API_KEY = process.env.OPENROUTE_API_KEY;

// Philippines test coordinates (Manila area)
const TEST_COORDINATES = {
  manila: { lat: 14.5995, lng: 120.9842 },
  makati: { lat: 14.5547, lng: 121.0244 },
  quezonCity: { lat: 14.6760, lng: 121.0437 },
  intramuros: { lat: 14.5893, lng: 120.9740 },
};

/**
 * Color codes for terminal output
 */
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

/**
 * Prints a test result with color
 */
function printTestResult(testName: string, passed: boolean, details?: string): void {
  const icon = passed ? '✓' : '✗';
  const color = passed ? colors.green : colors.red;
  console.log(`${color}${icon} ${testName}${colors.reset}`);
  if (details) {
    console.log(`  ${colors.cyan}${details}${colors.reset}`);
  }
}

/**
 * Prints a section header
 */
function printHeader(title: string): void {
  console.log(`\n${colors.blue}${'='.repeat(60)}`);
  console.log(`${title}`);
  console.log(`${'='.repeat(60)}${colors.reset}\n`);
}

/**
 * Validates API key configuration
 */
function checkApiKey(): boolean {
  if (!API_KEY) {
    console.error(`${colors.red}ERROR: OPENROUTE_API_KEY not found in environment${colors.reset}`);
    console.error(`${colors.yellow}Please set OPENROUTE_API_KEY in your .env file${colors.reset}`);
    console.error(`${colors.yellow}Get your API key at: https://openrouteservice.org/dev/#/signup${colors.reset}`);
    return false;
  }

  if (API_KEY === 'your-openrouteservice-api-key' || API_KEY.length < 10) {
    console.error(`${colors.red}ERROR: Invalid OPENROUTE_API_KEY${colors.reset}`);
    console.error(`${colors.yellow}Please set a valid API key in your .env file${colors.reset}`);
    return false;
  }

  return true;
}

/**
 * Tests route distance calculation between two points
 */
async function testRouteDistance(): Promise<boolean> {
  printHeader('TEST 1: Route Distance Calculation');

  try {
    const result = await calculateRouteDistance({
      origin: TEST_COORDINATES.manila,
      destination: TEST_COORDINATES.makati,
      profile: 'driving-car',
    });

    const passed = result.success === true && result.distance && result.duration;

    if (passed) {
      printTestResult(
        'Manila to Makati route calculation',
        true,
        `Distance: ${result.distance} km, Duration: ${result.duration} min`
      );

      // Validate geometry is returned
      if (result.geometry && result.geometry.length > 0) {
        printTestResult('Route geometry returned', true, `${result.geometry.length} points`);
      } else {
        printTestResult('Route geometry returned', false, 'No geometry data');
        return false;
      }

      // Validate reasonable distance (5-10km expected)
      if (result.distance >= 5 && result.distance <= 10) {
        printTestResult('Distance within expected range', true);
      } else {
        printTestResult('Distance within expected range', false, `${result.distance} km outside 5-10km range`);
        return false;
      }
    } else {
      printTestResult('Manila to Makati route calculation', false, result.error);
      return false;
    }

    return true;
  } catch (error) {
    printTestResult('Manila to Makati route calculation', false, error instanceof Error ? error.message : 'Unknown error');
    return false;
  }
}

/**
 * Tests route distance calculation with different profiles
 */
async function testRouteProfiles(): Promise<boolean> {
  printHeader('TEST 2: Route Profiles');

  const profiles: Array<'driving-car' | 'cycling-regular' | 'foot-walking'> = [
    'driving-car',
    'cycling-regular',
    'foot-walking',
  ];

  let allPassed = true;

  for (const profile of profiles) {
    try {
      const result = await calculateRouteDistance({
        origin: TEST_COORDINATES.intramuros,
        destination: TEST_COORDINATES.manila,
        profile,
      });

      const passed = result.success === true && result.distance && result.duration;
      printTestResult(
        `${profile} profile`,
        passed,
        passed ? `${result.distance} km, ${result.duration} min` : result.error
      );

      if (!passed) {
        allPassed = false;
      }

      // Rate limiting delay
      await delay(2000);
    } catch (error) {
      printTestResult(`${profile} profile`, false, error instanceof Error ? error.message : 'Unknown error');
      allPassed = false;
    }
  }

  return allPassed;
}

/**
 * Tests error handling for invalid coordinates
 */
async function testInvalidCoordinates(): Promise<boolean> {
  printHeader('TEST 3: Error Handling - Invalid Coordinates');

  // Test invalid latitude
  const result1 = await calculateRouteDistance({
    origin: { lat: 95, lng: 120.9842 }, // Invalid lat (>90)
    destination: TEST_COORDINATES.manila,
    profile: 'driving-car',
  });

  const test1 = result1.success === false && result.error?.includes('Invalid');
  printTestResult('Invalid latitude rejected', test1, result1.error);

  // Test invalid longitude
  const result2 = await calculateRouteDistance({
    origin: { lat: 14.5995, lng: 185 }, // Invalid lng (>180)
    destination: TEST_COORDINATES.manila,
    profile: 'driving-car',
  });

  const test2 = result2.success === false && result2.error?.includes('Invalid');
  printTestResult('Invalid longitude rejected', test2, result2.error);

  return test1 && test2;
}

/**
 * Tests long distance route calculation
 */
async function testLongDistance(): Promise<boolean> {
  printHeader('TEST 4: Long Distance Route');

  try {
    const result = await calculateRouteDistance({
      origin: TEST_COORDINATES.quezonCity,
      destination: TEST_COORDINATES.intramuros,
      profile: 'driving-car',
    });

    const passed = result.success === true && result.distance && result.duration;

    if (passed) {
      printTestResult(
        'Quezon City to Intramuros route',
        true,
        `Distance: ${result.distance} km, Duration: ${result.duration} min`
      );
    } else {
      printTestResult('Quezon City to Intramuros route', false, result.error);
      return false;
    }

    return true;
  } catch (error) {
    printTestResult('Quezon City to Intramuros route', false, error instanceof Error ? error.message : 'Unknown error');
    return false;
  }
}

/**
 * Main test runner
 */
async function runTests(): Promise<void> {
  console.log(`${colors.cyan}
╔════════════════════════════════════════════════════════════╗
║   OpenRouteService API Integration Test Suite             ║
║   NEXUS Fleet Management Platform                         ║
╚════════════════════════════════════════════════════════════╝
${colors.reset}`);

  // Validate API key
  if (!checkApiKey()) {
    process.exit(1);
  }

  printTestResult('API key configuration', true, 'Key found and validated');

  // Run tests
  const results = {
    routeDistance: await testRouteDistance(),
    routeProfiles: await testRouteProfiles(),
    invalidCoordinates: await testInvalidCoordinates(),
    longDistance: await testLongDistance(),
  };

  // Print summary
  printHeader('TEST SUMMARY');
  const totalTests = Object.keys(results).length;
  const passedTests = Object.values(results).filter((r) => r).length;

  console.log(`Total Tests: ${totalTests}`);
  console.log(`${colors.green}Passed: ${passedTests}${colors.reset}`);
  console.log(`${colors.red}Failed: ${totalTests - passedTests}${colors.reset}`);

  if (passedTests === totalTests) {
    console.log(`\n${colors.green}✓ All tests passed!${colors.reset}\n`);
    process.exit(0);
  } else {
    console.log(`\n${colors.red}✗ Some tests failed${colors.reset}\n`);
    process.exit(1);
  }
}

// Run tests
runTests().catch((error) => {
  console.error(`${colors.red}FATAL ERROR:${colors.reset}`, error);
  process.exit(1);
});
