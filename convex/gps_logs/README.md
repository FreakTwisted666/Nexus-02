# GPS Logs Module

Comprehensive GPS tracking and fraud detection system for the NEXUS Fleet Management Platform.

## Overview

The GPS logs module provides real-time driver tracking with advanced fraud detection capabilities, including:

- **Real-time GPS logging** from driver mobile apps
- **Teleportation detection** using speed analysis (200 km/h threshold)
- **Mock location detection** to prevent GPS spoofing
- **VPN detection** to prevent location fraud
- **Batch processing** for offline sync scenarios
- **Route history** for delivery verification

## Architecture

```
convex/gps_logs/
├── validation.ts           # GPS data validation utilities
├── haversine.ts            # Distance & speed calculations
├── logGPSPoint.ts          # Single GPS point mutation
├── batchLogGPSPoints.ts    # Batch GPS logging mutation
├── markMockLocation.ts     # Mock location flagging
├── markVPNDetected.ts      # VPN detection flagging
├── getByDriver.ts          # Query logs by driver
├── getByTimeRange.ts       # Query logs by time window
├── getLatest.ts            # Get most recent GPS point
└── getRouteHistory.ts      # Get GPS trail for route
```

## Features

### 1. GPS Validation

All GPS data is validated before storage:

- **Coordinate validation**: Lat (-90 to 90), Lng (-180 to 180)
- **Timestamp validation**: Within 5 minutes of current time
- **Accuracy validation**: Must be positive number
- **Optional fields**: Speed, heading, battery level

### 2. Teleportation Detection

Detects impossible GPS movement using the Haversine formula:

```typescript
// Calculates distance between two GPS points
const distance = haversineDistance(lat1, lng1, lat2, lng2);

// Calculates speed from distance and time
const speed = calculateSpeed(distance, timeDiff);

// Flags teleportation if speed > 200 km/h
const result = detectTeleportation(lat1, lng1, lat2, lng2, timeDiff, 200);
```

**Confidence Levels**:
- **HIGH**: Speed > 1000 km/h (5x threshold) - Impossible movement
- **MEDIUM**: Speed > 400 km/h (2x threshold) - Highly unlikely
- **LOW**: Below threshold - Normal movement

### 3. Fraud Detection

Multiple fraud detection mechanisms:

#### Teleportation Fraud
- Automatic detection on every GPS log
- Compares with previous GPS point
- Creates exception record when detected
- Updates driver's fraud incident count

#### Mock Location Fraud
- Detected by client-side checks
- Flags GPS log when mock location enabled
- Creates HIGH severity exception
- Prevents route completion

#### VPN Detection
- Detected on app startup
- Flags GPS log when VPN active
- Creates HIGH severity exception
- Blocks route start

## API Reference

### Mutations

#### `logGPSPoint`

Logs a single GPS point from the driver app.

**Args**:
```typescript
{
  lat: number;              // Latitude (-90 to 90)
  lng: number;              // Longitude (-180 to 180)
  timestamp: number;        // Unix timestamp in ms
  accuracy: number;         // Accuracy in meters
  speed?: number;           // Speed in m/s (optional)
  heading?: number;         // Heading 0-359° (optional)
  isMockLocation?: boolean; // Mock location flag
  isVPNDetected?: boolean;  // VPN detection flag
  batteryLevel?: number;    // Battery 0-100% (optional)
}
```

**Returns**:
```typescript
{
  success: boolean;
  gpsLogId: string;
  teleportationDetected: boolean;
  teleportationEvidence?: object;
}
```

**Example**:
```typescript
const result = await convex.mutation("gps_logs:logGPSPoint", {
  lat: 14.5995,
  lng: 120.9842,
  timestamp: Date.now(),
  accuracy: 10,
  speed: 5.5,
  heading: 90,
  batteryLevel: 85,
});
```

#### `batchLogGPSPoints`

Logs multiple GPS points in a single mutation.

**Args**:
```typescript
{
  logs: Array<{
    lat: number;
    lng: number;
    timestamp: number;
    accuracy: number;
    speed?: number;
    heading?: number;
    isMockLocation?: boolean;
    isVPNDetected?: boolean;
    batteryLevel?: number;
  }>;
}
```

**Returns**:
```typescript
{
  success: boolean;
  processed: number;
  teleportationIncidents: number;
  logs: Array<{
    gpsLogId: string;
    timestamp: number;
    teleportationDetected: boolean;
  }>;
}
```

**Example**:
```typescript
const result = await convex.mutation("gps_logs:batchLogGPSPoints", {
  logs: [
    {
      lat: 14.5995,
      lng: 120.9842,
      timestamp: Date.now() - 60000,
      accuracy: 10,
    },
    {
      lat: 14.6045,
      lng: 120.9892,
      timestamp: Date.now() - 30000,
      accuracy: 12,
    },
  ],
});
```

#### `markMockLocation`

Flags a GPS log as having a mock location.

**Args**:
```typescript
{
  gpsLogId: Id<"gps_logs">;
  detectedAt: number;
  deviceInfo?: {
    mockLocationEnabled?: boolean;
    developerModeEnabled?: boolean;
    allowMockLocation?: boolean;
  };
}
```

**Returns**:
```typescript
{
  success: boolean;
  exceptionId: string;
  message: string;
}
```

#### `markVPNDetected`

Flags a GPS log as having VPN detected.

**Args**:
```typescript
{
  gpsLogId: Id<"gps_logs">;
  detectedAt: number;
  vpnInfo?: {
    isActive: boolean;
    type?: string;
    serverLocation?: string;
    tunnelType?: string;
  };
}
```

**Returns**:
```typescript
{
  success: boolean;
  exceptionId: string;
  message: string;
}
```

### Queries

#### `getByDriver`

Retrieves GPS logs for a specific driver.

**Args**:
```typescript
{
  driverId: Id<"drivers">;
  limit?: number;  // Default: 50, Max: 1000
}
```

**Returns**: Array of GPS log objects

**Example**:
```typescript
const logs = await convex.query("gps_logs:getByDriver", {
  driverId: "1234567890abcdef",
  limit: 100,
});
```

#### `getByTimeRange`

Retrieves GPS logs within a time window.

**Args**:
```typescript
{
  driverId: Id<"drivers">;
  startTime: number;  // Start timestamp in ms
  endTime: number;    // End timestamp in ms
}
```

**Returns**: Array of GPS log objects filtered by time range

**Example**:
```typescript
const logs = await convex.query("gps_logs:getByTimeRange", {
  driverId: "1234567890abcdef",
  startTime: Date.now() - 60 * 60 * 1000, // 1 hour ago
  endTime: Date.now(),
});
```

#### `getLatest`

Retrieves the most recent GPS log for a driver.

**Args**:
```typescript
{
  driverId: Id<"drivers">;
}
```

**Returns**: Most recent GPS log or `null`

**Example**:
```typescript
const latest = await convex.query("gps_logs:getLatest", {
  driverId: "1234567890abcdef",
});
```

#### `getRouteHistory`

Retrieves GPS trail for a specific route.

**Args**:
```typescript
{
  routeId: Id<"routes">;
}
```

**Returns**:
```typescript
{
  routeId: Id<"routes">;
  driverId: Id<"drivers">;
  startTime: number;
  endTime: number;
  gpsLogs: Array<GPSLog>;
  totalPoints: number;
}
```

**Example**:
```typescript
const trail = await convex.query("gps_logs:getRouteHistory", {
  routeId: "1234567890abcdef",
});
```

## Security

### Authentication & Authorization

All mutations and queries require authentication:

- **Drivers**: Can only access their own GPS logs
- **Managers**: Can access GPS logs for drivers in their company
- **Admins**: Full access to all GPS logs in their company

### Data Validation

All GPS data is validated before storage:

1. **Coordinate validation**: Checks latitude and longitude ranges
2. **Timestamp validation**: Ensures timestamp is recent (< 5 minutes old)
3. **Accuracy validation**: Ensures accuracy is a positive number
4. **Optional field validation**: Validates speed, heading, battery if provided

### Fraud Prevention

The module includes multiple fraud detection mechanisms:

1. **Teleportation Detection**: Automatic on every GPS log
2. **Mock Location Detection**: Client-side flagging
3. **VPN Detection**: Blocks route start if detected
4. **Exception Creation**: Automatic exception records for all fraud incidents

## Performance

### Indexes

The module uses Convex indexes for optimal query performance:

- `by_driver_time`: (driverId, timestamp) - Primary index for driver queries
- `by_timestamp`: (timestamp) - For time-based queries

### Limits

- **Single mutation**: 1 GPS log
- **Batch mutation**: Up to 100 GPS logs
- **Query limit**: Up to 1000 GPS logs per query
- **Time range**: Maximum 30 days for time range queries

## Testing

### Unit Tests

```typescript
import { describe, it, expect } from "vitest";
import {
  validateCoordinates,
  validateTimestamp,
  haversineDistance,
  detectTeleportation,
} from "../gps_logs/validation";

describe("GPS Validation", () => {
  it("should validate coordinates", () => {
    expect(validateCoordinates(14.5995, 120.9842).isValid).toBe(true);
    expect(validateCoordinates(95, 120.9842).isValid).toBe(false);
  });

  it("should validate timestamps", () => {
    expect(validateTimestamp(Date.now()).isValid).toBe(true);
    expect(validateTimestamp(Date.now() - 10 * 60 * 1000).isValid).toBe(false);
  });
});

describe("Teleportation Detection", () => {
  it("should detect teleportation", () => {
    const result = detectTeleportation(
      14.5995, 120.9842,  // Manila
      15.5995, 125.9842,  // ~600km away
      60 * 1000           // 1 minute (impossible speed)
    );

    expect(result.isTeleportation).toBe(true);
    expect(result.speedKmh).toBeGreaterThan(200);
  });
});
```

## Integration

### Driver App Integration

```typescript
// In driver app GPS tracking service
import { ConvexHttpClient } from "convex/dev";

const convex = new ConvexHttpClient(CONVEX_URL);

async function logGPSPoint(location: Location) {
  const result = await convex.mutation("gps_logs:logGPSPoint", {
    lat: location.coords.latitude,
    lng: location.coords.longitude,
    timestamp: Date.now(),
    accuracy: location.coords.accuracy,
    speed: location.coords.speed,
    heading: location.coords.heading,
  });

  if (result.teleportationDetected) {
    // Alert fleet manager
    sendTeleportationAlert(result.teleportationEvidence);
  }
}
```

### Manager App Integration

```typescript
// In manager app live map
import { useQuery } from "convex/react";

function DriverMapMarker({ driverId }: { driverId: Id<"drivers"> }) {
  const { data: latestGPS } = useQuery("gps_logs:getLatest", { driverId });

  if (!latestGPS) return null;

  return (
    <Marker
      position={[latestGPS.coordinates.lat, latestGPS.coordinates.lng]}
      timestamp={latestGPS.timestamp}
    />
  );
}
```

## Error Handling

### Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `GPS validation failed` | Invalid coordinates or timestamp | Check GPS data before sending |
| `Unauthorized` | No authentication token | Ensure user is logged in |
| `Forbidden` | Accessing other driver's data | Only access own data (driver role) |
| `Driver not found` | Invalid driver ID | Verify driver exists |
| `Timestamp is too old` | GPS data > 5 minutes old | Use recent GPS data only |

## Best Practices

1. **Validate GPS data client-side** before sending to server
2. **Handle teleportation alerts** immediately in the UI
3. **Use batch logging** for offline sync scenarios
4. **Monitor fraud metrics** in manager dashboard
5. **Set appropriate GPS update intervals** (every 30-60 seconds)
6. **Handle poor accuracy** gracefully (warn user but still log)
7. **Create audit trails** for all GPS mutations

## Future Enhancements

- [ ] Geofence violation detection
- [ ] Route deviation analysis
- [ ] Speed anomaly detection (sudden stops/acceleration)
- [ ] GPS gap detection (missing data periods)
- [ ] Machine learning fraud detection
- [ ] Real-time GPS streaming via WebSockets
- [ ] Heat map generation for route density
