/**
 * NEXUS Fleet Management Platform
 *
 * Component: DeliveryCard
 *
 * Displays the next stop/delivery information for the active route.
 * Shows ETA, customer info, and package details.
 *
 * Features:
 * - Customer name and address
 * - ETA countdown
 * - Package details (weight, dimensions)
 * - Special instructions
 * - One-tap call/contact
 * - Swipe to access actions
 *
 * @module apps/driver/components/DeliveryCard
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
} from 'react-native';
import {
  MapPin,
  Package,
  Clock,
  Phone,
  Navigation,
  Box,
  Ruler,
  Weight,
} from 'lucide-react-native';

interface DeliveryCardProps {
  /**
   * Customer name
   */
  customerName: string;

  /**
   * Delivery address
   */
  address: string;

  /**
   * Package details
   */
  packageInfo: {
    description: string;
    weight: number; // kg
    dimensions?: {
      length: number; // cm
      width: number;
      height: number;
    };
  };

  /**
   * Special delivery instructions
   */
  instructions?: string;

  /**
   * ETA in seconds
   */
  eta?: number;

  /**
   * Distance to delivery (meters)
   */
  distance?: number;

  /**
   * Customer phone
   */
  customerPhone?: string;

  /**
   * Shipment number
   */
  shipmentNumber: string;

  /**
   * Primary action (navigate)
   */
  onNavigate?: () => void;

  /**
   * Secondary action (call)
   */
  onCall?: () => void;

  /**
   * On swipe to complete
   */
  onSwipeComplete?: () => void;

  /**
   * True if at delivery location
   */
  atLocation?: boolean;
}

/**
 * DeliveryCard Component
 *
 * Shows the next delivery in the driver's route with key info.
 * Swiping up triggers POD capture.
 *
 * @example
 * ```typescript
 * <DeliveryCard
 *   customerName="Juan dela Cruz"
 *   address="123 Main St, Manila"
 *   packageInfo={{ description: "Electronics", weight: 2.5 }}
 *   eta={1800} // 30 minutes
 *   distance={3500} // 3.5 km
 *   shipmentNumber="SHP-001"
 *   onNavigate={handleNavigate}
 *   onCall={handleCall}
 *   onSwipeComplete={handlePOD}
 *   atLocation={false}
 * />
 * ```
 */
export const DeliveryCard: React.FC<DeliveryCardProps> = ({
  customerName,
  address,
  packageInfo,
  instructions,
  eta,
  distance,
  customerPhone,
  shipmentNumber,
  onNavigate,
  onCall,
  onSwipeComplete,
  atLocation = false,
}) => {
  /**
   * Format time from seconds
   */
  const formatTime = (seconds: number): string => {
    if (!seconds || seconds < 0) return 'Unknown';

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) {
      return `${minutes} min`;
    }

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  };

  /**
   * Format distance
   */
  const formatDistance = (meters: number): string => {
    if (!meters) return 'Unknown';

    if (meters < 1000) {
      return `${meters.toFixed(0)}m`;
    }

    const km = meters / 1000;
    return `${km.toFixed(1)} km`;
  };

  /**
   * Handle call button
   */
  const handleCall = () => {
    if (customerPhone && onCall) {
      onCall();
      Linking.openURL(`tel:${customerPhone}`);
    }
  };

  return (
    <View style={[styles.container, atLocation && styles.containerAtLocation]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <MapPin size={20} color={atLocation ? '#10B981' : '#3B82F6'} />
          <Text style={[styles.shipmentNumber, atLocation && styles.shipmentNumberAtLocation]}>
            {shipmentNumber}
          </Text>
        </View>

        <Text style={styles.eta}>
          {eta !== undefined && `ETA: ${formatTime(eta)}`}
          {distance !== undefined && ` • ${formatDistance(distance)} away`}
        </Text>
      </View>

      {/* Customer Info */}
      <View style={styles.customerSection}>
        <Text style={styles.customerName}>{customerName}</Text>
        <Text style={styles.address}>{address}</Text>
      </View>

      {/* Package Info */}
      <View style={styles.packageSection}>
        <View style={styles.packageRow}>
          <Package size={16} color="#64748b" />
          <Text style={styles.packageDescription}>{packageInfo.description}</Text>
        </View>

        {packageInfo.dimensions && (
          <View style={styles.packageRow}>
            <Ruler size={16} color="#64748b" />
            <Text style={styles.packageDetails}>
              L: {packageInfo.dimensions.lenght}cm W: {packageInfo.width}cm H:{' '}
              {packageInfo.height}cm
            </Text>
          </View>
        )}

        <View style={styles.packageRow}>
          <Weight size={16} color="#64748b" />
          <Text style={styles.packageDetails}>{packageInfo.weight} kg</Text>
        </View>
      </View>

      {/* Instructions */}
      {instructions && (
        <View style={styles.instructions}>
          <Text style={styles.instructionsTitle}>Special Instructions:</Text>
          <Text style={styles.instructionsText}>{instructions}</Text>
        </View>
      )}

      {/* Actions */}
      <View style={styles.actions}>
        {onNavigate && (
          <TouchableOpacity
            style={[styles.actionButton, styles.navigateButton]}
            onPress={onNavigate}
          >
            <Navigation size={18} color="white" />
            <Text style={styles.actionText}>Navigate</Text>
          </TouchableOpacity>
        )}

        {customerPhone && (
          <TouchableOpacity
            style={[styles.actionButton, styles.callButton]}
            onPress={handleCall}
          >
            <Phone size={18} color="white" />
            <Text style={styles.actionText}>Call</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Swipe hint */}
      {onSwipeComplete && (
        <View style={styles.swipeHint}>
          <Text style={styles.swipeText}>
            {atLocation ? 'Swipe up to capture POD' : 'Swipe when at location'}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 2,
    borderColor: 'transparent',
  },

  containerAtLocation: {
    borderColor: '#10B981', // Green when at location
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  shipmentNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },

  shipmentNumberAtLocation: {
    color: '#10B981', // Green when at location
  },

  eta: {
    fontSize: 12,
    color: '#64748b',
  },

  // Customer Section
  customerSection: {
    marginBottom: 12,
  },

  customerName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },

  address: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
  },

  // Package Section
  packageSection: {
    gap: 8,
    marginBottom: 12,
  },

  packageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  packageDescription: {
    fontSize: 14,
    color: '#1e293b',
  },

  packageDetails: {
    fontSize: 12,
    color: '#64748b',
  },

  // Instructions
  instructions: {
    backgroundColor: '#f1f5f9',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },

  instructionsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 4,
  },

  instructionsText: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 16,
  },

  // Actions
  actions: {
    flexDirection: 'row',
    gap: 8,
  },

  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: 8,
  },

  navigateButton: {
    backgroundColor: '#3B82F6', // Nexus Blue
  },

  callButton: {
    backgroundColor: '#10B981', // Green
  },

  actionText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
  },

  // Swipe Hint
  swipeHint: {
    alignItems: 'center',
    paddingVertical: 8,
  },

  swipeText: {
    fontSize: 11,
    color: '#94a3b8',
    fontStyle: 'italic',
  },
});

export default DeliveryCard;
