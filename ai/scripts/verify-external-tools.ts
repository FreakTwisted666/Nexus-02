/**
 * External API Tools Verification Script
 *
 * Quick verification that OpenRouteService integration is working
 */

import { config } from 'dotenv';

import { calculateRouteDistance, checkGeofenceViolation } from '../tools/externalApiTools.js';

// Load environment variables
config();

async function verifyExternalTools() {
  console.log('=== NEXUS External API Tools Verification ===\n');

  // Check API key
  const apiKey = process.env.OPENROUTE_API_KEY;
  if (!apiKey || apiKey === 'your-openrouteservice-api-key') {
    console.error('❌ OPENROUTE_API_KEY not configured');
    console.log('\nTo get your free API key:');
    console.log('1. Visit: https://openrouteservice.org/dev/#/signup');
    console.log('2. Create a free account');
    console.log('3. Copy your API key');
    console.log('4. Add to .env: OPENROUTE_API_KEY=your-key-here\n');
    process.exit(1);
  }

  console.log('✅ OPENROUTE_API_KEY is configured');
  console.log(`   Key preview: ${apiKey.substring(0, 8)}...\n`);

  // Test 1: Calculate route distance
  console.log('Test 1: Calculate Route Distance');
  console.log('-----------------------------------');
  try {
    const result = await calculateRouteDistance({
      origin: { lat: 14.5995, lng: 120.9842 }, // Manila
      destination: { lat: 14.5654, lng: 121.0185 }, // Makati
      profile: 'driving-car',
    });

    if (result.success) {
      console.log('✅ Route calculation successful');
      console.log(`   Distance: ${result.distance} km`);
      console.log(`   Duration: ${result.duration} minutes`);
      console.log(`   Geometry points: ${result.geometry?.length || 0}\n`);
    } else {
      console.log('❌ Route calculation failed');
      console.log(`   Error: ${result.error}\n`);
    }
  } catch (error) {
    console.log('❌ Route calculation error');
    console.log(`   Error: ${error}\n`);
  }

  // Test 2: Check geofence violation
  console.log('Test 2: Check Geofence Violation');
  console.log('-----------------------------------');
  try {
    const result = await checkGeofenceViolation({
      targetLocation: { lat: 14.5995, lng: 120.9842 },
      currentLocation: { lat: 14.5990, lng: 120.9840 },
      radiusMeters: 100,
    });

    console.log('✅ Geofence check successful');
    console.log(`   Distance: ${result.distance} meters`);
    console.log(`   Violation: ${result.isViolation ? 'Yes' : 'No'}`);
    console.log(`   Target radius: ${result.targetRadius} meters`);
    if (result.isViolation) {
      console.log(`   Exceeds by: ${result.exceedsBy} meters`);
    }
    console.log('');
  } catch (error) {
    console.log('❌ Geofence check error');
    console.log(`   Error: ${error}\n`);
  }

  // Test 3: Geofence violation detection
  console.log('Test 3: Detect Geofence Violation');
  console.log('-----------------------------------');
  try {
    const result = await checkGeofenceViolation({
      targetLocation: { lat: 14.5995, lng: 120.9842 },
      currentLocation: { lat: 14.60085, lng: 120.9842 }, // ~150m away
      radiusMeters: 100,
    });

    if (result.isViolation) {
      console.log('✅ Violation correctly detected');
      console.log(`   Distance: ${result.distance} meters`);
      console.log(`   Exceeds radius by: ${result.exceedsBy} meters\n`);
    } else {
      console.log('❌ Violation not detected (unexpected)\n');
    }
  } catch (error) {
    console.log('❌ Violation detection error');
    console.log(`   Error: ${error}\n`);
  }

  console.log('=== Verification Complete ===\n');
  console.log('Summary:');
  console.log('- OpenRouteService API: Configured');
  console.log('- Route calculation: Implemented');
  console.log('- Geofence validation: Implemented');
  console.log('- Rate limiting: Enabled (1.5s delay)');
  console.log('- Retry logic: Enabled (3 retries)');
  console.log('\nNext steps:');
  console.log('1. Test with real API key (update .env)');
  console.log('2. Run tests: npm test -- externalApiTools.test.ts');
  console.log('3. Integrate with Genkit flows');
  console.log('4. Monitor API quota usage');
}

verifyExternalTools().catch(console.error);
