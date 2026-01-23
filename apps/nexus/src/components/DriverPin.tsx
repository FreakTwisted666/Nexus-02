/**
 * NEXUS Fleet Management Platform
 *
 * Component: DriverPin
 *
 * Custom map marker for driver locations with:
 * - Status-based coloring (Green/Yellow/Red)
 * - Pulse animation for active drivers
 * - Bearing/direction arrow
 * - Driver initials
 * - Stale GPS indicator
 *
 * Used on the LiveMapScreen to display driver locations.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Animated } from 'react-native';
import { AlertCircle } from 'lucide-react-native';

// ============================================================================
// Types
// ============================================================================

type DriverStatus = 'on_route' | 'en_route_to_pickup' | 'delayed' | 'offline' | 'active' | 'idle';

interface DriverPinProps {
  /**
   * Driver initials (e.g., "JC" for Juan Cruz)
   */
  initials: string;

  /**
   * Driver status determines marker color
   */
  status: DriverStatus;

  /**
   * True if driver is actively moving (triggers pulse animation)
   */
  isActive?: boolean;

  /**
   * GPS heading in degrees (0-360) for direction arrow
   */
  heading?: number;

  /**
   * True if GPS data is stale (>5 minutes old)
   */
  isStale?: boolean;

  /**
   * Pulse animation value from Animated.Value
   */
  pulseAnim?: Animated.AnimatedInterpolation<number> | Animated.Value;
}

// ============================================================================
// Constants
// ============================================================================

const STALE_GPS_THRESHOLD = 5 * 60 * 1000; // 5 minutes

const STATUS_COLORS: Record<DriverStatus, string> = {
  on_route: '#10B981', // Green
  active: '#10B981', // Green
  en_route_to_pickup: '#F59E0B', // Yellow/Orange
  delayed: '#EF4444', // Red
  offline: '#EF4444', // Red
  idle: '#6B7280', // Gray
};

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get the color for a driver status
 */
export function getStatusColor(status: DriverStatus): string {
  return STATUS_COLORS[status] || '#6B7280';
}

/**
 * Check if GPS data is stale based on timestamp
 */
export function isGPSStale(timestamp: number): boolean {
  return Date.now() - timestamp > STALE_GPS_THRESHOLD;
}

// ============================================================================
// Component
// ============================================================================

/**
 * DriverPin Component
 *
 * Displays a custom map marker with:
 * - Circular badge with driver initials
 * - Status-based color coding
 * - Pulse animation for active drivers
 * - Direction arrow showing heading
 * - Stale GPS warning indicator
 *
 * Performance: Memoized to prevent unnecessary re-renders on map updates
 *
 * @example
 * ```typescript
 * <Marker coordinate={{ latitude, longitude }}>
 *   <DriverPin
 *     initials="JC"
 *     status="on_route"
 *     isActive={true}
 *     heading={45}
 *     pulseAnim={pulseValue}
 *   />
 * </Marker>
 * ```
 */
export const DriverPin: React.FC<DriverPinProps> = React.memo(
  ({ initials, status, isActive = false, heading, isStale = false, pulseAnim }) => {
    const statusColor = React.useMemo(() => getStatusColor(status), [status]);
    const shouldPulse = React.useMemo(
      () => isActive && !isStale && pulseAnim !== undefined,
      [isActive, isStale, pulseAnim]
    );

    return (
      <View style={styles.markerContainer}>
        {/* Pulse effect for active drivers */}
        {shouldPulse && (
          <Animated.View
            style={[
              styles.pulseRing,
              {
                borderColor: statusColor,
                transform: [{ scale: pulseAnim }],
              },
            ]}
          />
        )}

        {/* Main marker */}
        <View style={[styles.marker, { backgroundColor: statusColor }]}>
          {/* Bearing/Direction Arrow */}
          {heading !== undefined && heading > 0 && (
            <View
              style={[
                styles.bearingIndicator,
                { transform: [{ rotate: `${heading - 45}deg` }] },
              ]}
            >
              <View style={styles.bearingArrow} />
            </View>
          )}

          {/* Driver Initials */}
          <Text style={styles.markerText}>{initials}</Text>
        </View>

        {/* Stale GPS Indicator */}
        {isStale && (
          <View style={styles.staleIndicator}>
            <AlertCircle size={12} color="#EF4444" />
          </View>
        )}
      </View>
    );
  },
  (prevProps, nextProps) => {
    // Custom comparison for optimized re-rendering
    return (
      prevProps.initials === nextProps.initials &&
      prevProps.status === nextProps.status &&
      prevProps.isActive === nextProps.isActive &&
      prevProps.heading === nextProps.heading &&
      prevProps.isStale === nextProps.isStale &&
      prevProps.pulseAnim === nextProps.pulseAnim
    );
  }
);

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  markerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Pulse animation ring
  pulseRing: {
    position: 'absolute',
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    backgroundColor: 'transparent',
  },

  // Main marker circle
  marker: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 10,
  },

  // Driver initials text
  markerText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  // Bearing arrow indicator (top-right corner)
  bearingIndicator: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Triangle arrow shape
  bearingArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderLeftColor: 'transparent',
    borderRightWidth: 6,
    borderRightColor: 'transparent',
    borderTopWidth: 10,
    borderTopColor: 'white',
  },

  // Stale GPS warning badge (bottom)
  staleIndicator: {
    position: 'absolute',
    bottom: -2,
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
});

export default DriverPin;
