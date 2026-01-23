/**
 * NEXUS Fleet Management Platform
 *
 * Component: ExceptionCard
 *
 * Card component for displaying exception/alert items.
 * Shows severity, description, and resolution actions.
 *
 * Features:
 * - Severity badge (Critical/High/Medium/Low)
 * - Exception type indicator
 * - Expandable details
 * - Resolve action
 * - AI confidence score
 * - Related links (driver, shipment)
 *
 * @module apps/manager/components/ExceptionCard
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import {
  AlertTriangle,
  Info,
  AlertOctagon,
  MapPin,
  Truck,
  User,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  Clock,
  Package,
} from 'lucide-react-native';

export type ExceptionSeverity = 'critical' | 'high' | 'medium' | 'low';
export type ExceptionType = 'fraud' | 'geofence' | 'delay' | 'system' | 'maintenance';

interface ExceptionCardProps {
  /**
   * Exception ID
   */
  id: string;

  /**
   * Exception type
   */
  type: ExceptionType;

  /**
   * Severity level
   */
  severity: ExceptionSeverity;

  /**
   * Exception description
   */
  description: string;

  /**
   * Timestamp
   */
  timestamp: number;

  /**
   * Related driver name (if applicable)
   */
  driverName?: string;

  /**
   * Driver ID
   */
  driverId?: string;

  /**
   * Shipment number (if applicable)
   */
  shipmentNumber?: string;

  /**
   * AI confidence score
   */
  aiConfidence?: number;

  /**
   * Evidence (GPS logs count, etc.)
   */
  evidenceCount?: number;

  /**
   * Is resolved
   */
  resolved: boolean;

  /**
   * On resolve
   */
  onResolve?: (id: string) => void;

  /**
   * On view details
   */
  onPress?: (id: string) => void;

  /**
   * On dismiss
   */
  onDismiss?: () => void;
}

/**
 * ExceptionCard Component
 *
 * Displays exception with severity coding and resolution actions.
 * Expands to show details.
 *
 * @example
 * ```typescript
 * <ExceptionCard
 *   id="exc_123"
 *   type="fraud"
 *   severity="critical"
 *   description="GPS spoofing detected"
 *   timestamp={Date.now()}
 *   driverName="Juan dela Cruz"
 *   driverId="driver_123"
 *   aiConfidence={0.95}
 *   evidenceCount={5}
 *   resolved={false}
 *   onResolve={handleResolve}
 *   onPress={handleViewDetails}
 * />
 * ```
 */
export const ExceptionCard: React.FC<ExceptionCardProps> = ({
  id,
  type,
  severity,
  description,
  timestamp,
  driverName,
  driverId,
  shipmentNumber,
  aiConfidence,
  evidenceCount,
  resolved = false,
  onResolve,
  onPress,
  onDismiss,
}) => {
  const [expanded, setExpanded] = useState(false);

  /**
   * Get severity color
   */
  const getSeverityColor = (): string => {
    switch (severity) {
      case 'critical':
        return '#EF4444'; // Red
      case 'high':
        return '#F97316'; // Orange-Red
      case 'medium':
        return '#F59E0B'; // Amber
      case 'low':
        return '#FBBF24'; // Yellow
      default:
        return '#6B7280'; // Gray
    }
  };

  /**
   * Get exception icon
   */
  const getExceptionIcon = () => {
    switch (type) {
      case 'fraud':
        return <AlertOctagon size={20} color={getSeverityColor()} />;
      case 'geofence':
        return <MapPin size={20} color={getSeverityColor()} />;
      case 'delay':
        return <Clock size={20} color={getSeverityColor()} />;
      case 'maintenance':
        return <Truck size={20} color={getSeverityColor()} />;
      default:
        return <AlertTriangle size={20} color={getSeverityColor()} />;
    }
  };

  /**
   * Format timestamp
   */
  const formatTime = (ms: number): string => {
    const date = new Date(ms);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString();
  };

  /**
   * Handle resolve
   */
  const handleResolve = () => {
    if (onResolve) {
      onResolve(id);
    }
  };

  /**
   * Evidence badge
   */
  const renderEvidenceBadge = () => {
    if (!evidenceCount || evidenceCount === 0) return null;

    return (
      <View style={styles.evidenceBadge}>
        <Info size={12} color="#64748b" />
        <Text style={styles.evidenceText}>{evidenceCount} items</Text>
      </View>
    );
  };

  /**
   * AI Confidence
   */
  const renderAIConfidence = () => {
    if (aiConfidence === undefined) return null;

    return (
      <View style={styles.aiBadge}>
        <Text style={styles.aiText}>
          AI: {Math.round(aiConfidence * 100)}% confidence
        </Text>
      </View>
    );
  };

  return (
    <View style={[styles.container, resolved && styles.resolvedContainer]}>
      {/* Header */}
      <TouchableOpacity
        style={styles.header}
        onPress={() => {
          setExpanded(!expanded);
          onPress?.(id);
        }}
        activeOpacity={0.7}
      >
        <View style={styles.headerLeft}>
          {getExceptionIcon()}

          <View style={styles.titleSection}>
            <View style={styles.titleRow}>
              <Text style={[styles.type, { color: getSeverityColor() }]}>
                {type.replace('_', ' ').toUpperCase()}
              </Text>
              {renderEvidenceBadge()}
            </View>

            <Text style={styles.description} numberOfLines={expanded ? undefined : 2}>
              {description}
            </Text>
          </View>
        </View>

        <ChevronDown
          size={20}
          color="#64748b"
          style={[styles.chevron, expanded && styles.chevronRotated]}
        />
      </TouchableOpacity>

      {/* Expanded Details */}
      {expanded && (
        <View style={styles.details}>
          {/* Driver Info */}
          {driverName && driverId && (
            <View style={styles.detailRow}>
              <User size={16} color="#64748b" />
              <Text style={styles.detailText}>
                Driver: {driverName} ({driverId})
              </Text>
            </View>
          )}

          {/* Shipment */}
          {shipmentNumber && (
            <View style={styles.detailRow}>
              <Package size={16} color="#64748b" />
              <Text style={styles.detailText}>Shipment: {shipmentNumber}</Text>
            </View>
          )}

          {/* AI Info */}
          {renderAIConfidence()}

          {/* Timestamp */}
          <View style={styles.detailRow}>
            <Clock size={16} color="#64748b" />
            <Text style={styles.detailText}>{formatTime(timestamp)}</Text>
          </View>

          {/* Actions */}
          {!resolved && onResolve && (
            <TouchableOpacity
              style={styles.resolveButton}
              onPress={handleResolve}
            >
              <CheckCircle2 size={18} color="white" />
              <Text style={styles.resolveText}>Mark Resolved</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Resolved Badge */}
      {resolved && (
        <View style={styles.resolvedBadge}>
          <CheckCircle2 size={16} color="#10B981" />
          <Text style={styles.resolvedText}>Resolved</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginVertical: 4,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444', // Default red
  },

  resolvedContainer: {
    backgroundColor: '#f1f5f9',
    opacity: 0.7,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    flex: 1,
  },

  titleSection: {
    flex: 1,
  },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },

  type: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },

  description: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 20,
  },

  chevron: {
    marginTop: 4,
  },

  chevronRotated: {
    transform: [{ rotate: '180deg' }],
  },

  details: {
    marginTop: 12,
    gap: 8,
  },

  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  detailText: {
    fontSize: 13,
    color: '#475569',
  },

  evidenceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },

  evidenceText: {
    fontSize: 11,
    color: '#64748b',
  },

  aiBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },

  aiText: {
    fontSize: 11,
    color: '#3B82F6',
    fontWeight: '600',
  },

  resolveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#10B981',
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 8,
  },

  resolveText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
  },

  resolvedBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'white',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },

  resolvedText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#10B981',
  },
});

export default ExceptionCard;
