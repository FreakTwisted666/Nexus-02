# OpenRouteService Integration Guide

## Overview

The NEXUS platform integrates with [OpenRouteService](https://openrouteservice.org/) to provide:
- Route distance and duration calculations
- Real-time traffic conditions
- GPS geofence validation
- Multi-stop route optimization

## API Configuration

### Environment Variables

Add to `.env` file:

```bash
# OpenRouteService API Key (Required)
# Get your free key at: https://openrouteservice.org/dev/#/signup
# Free tier: 2,000 requests/day
OPENROUTE_API_KEY=your-api-key-here
```

### Rate Limits

- **Free Tier**: 2,000 requests per day
- **Rate Limit**: ~40 requests per minute
- **Our Implementation**: Conservative 1.5s delay between requests
- **Retry Logic**: Exponential backoff (3 retries max)

## Available Tools

### 1. calculateRouteDistance

Calculates driving distance, duration, and route geometry between two GPS coordinates.

**Input:**
```typescript
{
  origin: { lat: number, lng: number },
  destination: { lat: number, lng: number },
  profile?: 'driving-car' | 'driving-hgv' | 'cycling-regular' | 'foot-walking'
}
```

**Output:**
```typescript
{
  success: boolean,
  distance?: number,      // kilometers
  duration?: number,      // minutes
  geometry?: [lng, lat][], // polyline
  error?: string
}
```

**Usage Example:**
```typescript
import { calculateRouteDistance } from './externalApiTools';

const result = await calculateRouteDistance({
  origin: { lat: 14.5995, lng: 120.9842 }, // Manila
  destination: { lat: 14.5654, lng: 121.0185 }, // Makati
  profile: 'driving-car',
});

if (result.success) {
  console.log(`Distance: ${result.distance} km`);
  console.log(`Duration: ${result.duration} minutes`);
}
```

### 2. checkGeofenceViolation

Validates if current GPS location is within allowed radius of target location.

**Input:**
```typescript
{
  targetLocation: { lat: number, lng: number },
  currentLocation: { lat: number, lng: number },
  radiusMeters?: number  // Default: 100
}
```

**Output:**
```typescript
{
  isViolation: boolean,
  distance: number,         // meters
  distanceMeters: number,   // alias
  targetRadius: number,     // meters
  exceedsBy?: number        // meters beyond radius
}
```

**Usage Example:**
```typescript
import { checkGeofenceViolation } from './externalApiTools';

const result = await checkGeofenceViolation({
  targetLocation: { lat: 14.5995, lng: 120.9842 }, // Delivery address
  currentLocation: { lat: 14.5990, lng: 120.9840 }, // Driver GPS
  radiusMeters: 100,
});

if (result.isViolation) {
  console.warn(`Driver is ${result.exceedsBy}m outside allowed radius`);
} else {
  console.log('Driver is at delivery location');
}
```

### 3. getTrafficConditions

Retrieves current traffic conditions along a route.

**Input:**
```typescript
{
  routeCoordinates: { lat: number, lng: number }[],
  profile?: 'driving-car' | 'driving-hgv'
}
```

**Output:**
```typescript
{
  success: boolean,
  trafficLevel?: 'low' | 'moderate' | 'heavy' | 'severe',
  congestionFactor?: number,  // 1.0 = free flow
  baseDuration?: number,      // minutes (free flow)
  currentDuration?: number,   // minutes (with traffic)
  delayMinutes?: number,
  error?: string
}
```

**Usage Example:**
```typescript
import { getTrafficConditions } from './externalApiTools';

const result = await getTrafficConditions({
  routeCoordinates: [
    { lat: 14.5995, lng: 120.9842 },
    { lat: 14.5900, lng: 120.9900 },
    { lat: 14.5654, lng: 121.0185 },
  ],
});

if (result.success) {
  console.log(`Traffic: ${result.trafficLevel}`);
  console.log(`Congestion factor: ${result.congestionFactor}x`);
  console.log(`Expected delay: ${result.delayMinutes} minutes`);
}
```

## Utility Functions

### batchCalculateRouteDistances

Calculate distances between multiple origins and destinations (useful for auto-dispatch).

```typescript
const origins = [
  { lat: 14.5995, lng: 120.9842 },
  { lat: 14.6000, lng: 120.9850 },
];
const destinations = [
  { lat: 14.5654, lng: 121.0185 },
];

const results = await batchCalculateRouteDistances(origins, destinations);
// Returns array of { originIndex, destinationIndex, result }
```

### validateRouteFeasibility

Check if a route can be completed within time constraints.

```typescript
const route = [
  { lat: 14.5995, lng: 120.9842 },
  { lat: 14.5654, lng: 121.0185 },
];

const result = await validateRouteFeasibility(route, 60); // 60 minutes max
// Returns { feasible: boolean, duration: number, estimatedDelay: number }
```

## Error Handling

All tools return structured error responses:

```typescript
// Invalid API Key
{
  success: false,
  error: 'Invalid OpenRouteService API key. Please check your credentials.'
}

// Quota Exceeded
{
  success: false,
  error: 'API quota exceeded. OpenRouteService free tier: 2,000 requests/day.'
}

// Network Timeout
{
  success: false,
  error: 'Request timeout. OpenRouteService may be temporarily unavailable.'
}

// Invalid Coordinates
{
  success: false,
  error: 'Invalid origin coordinates: 999, 999'
}
```

## Testing

Run the test suite:

```bash
cd ai
npm test -- externalApiTools.test.ts
```

## Best Practices

### 1. Caching

Cache route calculations to avoid repeated API calls:

```typescript
const cacheKey = `${origin.lat},${origin.lng}-${destination.lat},${destination.lng}`;
const cached = await cache.get(cacheKey);

if (cached) {
  return cached;
}

const result = await calculateRouteDistance({ origin, destination });
await cache.set(cacheKey, result, 3600); // Cache for 1 hour
```

### 2. Batch Requests

Use batch functions for multiple calculations:

```typescript
// ❌ Bad: Multiple API calls
for (const driver of drivers) {
  const distance = await calculateRouteDistance({
    origin: driver.location,
    destination: shipment.location,
  });
}

// ✅ Good: Single batch operation
const results = await batchCalculateRouteDistances(
  drivers.map(d => d.location),
  shipments.map(s => s.location)
);
```

### 3. Graceful Degradation

Fallback to Haversine distance if API fails:

```typescript
const result = await calculateRouteDistance({ origin, destination });

if (!result.success) {
  // Fallback to straight-line distance
  const distance = haversineDistance(
    origin.lat, origin.lng,
    destination.lat, destination.lng
  );
  // Estimate duration assuming 30 km/h average speed
  const estimatedDuration = (distance / 1000) / 30 * 60;

  return {
    distance: distance / 1000, // km
    duration: estimatedDuration, // minutes
    isApproximate: true,
  };
}
```

### 4. Rate Limit Awareness

The implementation includes built-in rate limiting (1.5s delay between requests). For high-volume operations:

```typescript
// Process in batches with delays
const batchSize = 10;
for (let i = 0; i < requests.length; i += batchSize) {
  const batch = requests.slice(i, i + batchSize);
  await Promise.all(batch.map(req => calculateRouteDistance(req)));

  // Wait before next batch
  if (i + batchSize < requests.length) {
    await delay(5000); // 5 seconds between batches
  }
}
```

## Philippines-Specific Considerations

### Traffic Patterns

- **Rush Hours**: 7-9 AM, 5-8 PM (heavy congestion)
- **Urban Areas**: Manila, Makati, Quezon City (severe traffic)
- **Provincial Roads**: Generally free-flowing

### GPS Accuracy

- **Urban Canyons**: High buildings may reduce GPS accuracy
- **Tunnels**: GPS signal lost (use dead reckoning)
- **Recommended Radius**: 100-150m for POD validation

### Route Profiles

- **driving-car**: Standard for most vehicles
- **driving-hgv**: For large trucks (height/weight restrictions)
- **foot-walking**: For last-meter delivery validation

## Cost Analysis

### Free Tier (2,000 requests/day)

**Estimated Daily Usage:**
- Auto-dispatch (10 drivers x 5 shipments) = 50 requests
- Route optimization = 20 requests
- POD validation (100 deliveries x 2 checks) = 200 requests
- Traffic updates (10 drivers x 8 checks/hour x 8 hours) = 640 requests

**Total: ~910 requests/day (45% of free tier)**

### Upgrade Threshold

If daily requests exceed 1,600 (80% of free tier), consider:
1. Implementing aggressive caching
2. Using batch operations
3. Upgrading to paid tier (~€0.001 per request)

## Troubleshooting

### Common Issues

**Issue: "Invalid API Key"**
- Solution: Verify `OPENROUTE_API_KEY` in `.env`
- Get new key at: https://openrouteservice.org/dev/#/signup

**Issue: "API quota exceeded"**
- Solution: Wait until daily reset (midnight UTC)
- Or upgrade to paid tier

**Issue: "No route found"**
- Solution: Coordinates may be in ocean/mountains
- Validate coordinates are on drivable roads

**Issue: Timeout errors**
- Solution: Check network connectivity
- Increase timeout in tool configuration

## References

- [OpenRouteService Documentation](https://openrouteservice.org/dev/#/api-docs/v2)
- [OpenRouteService API Reference](https://openrouteservice.org/dev/#/api-docs/v2/directions)
- [NEXUS AI Architecture](./ai/SPEC.md)

## Changelog

### Version 1.0.0 (2026-01-16)
- Initial implementation
- calculateRouteDistance tool
- checkGeofenceViolation tool
- getTrafficConditions tool
- Batch processing utilities
- Comprehensive error handling
- Test coverage
