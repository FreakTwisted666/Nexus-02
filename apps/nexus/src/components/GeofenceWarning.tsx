/**
 * NEXUS Driver App - Geofence Warning Component
 *
 * Displays a visual warning when the driver is outside the delivery geofence (>100m).
 * Shows distance, bearing, and direction to the target location.
 *
 * @module src/components/GeofenceWarning
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { AlertTriangle, Navigation, ArrowRight } from 'lucide-react-native';
import { calculateDistance, calculateBearing, formatDistance } from '../utils/locationUtils';

export interface GeofenceWarningProps {
  /** Current GPS coordinates */
  currentLocation: { lat: number; lng: number } | null;
  /** Target delivery coordinates */
  targetLocation: { lat: number; lng: number };
  /** Geofence radius in meters (default: 100) */
  geofenceRadius?: number;
  /** Called when user taps "Proceed Anyway" */
  onProceedAnyway?: () => void;
  /** Called when user taps "Go to Location" */
  onGoToLocation?: () => void;
}

/**
 * Get compass direction from bearing in degrees
 */
function getCardinalDirection(bearing: number): string {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(bearing / 45) % 8;
  return directions[index];
}

/**
 * Geofence Warning Component
 *
 * Shows a prominent warning card when driver is outside delivery geofence
 * with distance, direction, and action buttons.
 */
export function GeofenceWarning({
  currentLocation,
  targetLocation,
  geofenceRadius = 100,
  onProceedAnyway,
  onGoToLocation,
}: GeofenceWarningProps) {
  // Don't render if no current location
  if (!currentLocation) {
    return null;
  }

  // Calculate distance and bearing
  const distance = calculateDistance(
    currentLocation.lat,
    currentLocation.lng,
    targetLocation.lat,
    targetLocation.lng
  );

  // Only show warning if outside geofence
  if (distance <= geofenceRadius) {
    return null;
  }

  const bearing = calculateBearing(
    currentLocation.lat,
    currentLocation.lng,
    targetLocation.lat,
    targetLocation.lng
  );

  const direction = getCardinalDirection(bearing);
  const distanceText = formatDistance(distance);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <AlertTriangle size={24} color="#EF4444" />
        <Text style={styles.headerTitle}>Outside Delivery Zone</Text>
      </View>

      {/* Distance Info */}
      <View style={styles.infoSection}>
        <View style={styles.distanceRow}>
          <Text style={styles.distanceLabel}>You are</Text>
          <Text style={styles.distanceValue}>{distanceText}</Text>
          <Text style={styles.distanceLabel}>away from delivery location</Text>
        </View>

        <View style={styles.directionRow}>
          <Navigation size={16} color="#64748b" />
          <Text style={styles.directionText}>
            Head {direction} ({Math.round(bearing)}°)
          </Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={styles.proceedButton}
          onPress={onProceedAnyway}
          activeOpacity={0.7}
        >
          <Text style={styles.proceedButtonText}>Proceed Anyway</Text>
          <ArrowRight size={16} color="#64748b" />
        </TouchableOpacity>

        {onGoToLocation && (
          <TouchableOpacity
            style={styles.navigateButton}
            onPress={onGoToLocation}
            activeOpacity={0.7}
          >
            <Navigation size={16} color="#0EA5E9" />
            <Text style={styles.navigateButtonText}>Open Navigation</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Warning Note */}
      <View style={styles.warningNote}>
        <Text style={styles.warningNoteText}>
          Proceeding outside the delivery zone may affect delivery verification and
          could trigger a fraud alert.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FEF2F2',
    borderWidth: 2,
    borderColor: '#FCA5A5',
    borderRadius: 24,
    padding: 20,
    marginVertical: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#DC2626',
    marginLeft: 12,
  },
  infoSection: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  distanceLabel: {
    fontSize: 14,
    color: '#64748b',
    marginRight: 4,
  },
  distanceValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#DC2626',
    marginHorizontal: 4,
  },
  directionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  directionText: {
    fontSize: 14,
    color: '#64748b',
    marginLeft: 8,
  },
  actionsContainer: {
    gap: 12,
    marginBottom: 12,
  },
  proceedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  proceedButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#64748b',
    marginRight: 8,
  },
  navigateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0EA5E9',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  navigateButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
    marginLeft: 8,
  },
  warningNote: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 12,
  },
  warningNoteText: {
    fontSize: 12,
    color: '#991B1B',
    lineHeight: 18,
  },
});
