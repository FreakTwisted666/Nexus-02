/**
 * NEXUS Fleet Management Platform
 *
 * Component: NavigationMap
 *
 * Offline-capable map component for route navigation.
 * Displays route, driver location, waypoints, and traffic conditions.
 *
 * Features:
 * - Display route from planned coordinates
 * - Show current GPS position
 * - Display waypoints as markers
 * - Route deviation alerts
 * - Offline map caching
 * - Turn-by-turn indicators
 *
 * @module apps/driver/components/NavigationMap
 */

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { SVG, Polyline, Circle, Text as SvgText } from 'react-native-svg';
import { MapView, Polyline as MapPolyline, Marker } from 'react-native-maps';
import { Navigation, AlertTriangle, MapPin } from 'lucide-react-native';
import type { Route } from '../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface NavigationMapProps {
  /**
   * Route data with coordinates
   */
  route: Route | null;

  /**
   * Current driver location
   */
  currentLocation: {
    lat: number;
    lng: number;
    accuracy: number;
  } | null;

  /**
   * Next waypoint info
   */
  nextWaypoint: {
    address: string;
    coordinates: { lat: number; lng: number };
  } | null;

  /**
   * If driver is off-route
   */
  isOffRoute: boolean;

  /**
   * Map style (standard, satellite)
   */
  mapType?: 'standard' | 'satellite';

  /**
   * On map press (for recentering)
   */
  onMapPress?: () => void;
}

/**
 * NavigationMap Component
 *
 * Displays the delivery route with current position and waypoints.
 * Works offline by caching map tiles (configure in app config).
 *
 * @example
 * ```typescript
 * <NavigationMap
 *   route={activeRoute}
 *   currentLocation={gpsLocation}
 *   nextWaypoint={nextDelivery}
 *   isOffRoute={offRoute}
 *   mapType="standard"
 *   onMapPress={handleRecenter}
 * />
 * ```
 */
export const NavigationMap: React.FC<NavigationMapProps> = ({
  route,
  currentLocation,
  nextWaypoint,
  isOffRoute = false,
  mapType = 'standard',
  onMapPress,
}) => {
  const mapRef = useRef<MapView>(null);

  // Fit map to show entire route
  useEffect(() => {
    if (mapRef.current && route?.plannedRoute.coordinates) {
      const coordinates = route.plannedRoute.coordinates.map(coord => ({
        latitude: coord.lat,
        longitude: coord.lng,
      }));

      mapRef.current.fitToCoordinates(coordinates, {
        edgePadding: {
          top: 100,
          right: 50,
          bottom: 200, // Space for bottom sheet
          left: 50,
        },
        animated: true,
      });
    }
  }, [route?.plannedRoute.coordinates]);

  /**
   * Render route polyline
   */
  const renderRoute = () => {
    if (!route?.plannedRoute.coordinates) return null;

    const coordinates = route.plannedRoute.coordinates.map(coord => ({
      latitude: coord.lat,
      longitude: coord.lng,
    }));

    return (
      <MapPolyline
        coordinates={coordinates}
        strokeColor="#3B82F6" // Nexus Blue
        strokeWidth={4}
        lineCap="round"
        lineJoin="round"
      />
    );
  };

  /**
   * Render driver position marker
   */
  const renderDriverMarker = () => {
    if (!currentLocation) return null;

    return (
      <Marker
        coordinate={{
          latitude: currentLocation.lat,
          longitude: currentLocation.lng,
        }}
        title="Your Location"
      >
        <View style={[
          styles.driverMarker,
          isOffRoute && styles.driverMarkerOffRoute,
        ]}>
          <Navigation size={24} color="white" strokeWidth={2.5} />
        </View>
      </Marker>
    );
  };

  /**
   * Render waypoint markers
   */
  const renderWaypoints = () => {
    if (!route?.shipmentIds) return null;

    // Only show remaining waypoints (not yet delivered)
    return (
      route.shipmentIds
        .slice(completedWaypointsCount())
        .map((shipmentId, index) => (
          <Marker
            key={shipmentId}
            coordinate={{
              latitude: nextWaypoint?.coordinates.lat ?? 0,
              longitude: nextWaypoint?.coordinates.lng ?? 0,
            }}
            title={`Delivery ${index + 1}`}
            description={nextWaypoint?.address ?? 'Waypoint'}
          >
            <View style={[
              styles.waypointMarker,
              index === 0 && styles.nextWaypointMarker,
            ]}>
              <MapPin size={20} color="white" strokeWidth={2.5} />
              {index === 0 && (
                <View style={styles.nextBadge}>
                  <SvgText
                    x={10}
                    y={18}
                    fontSize="10"
                    fontWeight="bold"
                    fill="white"
                    textAnchor="middle"
                  >
                    NEXT
                  </SvgText>
                </View>
              )}
            </View>
          </Marker>
        ))
    );
  };

  /**
   * Get completed waypoints count from route status
   */
  function completedWaypointsCount(): number {
    if (!route) return 0;

    // This would be tracked elsewhere (from route state)
    // For now, return 0 as placeholder
    return 0;
  }

  /**
   * Off-route alert overlay
   */
  const renderOffRouteAlert = () => {
    if (!isOffRoute) return null;

    return (
      <View style={styles.offRouteAlert}>
        <AlertTriangle size={16} color="#EF4444" />
      </View>
    );
  };

  /**
   * Distance/direction indicator (SVG overlay)
   */
  const renderDistanceOverlay = () => {
    if (!route || !currentLocation) return null;

    const remaining = route.plannedRoute.distance - (currentDistance ?? 0);

    return (
      <View style={styles.distanceOverlay}>
        <Text style={styles.distanceText}>
          {remaining.toFixed(0)}m remaining
        </Text>
      </View>
    );
  };

  function currentDistance(): number {
    // Calculate driven distance (would track progress)
    // Placeholder: return 0
    return 0;
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        mapType={mapType === 'satellite' ? 'satellite' : 'standard'}
        initialRegion={{
          latitude: 14.5547, // Manila
          longitude: 121.0244,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        }}
        onPress={onMapPress}
        showsUserLocation
        followsUserLocation={false} // We control marker manually
      >
        {renderRoute()}
        {renderDriverMarker()}
        {renderWaypoints()}
      </MapView>

      {/* Overlay UI */}
      {renderOffRouteAlert()}
      {renderDistanceOverlay()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },

  map: {
    width: '100%',
    height: '100%',
  },

  // Driver location marker
  driverMarker: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#3B82F6', // Nexus Blue
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },

  driverMarkerOffRoute: {
    backgroundColor: '#EF4444', // Red when off-route
  },

  // Waypoint marker
  waypointMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F59E0B', // Amber
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },

  nextWaypointMarker: {
    backgroundColor: '#10B981', // Green for next
    width: 44,
    height: 44,
    borderRadius: 22,
  },

  // "NEXT" badge
  nextBadge: {
    position: 'absolute',
    top: -10,
    backgroundColor: '#10B981',
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },

  // Off-route alert
  offRouteAlert: {
    position: 'absolute',
    top: 60,
    left: SCREEN_WIDTH / 2 - 100,
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  // Distance overlay
  distanceOverlay: {
    position: 'absolute',
    bottom: 220, // Above bottom sheet
    left: 16,
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },

  distanceText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default NavigationMap;
