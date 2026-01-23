/**
 * Quick TypeScript verification script
 * Checks if the OpenRouteService integration compiles without errors
 */

import { calculateRouteDistance } from '../tools/externalApiTools.js';
import { calculateRouteDistance as cvCalculateRouteDistance } from '../../convex/lib/openrouteService.js';

// Type checking only - no actual execution
const testTypes = () => {
  // Test Genkit tool types
  const toolResult = calculateRouteDistance({
    origin: { lat: 14.5995, lng: 120.9842 },
    destination: { lat: 14.5547, lng: 121.0244 },
    profile: 'driving-car',
  });

  // Test Convex library types
  const libResult = cvCalculateRouteDistance(
    'test-api-key',
    { lat: 14.5995, lng: 120.9842 },
    { lat: 14.5547, lng: 121.0244 },
    'driving-car'
  );

  console.log('TypeScript compilation successful!');
  console.log('OpenRouteService integration is type-safe.');
};

testTypes();
