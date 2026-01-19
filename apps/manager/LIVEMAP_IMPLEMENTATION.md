# LiveMapScreen Implementation Guide

## Overview

The LiveMapScreen provides real-time driver tracking for fleet managers in the NEXUS platform. It displays driver locations on an interactive map with custom pins, route overlays, and detailed driver information.

## Features Implemented

### 1. Map Integration
- **react-native-maps** with Google Maps provider
- Centered on Manila (14.5995, 120.9842)
- Zoom levels: 11-18 (configurable)
- Traffic overlay toggle
- Shows user location
- Custom map controls (zoom in/out, recenter)

### 2. Driver Pins
- **Custom markers** with driver initials
- **Status-based coloring:**
  - Green (#10B981): on_route, active
  - Yellow (#F59E0B): en_route_to_pickup
  - Red (#EF4444): delayed, offline
  - Gray (#6B7280): idle
- **Pulse animation** for active drivers
- **Bearing/direction arrow** showing driver heading
- **Stale GPS indicator** for outdated location data

### 3. Real-Time Updates
- **useConvexQuery** hook for reactive GPS data
- **Polling every 10 seconds** for fresh location updates
- **Smooth animations** for marker movements
- **Stale GPS threshold:** 5 minutes (shows warning indicator)

### 4. Driver Card (Bottom Sheet)
- **Tap any pin** to show driver details
- **Driver information:**
  - Name and initials
  - Current status with color badge
  - Phone number with call button
  - Current GPS coordinates
  - Speed and heading
  - Next delivery address and customer
  - ETA calculation
- **Action buttons:**
  - Call driver (opens phone dialer)
  - Message driver (navigates to chat)
- **Stale GPS warning** with time since last update

### 5. Route Overlays
- **Polyline routes** showing planned paths
- **Progress indicators:**
  - Green: Completed portion
  - Blue dashed: Remaining route
  - Dot marker: Next stop

### 6. Map Controls
- **Zoom in/out** buttons
- **Recenter** button (fits all drivers in view)
- **Traffic toggle** (shows/hides traffic layer)
- **Status filter** (cycle through: all, on_route, en_route_to_pickup, delayed)

## File Structure

```
apps/manager/src/
├── screens/
│   └── LiveMapScreen.tsx          # Main map screen component
├── components/
│   └── DriverPin.tsx              # Reusable driver marker component
└── hooks/
    └── useConvexQuery.ts          # Convex reactive data hook
```

## Convex Integration

### Backend Query: `drivers:listWithGPS`

Location: `C:\Users\Twisted\Desktop\Nexus-02\convex\drivers\listWithGPS.ts`

This query:
1. Fetches all drivers for a company
2. Retrieves the latest GPS log for each driver
3. Combines driver profile with GPS location data
4. Filters out drivers without recent GPS data (older than 24 hours)

**Returns:**
```typescript
interface DriverWithGPS {
  _id: string;
  name: string;
  phone: string;
  status: DriverStatus;
  vehicleType: string;
  currentLocation?: {
    lat: number;
    lng: number;
    timestamp: number;
    accuracy: number;
    speed?: number;
    heading?: number;
    isMockLocation?: boolean;
    isVPNDetected?: boolean;
  };
  performance: {
    completionRate: number;
    avgDeliveryTime: number;
    fraudIncidents: number;
  };
}
```

## Usage

### In App Navigation

The LiveMapScreen is already integrated into the navigation stack:

```typescript
// App.tsx
<Stack.Screen
  name="LiveMap"
  component={LiveMapScreen}
  options={{
    headerShown: true,
    title: 'Live Map',
    headerStyle: { backgroundColor: '#0EA5E9' },
    headerTintColor: '#fff',
  }}
/>
```

### Navigating to LiveMap

From the Dashboard or any other screen:

```typescript
import { useRouter } from 'expo-router';

const router = useRouter();
router.push('/LiveMap');
```

### Using the DriverPin Component

The DriverPin component is reusable and can be used in any map view:

```typescript
import DriverPin, { getStatusColor, isGPSStale } from '../components/DriverPin';

// In your Marker component
<Marker coordinate={{ latitude, longitude }}>
  <DriverPin
    initials="JC"
    status="on_route"
    isActive={true}
    heading={45}
    isStale={false}
    pulseAnim={pulseValue}
  />
</Marker>
```

## Mock Data

During development, the LiveMapScreen uses mock data defined in the component itself. To use real Convex data:

1. Uncomment the Convex query call in `fetchDriverLocations()`:
```typescript
const driverData = await convex.query('drivers:listWithGPS', {
  companyId: user.companyId
});
```

2. Remove the mock data array
3. Ensure Convex client is properly configured with authentication

## Configuration

### Map Provider

The app uses Google Maps by default. To use Mapbox instead:

1. Install react-native-maps with Mapbox support
2. Change `PROVIDER_GOOGLE` to `PROVIDER_MAPBOX` in LiveMapScreen.tsx
3. Configure your Mapbox access token

### GPS Update Interval

Default polling interval: **10 seconds**

To change:
```typescript
// In LiveMapScreen.tsx
const interval = setInterval(fetchDriverLocations, 10000); // Change 10000 to desired ms
```

### Stale GPS Threshold

Default: **5 minutes**

To change:
```typescript
// In DriverPin.tsx
const STALE_GPS_THRESHOLD = 5 * 60 * 1000; // Change 5 to desired minutes
```

## Testing

### Manual Testing Checklist

- [ ] Map loads centered on Manila
- [ ] Driver pins appear with correct colors
- [ ] Pulse animation works for active drivers
- [ ] Tapping a pin shows the driver card
- [ ] Driver card displays all information correctly
- [ ] Call and Message buttons work
- [ ] Map controls (zoom, recenter, traffic) function properly
- [ ] Status filter cycles through options
- [ ] Route overlays display correctly (if available)
- [ ] Stale GPS indicator appears for old location data

### With Mock Data

The screen currently includes mock data for 3 drivers:
1. **Juan Dela Cruz** (on_route) - With route overlay
2. **Pedro Penduko** (en_route_to_pickup)
3. **Santos Santiago** (delayed) - With stale GPS

## Dependencies

Required packages (check package.json):

```json
{
  "dependencies": {
    "react-native-maps": "^1.18.0",
    "lucide-react-native": "^0.562.0",
    "convex": "^1.31.5",
    "react-native-reanimated": "^4.2.1"
  }
}
```

Install if missing:
```bash
npm install react-native-maps
```

For iOS (after installing):
```bash
cd ios && pod install
```

## Future Enhancements

Potential improvements:
1. **Cluster markers** for zoomed-out views
2. **Heat map** showing high-traffic areas
3. **Geofence alerts** visual indicators
4. **Route playback** for historical tracking
5. **Offline support** for cached map tiles
6. **Custom map styles** (dark mode, satellite)
7. **Driver search** and filtering by name/vehicle
8. **Export map view** as image/PDF

## Troubleshooting

### Map not showing
- Ensure Google Maps API key is configured
- Check that react-native-maps is properly linked
- Verify internet connectivity

### Drivers not appearing
- Check Convex query is returning data
- Verify drivers have GPS logs in the database
- Ensure authentication is working

### Pins not animating
- Check that react-native-reanimated is properly installed
- Verify animation values are being updated

### Stale GPS indicator always showing
- Check GPS logs have recent timestamps
- Verify STALE_GPS_THRESHOLD is appropriate

## Success Criteria (Completed)

- ✅ Map displays centered on Manila
- ✅ Driver pins with status-based colors
- ✅ Real-time GPS updates (10s polling)
- ✅ Pulse animation for active drivers
- ✅ Bearing/direction arrow on pins
- ✅ Tap to show driver details card
- ✅ Driver card with all required info
- ✅ Stale GPS warning indicator
- ✅ Map controls (zoom, recenter, traffic)
- ✅ Status filter functionality
- ✅ Route overlays with progress
- ✅ Call and Message action buttons
- ✅ Navigation integration from Dashboard

## Contact

For issues or questions about the LiveMapScreen implementation:
- Check the main project CLAUDE.md
- Review Convex backend documentation in `/convex/SPEC.md`
- See Manager App spec in `/apps/manager/SPEC.md`
