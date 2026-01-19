/**
 * NEXUS Fleet Management Platform
 *
 * Component: AIRecommendationCard
 *
 * Card displaying AI dispatch suggestions with reasoning.
 * Shows driver assignment, confidence, and batch operations.
 *
 * Features:
 * - Driver/driver assignment with photo
 * - Confidence score (0-100%)
 * - Estimated completion time
 * - Route details (distance, duration)
 * - AI reasoning
 * - Apply/Reject actions
 *
 * @module apps/manager/components/AIRecommendationCard
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import {
  Sparkles,
  User,
  MapPin,
  Clock,
  Route,
  CheckCircle2,
  XCircle,
  Info,
} from 'lucide-react-native';

interface DriverRecommendation {
  driverId: string;
  driverName: string;
  vehiclePlate: string;
  vehicleType: string;
  confidence: number; // 0-1
  reasoning: string;
  estimatedCompletion: string; // "2:30 PM"
  route: {
    distance: number; // meters
    duration: number; // seconds
    trafficDelay: number; // seconds
  };
}

interface AIRecommendationCardProps {
  /**
   * Shipment ID
   */
  shipmentId: string;

  /**
   * Shipment number
   */
  shipmentNumber: string;

  /**
   * Customer name
   */
  customerName: string;

  /**
   * Pickup address
   */
  pickupAddress: string;

  /**
   * Delivery address
   */
  deliveryAddress: string;

  /**
   * AI recommendations (ranked)
   */
  recommendations: DriverRecommendation[];

  /**
   * Top recommendation index
   */
  selectedIndex?: number;

  /**
   * On apply recommendation
   */
  onApply: (shipmentId: string, driverId: string) => void;

  /**
   * On reject all
   */
  onReject: (shipmentId: string) => void;

  /**
   * View details
   */
  onViewDetails?: (shipmentId: string) => void;

  /**
   * Loading state
   */
  isLoading?: boolean;

  /**
   * Error message if failed
   */
  error?: Error | null;

  /**
   * Show more details
   */
  expanded?: boolean;
}

/**
 * AIRecommendationCard Component
 *
 * Displays AI-generated dispatch recommendations with reasoning.
 * Shows multiple driver options ranked by confidence.
 *
 * @example
 * ```typescript
 * <AIRecommendationCard
 *   shipmentId="ship_123"
 *   shipmentNumber="SHP-001"
 *   customerName="Juan dela Cruz"
 *   pickupAddress="Warehouse A"
 *   deliveryAddress="123 Main St, Manila"
 *   recommendations={[...]}
 *   isLoading={false}
 *   onApply={handleApply}
 * />
 * ```
 */
export const AIRecommendationCard: React.FC<AIRecommendationCardProps> = ({
  shipmentId,
  shipmentNumber,
  customerName,
  pickupAddress,
  deliveryAddress,
  recommendations,
  selectedIndex = 0,
  isLoading = false,
  error = null,
  onApply,
  onReject,
  onViewDetails,
  expanded = true,
}) => {
  /**
   * Handle apply recommendation
   */
  const handleApplyRecommendation = (driverId: string) => {
    if (onApply) {
      onApply(shipmentId, driverId);
    }
  };

  /**
   * Handle reject
   */
  const handleReject = () => {
    if (onReject) {
      onReject(shipmentId);
    }
  };

  /**
   * Render single recommendation
   */
  const renderRecommendation = (
    rec: DriverRecommendation,
    index: number
  ) => {
    const isSelected = index === selectedIndex;
    const confidencePercent = Math.round(rec.confidence * 100);

    return (
      <TouchableOpacity
        key={rec.driverId}
        style={[
          styles.recommendation,
          isSelected && styles.recommendationSelected,
        ]}
        onPress={() => handleApplyRecommendation(rec.driverId)}
      >
        {/* Selection Indicator */}
        {isSelected && (
          <View style={styles.selectedIndicator}>
            <CheckCircle2 size={16} color="#10B981" />
          </View>
        )}

        {/* Driver Info */}
        <View style={styles.recHeader}>
          <View style={styles.driverInfo}>
            <View style={[styles.avatar, { backgroundColor: getAvatarColor(index) }]}>
              <Text style={styles.avatarText}>
                {rec.driverName
                  .split(' ')
                  .map(n => n[0])
                  .join('')
                  .toUpperCase()}
              </Text>
            </View>

            <View style={styles.nameSection}>
              <Text style={styles.driverName}>{rec.driverName}</Text>
              <Text style={styles.vehicle}>
                {rec.vehiclePlate} • {rec.vehicleType}
              </Text>
            </View>
          </View>

          {/* Confidence Badge */}
          <View style={[styles.confidenceBadge, {
            backgroundColor: getConfidenceColor(rec.confidence),
          }]}>
            <Sparkles size={12} color="white" />
            <Text style={styles.confidenceText}>{confidencePercent}%</Text>
          </View>
        </View>

        {/* Metrics */}
        <View style={styles.metrics}>
          <View style={styles.metric}>
            <MapPin size={14} color="#64748b" />
            <Text style={styles.metricText}>
              {(rec.route.distance / 1000).toFixed(1)} km
            </Text>
          </View>

          <View style={styles.metric}>
            <Clock size={14} color="#64748b" />
            <Text style={styles.metricText}>
              {Math.floor(rec.route.duration / 60)} min
            </Text>
          </View>

          {rec.route.trafficDelay > 0 && (
            <View style={styles.metric}>
              <Info size={14} color="#F59E0B" />
              <Text style={[styles.metricText, styles.delayText]}>
                +{Math.floor(rec.route.trafficDelay / 60)} min traffic
              </Text>
            </View>
          )}
        </View>

        {/* ETA */}
        <View style={styles.eta}>
          <Text style={styles.etaLabel}>Est. Completion:</Text>
          <Text style={styles.etaTime}>{rec.estimatedCompletion}</Text>
        </View>

        {/* Reasoning */}
        <View style={styles.reasoning}>
          <Text style={styles.reasoningText}>{rec.reasoning}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={styles.loadingText}>Analyzing dispatch options...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, styles.errorContainer]}>
        <XCircle size={32} color="#EF4444" />
        <Text style={styles.errorText}>Failed to load recommendations</Text>
        <Text style={styles.errorDetail}>{error.message}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={onReject}>
          <Text style={styles.retryText}>Dismiss</Text>
        </TouchableOpacity>
      </View>
    );
  }

  /**
   * Get avatar color by index
   */
  function getAvatarColor(index: number): string {
    const colors = [
      '#3B82F6', // Blue
      '#10B981', // Green
      '#F59E0B', // Amber
      '#8B5CF6', // Purple
      '#EC4899', // Pink
    ];
    return colors[index % colors.length];
  }

  /**
   * Get confidence color
   */
  function getConfidenceColor(confidence: number): string {
    if (confidence >= 0.9) return '#10B981'; // Green
    if (confidence >= 0.7) return '#F59E0B'; // Amber
    return '#EF4444'; // Red
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleSection}>
          <Sparkles size={20} color="#3B82F6" />
          <Text style={styles.title}>AI Recommendation</Text>
        </View>

        <Text style={styles.shipmentNumber}>{shipmentNumber}</Text>
      </View>

      {/* Route Summary */}
      <View style={styles.routeSummary}>
        <View style={styles.routePoint}>
          <MapPin size={14} color="#64748b" />
          <View style={styles.address}>
            <Text style={styles.addressLabel}>From:</Text>
            <Text style={styles.addressText}>{pickupAddress}</Text>
          </View>
        </View>

        <Route size={14} color="#3B82F6" />

        <View style={styles.routePoint}>
          <MapPin size={14} color="#64748b" />
          <View style={styles.address}>
            <Text style={styles.addressLabel}>To:</Text>
            <Text style={styles.addressText}>
              {deliveryAddress} ({customerName})
            </Text>
          </View>
        </View>
      </View>

      {/* Recommendations */}
      <Text style={styles.sectionTitle}>Recommended Drivers:</Text>

      <View style={styles.recommendations}>
        {recommendations.map((rec, index) => renderRecommendation(rec, index))}
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.rejectButton]}
          onPress={handleReject}
        >
          <XCircle size={18} color="white" />
          <Text style={styles.actionText}>Reject All</Text>
        </TouchableOpacity>

        {onViewDetails && (
          <TouchableOpacity
            style={[styles.actionButton, styles.detailsButton]}
            onPress={() => onViewDetails(shipmentId)}
          >
            <Info size={18} color="white" />
            <Text style={styles.actionText}>Full Details</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginVertical: 4,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 2,
    borderColor: '#3B82F6',
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },

  titleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
  },

  shipmentNumber: {
    fontSize: 12,
    color: '#64748b',
  },

  // Route Summary
  routeSummary: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },

  routePoint: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },

  address: {
    flex: 1,
  },

  addressLabel: {
    fontSize: 11,
    color: '#64748b',
    textTransform: 'uppercase',
    marginBottom: 2,
  },

  addressText: {
    fontSize: 13,
    color: '#334155',
  },

  // Section
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 8,
  },

  // Recommendations
  recommendations: {
    gap: 8,
    marginBottom: 12,
  },

  recommendation: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },

  recommendationSelected: {
    borderColor: '#3B82F6',
    backgroundColor: '#eff6ff',
  },

  selectedIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
  },

  recHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },

  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },

  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },

  avatarText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '700',
  },

  nameSection: {
    gap: 2,
  },

  driverName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },

  vehicle: {
    fontSize: 12,
    color: '#64748b',
  },

  confidenceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },

  confidenceText: {
    color: 'white',
    fontSize: 11,
    fontWeight: '700',
  },

  metrics: {
    flexDirection: 'row',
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
    color: '#475569',
  },

  delayText: {
    color: '#B45309',
  },

  eta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: 8,
    borderRadius: 6,
    marginTop: 8,
  },

  etaLabel: {
    fontSize: 11,
    color: '#64748b',
  },

  etaTime: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e293b',
  },

  reasoning: {
    backgroundColor: '#ffffff',
    padding: 8,
    borderRadius: 6,
    marginTop: 8,
  },

  reasoningText: {
    fontSize: 12,
    color: '#475569',
    fontStyle: 'italic',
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

  rejectButton: {
    backgroundColor: '#EF4444',
  },

  detailsButton: {
    backgroundColor: '#3B82F6',
  },

  actionText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
  },
  // Loading & Error States
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
    gap: 12,
  },

  loadingText: {
    color: '#64748b',
    fontSize: 14,
  },

  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
    gap: 8,
    borderColor: '#EF4444',
  },

  errorText: {
    color: '#EF4444',
    fontSize: 16,
    fontWeight: '700',
  },

  errorDetail: {
    color: '#64748b',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 8,
  },

  retryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
  },

  retryText: {
    color: '#475569',
    fontWeight: '600',
    fontSize: 13,
  },
});

export default AIRecommendationCard;
