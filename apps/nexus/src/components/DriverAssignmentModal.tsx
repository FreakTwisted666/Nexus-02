/**
 * NEXUS Manager App - Driver Assignment Modal
 *
 * Purpose:
 * Displays available drivers for shipment assignment.
 * Triggered by long-press on shipment card in ShipmentListScreen.
 *
 * Features:
 * - Shows active drivers with status indicators
 * - Displays driver performance metrics
 * - Visual feedback for selection
 * - Loading state while fetching drivers
 */

import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import {
  User,
  MapPin,
  CheckCircle,
  Clock,
  Package,
  X,
} from 'lucide-react-native';
import { useQuery } from 'convex/react';
import type { Id } from '../../../../convex/_generated/dataModel';
import { api } from '../../../../convex/_generated/api';

// ============================================================================
// Types
// ============================================================================

export interface Driver {
  _id: Id<'drivers'>;
  name: string;
  phone: string;
  status: 'active' | 'on_route' | 'en_route_to_pickup' | 'delayed' | 'offline' | 'idle';
  currentLocation?: {
    lat: number;
    lng: number;
    timestamp: number;
  };
  performanceMetrics: {
    completionRate: number;
    avgDeliveryTime: number;
    fraudIncidents: number;
  };
}

export interface Shipment {
  id: string;
  trackingNumber: string;
  customerName: string;
  address: string;
}

interface DriverAssignmentModalProps {
  visible: boolean;
  onClose: () => void;
  shipment: Shipment | null;
  companyId: Id<'companies'> | null;
  onAssign: (driverId: Id<'drivers'>, driverName: string) => void;
  isLoading?: boolean;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Returns hex color for driver status (not to be confused with delivery status colors)
 * Used for driver assignment modal styling
 */
function getDriverStatusColor(status: Driver['status']): string {
  switch (status) {
    case 'active':
      return '#10B981'; // emerald-500
    case 'on_route':
      return '#3B82F6'; // blue-500
    case 'en_route_to_pickup':
      return '#8B5CF6'; // violet-500
    case 'delayed':
      return '#F59E0B'; // amber-500
    case 'offline':
      return '#94A3B8'; // slate-400
    case 'idle':
      return '#64748B'; // slate-500
    default:
      return '#94A3B8';
  }
}

function getDriverStatusLabel(status: Driver['status']): string {
  switch (status) {
    case 'active':
      return 'Available';
    case 'on_route':
      return 'On Route';
    case 'en_route_to_pickup':
      return 'En Route';
    case 'delayed':
      return 'Delayed';
    case 'offline':
      return 'Offline';
    case 'idle':
      return 'Idle';
    default:
      return 'Unknown';
  }
}

// ============================================================================
// Driver Select Card Component
// ============================================================================

interface DriverSelectCardProps {
  driver: Driver;
  onPress: () => void;
  disabled?: boolean;
}

function DriverSelectCard({ driver, onPress, disabled }: DriverSelectCardProps) {
  const statusColor = getDriverStatusColor(driver.status);
  const statusLabel = getDriverStatusLabel(driver.status);
  const isAvailable = driver.status === 'active';

  return (
    <TouchableOpacity
      style={[styles.driverCard, !isAvailable && styles.driverCardDisabled]}
      onPress={onPress}
      disabled={disabled || !isAvailable}
      activeOpacity={0.7}
    >
      <View style={styles.driverCardHeader}>
        <View style={styles.driverInfo}>
          <View style={[styles.avatarContainer, { backgroundColor: `${statusColor}20` }]}>
            <User size={20} color={statusColor} strokeWidth={2.5} />
          </View>
          <View style={styles.driverDetails}>
            <Text style={styles.driverName}>{driver.name}</Text>
            <View style={styles.statusContainer}>
              <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
              <Text style={[styles.statusText, { color: statusColor }]}>
                {statusLabel}
              </Text>
            </View>
          </View>
        </View>
        {isAvailable && (
          <View style={styles.assignIndicator}>
            <CheckCircle size={24} color="#0EA5E9" strokeWidth={2.5} />
          </View>
        )}
      </View>

      {/* Performance Metrics */}
      <View style={styles.metricsRow}>
        <View style={styles.metric}>
          <Package size={14} color="#64748B" strokeWidth={2} />
          <Text style={styles.metricText}>
            {Math.round(driver.performanceMetrics.completionRate * 100)}% complete
          </Text>
        </View>
        <View style={styles.metric}>
          <Clock size={14} color="#64748B" strokeWidth={2} />
          <Text style={styles.metricText}>
            {Math.round(driver.performanceMetrics.avgDeliveryTime)}min avg
          </Text>
        </View>
        {driver.performanceMetrics.fraudIncidents > 0 && (
          <View style={styles.metric}>
            <Text style={[styles.metricText, styles.fraudMetric]}>
              {driver.performanceMetrics.fraudIncidents} alerts
            </Text>
          </View>
        )}
      </View>

      {/* Location info */}
      {driver.currentLocation && (
        <View style={styles.locationRow}>
          <MapPin size={12} color="#94A3B8" strokeWidth={2} />
          <Text style={styles.locationText}>
            Last update: {Math.round((Date.now() - driver.currentLocation.timestamp) / 60000)}m ago
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

// ============================================================================
// Main Modal Component
// ============================================================================

export default function DriverAssignmentModal({
  visible,
  onClose,
  shipment,
  companyId,
  onAssign,
  isLoading = false,
}: DriverAssignmentModalProps) {
  // Fetch active drivers with GPS data
  const drivers = useQuery(
    api.drivers.listWithGPS,
    companyId ? { companyId, status: 'active' } : 'skip'
  );

  const [assigning, setAssigning] = useState(false);

  const handleAssign = async (driverId: Id<'drivers'>, driverName: string) => {
    setAssigning(true);
    try {
      await onAssign(driverId, driverName);
      onClose();
    } finally {
      setAssigning(false);
    }
  };

  const availableDrivers = drivers?.filter((d) => d.status === 'active') || [];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={styles.headerLeft}>
              <Text style={styles.modalTitle}>Assign to Driver</Text>
              {shipment && (
                <Text style={styles.modalSubtitle}>
                  {shipment.trackingNumber} • {shipment.customerName}
                </Text>
              )}
            </View>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <X size={24} color="#64748B" strokeWidth={2} />
            </TouchableOpacity>
          </View>

          {/* Drivers List */}
          <View style={styles.listContainer}>
            {isLoading || drivers === undefined ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#0EA5E9" />
                <Text style={styles.loadingText}>Loading drivers...</Text>
              </View>
            ) : availableDrivers.length === 0 ? (
              <View style={styles.emptyContainer}>
                <User size={48} color="#CBD5E1" strokeWidth={2} />
                <Text style={styles.emptyTitle}>No Available Drivers</Text>
                <Text style={styles.emptyText}>
                  All drivers are currently on route or offline.
                </Text>
              </View>
            ) : (
              <FlatList
                data={availableDrivers}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => (
                  <DriverSelectCard
                    driver={item}
                    onPress={() => handleAssign(item._id, item.name)}
                    disabled={assigning}
                  />
                )}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={true}
              />
            )}
          </View>

          {/* Footer hint */}
          {availableDrivers.length > 0 && (
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Only active drivers can be assigned
              </Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },

  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    minHeight: 300,
  },

  // Header
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },

  headerLeft: {
    flex: 1,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
  },

  modalSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },

  closeButton: {
    padding: 8,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
  },

  // List
  listContainer: {
    flex: 1,
  },

  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },

  // Driver Card
  driverCard: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },

  driverCardDisabled: {
    opacity: 0.6,
    backgroundColor: '#F8FAFC',
  },

  driverCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },

  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  driverDetails: {
    flex: 1,
  },

  driverName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
  },

  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },

  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },

  assignIndicator: {
    padding: 4,
  },

  // Metrics
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 8,
  },

  metric: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  metricText: {
    fontSize: 12,
    color: '#64748B',
  },

  fraudMetric: {
    color: '#EF4444',
    fontWeight: '500',
  },

  // Location
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  locationText: {
    fontSize: 11,
    color: '#94A3B8',
  },

  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },

  loadingText: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 12,
  },

  // Empty
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 32,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    marginTop: 16,
  },

  emptyText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 18,
  },

  // Footer
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },

  footerText: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
});
