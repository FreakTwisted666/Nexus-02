# useGPSTracking Hook

## Overview

The `useGPSTracking` hook provides comprehensive GPS tracking functionality for the NEXUS Driver App, including:

- **Background location updates** every 30 seconds
- **Mock location detection** for fraud prevention
- **Offline queuing** with automatic sync on reconnect
- **Battery-aware tracking** (pauses/respects battery saver)
- **Network monitoring** for intelligent batch uploads
- **Convex integration** for real-time fleet management

## Installation

The hook requires the following dependencies (already included in `package.json`):

```json
{
  "expo-location": "~18.0.7",
  "expo-network": "~7.0.5",
  "@react-native-async-storage/async-storage": "2.1.0"
}
```

## Permissions

The hook requires the following permissions (configured in `app.json`):

### iOS
- `NSLocationWhenInUseUsageDescription` - Foreground location access
- `NSLocationAlwaysAndWhenInUseUsageDescription` - Background location access
- `UIBackgroundModes: ["location", "fetch"]` - Background location updates

### Android
- `ACCESS_COARSE_LOCATION` - Approximate location
- `ACCESS_FINE_LOCATION` - Precise location
- `ACCESS_BACKGROUND_LOCATION` - Background location access

## Usage

### Basic Usage

```typescript
import { useGPSTracking } from '@/hooks/useGPSTracking';
import { useConvex } from 'convex/react';

function MyComponent() {
  const convex = useConvex();
  const {
    isTracking,
    currentLocation,
    lastUpdateTime,
    error,
    startTracking,
    stopTracking,
    getLatestLocation,
    requestPermissions,
    isOnline,
    queueSize,
  } = useGPSTracking(convex, driverId);

  // ... component logic
}
```

### Advanced Usage with Route Management

```typescript
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useGPSTracking } from '@/hooks/useGPSTracking';
import { useConvex } from 'convex/react';

function RouteScreen({ driverId }: { driverId: string }) {
  const convex = useConvex();
  const [routeActive, setRouteActive] = useState(false);

  const gps = useGPSTracking(convex, driverId);

  // Start tracking when route begins
  const handleStartRoute = async () => {
    try {
      // Request permissions first
      const permission = await gps.requestPermissions();
      if (permission.status !== 'granted') {
        Alert.alert('Permission Required', 'Location access is required for route tracking');
        return;
      }

      // Start GPS tracking
      await gps.startTracking();
      setRouteActive(true);
    } catch (error) {
      Alert.alert('Error', `Failed to start tracking: ${error.message}`);
    }
  };

  // Stop tracking when route completes
  const handleCompleteRoute = async () => {
    try {
      await gps.stopTracking();
      setRouteActive(false);

      // Notify about any unsynced data
      if (gps.queueSize > 0) {
        Alert.alert(
          'Route Completed',
          `${gps.queueSize} GPS points will sync when connection is restored`
        );
      }
    } catch (error) {
      Alert.alert('Error', `Failed to stop tracking: ${error.message}`);
    }
  };

  return (
    // ... UI with tracking status and controls
  );
}
```

## API Reference

### Return Values

| Property | Type | Description |
|----------|------|-------------|
| `isTracking` | `boolean` | Whether GPS tracking is currently active |
| `currentLocation` | `GPSLocation \| null` | Latest GPS location data |
| `lastUpdateTime` | `number \| null` | Timestamp of last successful update |
| `error` | `string \| null` | Current error message, if any |
| `isOnline` | `boolean` | Network connectivity status |
| `queueSize` | `number` | Number of GPS points queued for offline sync |
| `startTracking()` | `Promise<void>` | Begin background GPS tracking |
| `stopTracking()` | `Promise<void>` | Stop GPS tracking and sync data |
| `getLatestLocation()` | `Promise<GPSLocation \| null>` | Get current location (one-time) |
| `requestPermissions()` | `Promise<LocationPermissionResponse>` | Request location permissions |

### GPSLocation Interface

```typescript
interface GPSLocation {
  latitude: number;        // Latitude in degrees
  longitude: number;       // Longitude in degrees
  accuracy: number;        // Accuracy in meters
  speed: number | null;    // Speed in m/s
  heading: number | null;  // Heading in degrees (0-359)
  altitude: number | null; // Altitude in meters
  timestamp: number;       // Unix timestamp in milliseconds
}
```

## Configuration Constants

The hook uses the following configuration constants (can be modified in the source):

```typescript
const GPS_UPDATE_INTERVAL_MS = 30000;        // 30 seconds between updates
const GPS_ACCURACY_THRESHOLD = 100;          // 100 meters accuracy threshold
const MAX_OFFLINE_QUEUE_SIZE = 100;          // Maximum cached GPS points
const OFFLINE_QUEUE_KEY = 'nexus_gps_queue'; // AsyncStorage key
const BATTERY_SAVER_CHECK_INTERVAL = 60000;  // Check battery every minute
```

## Features

### 1. Background Location Updates

The hook uses `expo-location` to receive background updates every 30 seconds (or when the device moves more than 10 meters). This ensures:

- Continuous tracking during deliveries
- Minimal battery drain with distance-based updates
- Reliable data even when app is backgrounded

### 2. Mock Location Detection

The hook automatically detects mock locations (GPS spoofing) and:

- Sets `isMockLocation: true` in GPS logs
- Displays error message to user
- Allows fraud detection backend to flag suspicious activity

### 3. Offline Queuing

When network is unavailable:

- GPS points are saved to AsyncStorage
- Queue automatically syncs when connectivity restored
- Maximum 100 points cached (prevents storage bloat)
- Batch uploads in groups of 50 for efficiency

### 4. Battery Optimization

The hook monitors battery status and:

- Checks for battery saver mode every minute
- Can reduce GPS accuracy when battery is low (extensible)
- Pauses tracking when route is stopped

### 5. Network Monitoring

The hook continuously monitors network status:

- Detects online/offline state changes
- Automatically syncs queued data when online
- Displays connectivity status to user

## Convex Integration

The hook integrates with Convex mutations:

### Single GPS Point

```typescript
await convex.mutation('gps_logs:log', {
  lat: 14.5995,
  lng: 120.9842,
  timestamp: Date.now(),
  accuracy: 10,
  speed: 5.5,
  heading: 90,
  isMockLocation: false,
  isVPNDetected: false,
  batteryLevel: 85,
});
```

### Batch GPS Points (Offline Sync)

```typescript
await convex.mutation('gps_logs:batchLog', {
  logs: [
    { lat: 14.5995, lng: 120.9842, timestamp: ..., accuracy: 10 },
    { lat: 14.6045, lng: 120.9892, timestamp: ..., accuracy: 12 },
    // ... up to 100 points
  ],
});
```

## Error Handling

The hook handles various error scenarios:

| Error | Handling |
|-------|----------|
| Permission denied | Shows error, blocks tracking start |
| Network unavailable | Queues GPS points for offline sync |
| GPS disabled | Shows error message |
| Mock location detected | Logs with flag, shows warning |
| Storage full | Trims queue to max size |

## Battery Considerations

To minimize battery impact:

1. **Distance-based updates**: Only updates when device moves >10m
2. **Configurable interval**: 30-second max interval between updates
3. **Pause when inactive**: Automatically stops tracking when route ends
4. **Battery saver aware**: Can reduce accuracy when battery is low

## Testing

### Manual Testing Checklist

- [ ] Grant foreground location permission
- [ ] Grant background location permission
- [ ] Start tracking and verify GPS updates
- [ ] Check location accuracy (should be <50m outdoors)
- [ ] Test with airplane mode (offline queuing)
- [ ] Restore connection and verify queue sync
- [ ] Test mock location (if available)
- [ ] Verify tracking indicator in status bar
- [ ] Check battery drain over 1 hour

### Unit Testing

```typescript
import { renderHook, act } from '@testing-library/react-hooks';
import { useGPSTracking } from './useGPSTracking';

describe('useGPSTracking', () => {
  it('should start tracking when startTracking is called', async () => {
    const { result } = renderHook(() => useGPSTracking(mockConvex, 'driver123'));

    await act(async () => {
      await result.current.startTracking();
    });

    expect(result.current.isTracking).toBe(true);
  });

  it('should queue GPS points when offline', async () => {
    // Test offline queuing logic
  });
});
```

## Troubleshooting

### GPS Not Updating

1. Check permissions are granted
2. Ensure location services are enabled in device settings
3. Test outdoors for better GPS accuracy
4. Check error state for specific issues

### Offline Queue Not Syncing

1. Verify network connectivity
2. Check Convex backend is accessible
3. Ensure Convex client is authenticated
4. Review AsyncStorage for queued data

### Battery Drain Excessive

1. Reduce `GPS_UPDATE_INTERVAL_MS`
2. Increase `distanceInterval` threshold
3. Add battery saver mode detection
4. Pause tracking when not in active route

## Security & Privacy

- **Encrypted storage**: GPS data stored locally until synced
- **Authenticated mutations**: All data sent with user authentication
- **Fraud detection**: Mock location flagged for review
- **Privacy compliance**: Only tracks during active routes

## Future Enhancements

Potential improvements:

1. **Geofencing**: Auto-detect delivery arrivals
2. **Predictive batching**: AI-powered upload optimization
3. **Battery-aware routing**: Adjust frequency based on battery level
4. **Telemetry dashboard**: Real-time tracking quality metrics
5. **WiFi positioning**: Fallback for indoor deliveries

## Related Documentation

- [Convex GPS Mutations](../../../../convex/gps_logs/README.md)
- [Driver App Spec](../../SPEC.md)
- [Fraud Detection Guide](../../../../docs/fraud-detection.md)

## License

Copyright (c) 2025 NEXUS Fleet Management Platform. All rights reserved.
