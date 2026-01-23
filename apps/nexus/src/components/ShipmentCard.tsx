/**
 * NEXUS Fleet Management Platform
 *
 * Component: ShipmentCard
 *
 * Swipeable card for managing shipments in the list.
 * Shows status, priority, AI assignment info.
 *
 * Features:
 * - Swipe to assign/reject
 * - Priority badge (High/Medium/Low)
 * - Status indicator
 * - AI confidence score
 * - Customer info
 * - One-tap details
 *
 * @module apps/manager/components/ShipmentCard
 */

import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import {
  Swipeable,
  GestureHandlerRootView,
  SwipeableMethods,
} from 'react-native-gesture-handler';
import {
  Package,
  MapPin,
  Clock,
  AlertCircle,
  Sparkles,
  ChevronRight,
  User,
  Calendar,
  Trash2,
  UserPlus,
} from 'lucide-react-native';

export type ShipmentStatus =
  | 'pending'
  | 'assigned'
  | 'in_transit'
  | 'delivered'
  | 'failed';

export type Priority = 'high' | 'medium' | 'low';

interface ShipmentCardProps {
  /**
   * Shipment ID
   */
  id: string;

  /**
   * Shipment number (e.g., SHP-001)
   */
  shipmentNumber: string;

  /**
   * Customer name
   */
  customerName: string;

  /**
   * Delivery address
   */
  address: string;

  /**
   * Status
   */
  status: ShipmentStatus;

  /**
   * Priority level
   */
  priority: Priority;

  /**
   * Time window
   */
  timeWindow: {
    start: string; // "09:00 AM"
    end: string; // "11:00 AM"
  };

  /**
   * Package description
   */
  packageDescription: string;

  /**
   * Weight (kg)
   */
  weight: number;

  /**
   * If AI assigned
   */
  assignedByAI?: boolean;

  /**
   * AI confidence score (0-1)
   */
  aiConfidence?: number;

  /**
   * Assigned driver (if any)
   */
  driverName?: string;

  /**
   * On press
   */
  onPress?: () => void;

  /**
   * On swipe left (delete/reject)
   */
  onSwipeLeft?: () => void;

  /**
   * On swipe right (assign)
   */
  onSwipeRight?: () => void;

  /**
   * Show swipe actions
   */
  showActions?: boolean;
}

/**
 * ShipmentCard Component
 *
 * Swipeable card for shipment management.
 * Left swipe = delete/reject, Right swipe = assign driver.
 *
 * @example
 * ```typescript
 * <ShipmentCard
 *   id="ship_123"
 *   shipmentNumber="SHP-001"
 *   customerName="Juan dela Cruz"
 *   address="123 Main St, Manila"
 *   status="pending"
 *   priority="high"
 *   timeWindow={{ start: "09:00 AM", end: "11:00 AM" }}
 *   packageDescription="Electronics"
 *   weight={2.5}
 *   assignedByAI={true}
 *   aiConfidence={0.92}
 *   onPress={handlePress}
 *   onSwipeLeft={handleDelete}
 *   onSwipeRight={handleAssign}
 *   showActions={true}
 * />
 * ```
 */
export const ShipmentCard: React.FC<ShipmentCardProps> = React.memo(
  ({
    id,
    shipmentNumber,
    customerName,
    address,
    status,
    priority,
    timeWindow,
    packageDescription,
    weight,
    assignedByAI = false,
    aiConfidence,
    driverName,
    onPress,
    onSwipeLeft,
    onSwipeRight,
    showActions = true,
  }) => {
    const swipeableRef = useRef<SwipeableMethods>(null);

    /**
     * Close swipe actions
     */
    const closeSwipe = () => {
      swipeableRef.current?.close();
    };

    /**
     * Get status color
     */
    const getStatusColor = (): string => {
      switch (status) {
        case 'pending':
          return '#F59E0B'; // Amber
        case 'assigned':
          return '#3B82F6'; // Blue
        case 'in_transit':
          return '#10B981'; // Green
        case 'delivered':
          return '#6B7280'; // Gray
        case 'failed':
          return '#EF4444'; // Red
        default:
          return '#6B7280';
      }
    };

    /**
     * Get status icon
     */
    const getStatusIcon = () => {
      switch (status) {
        case 'pending':
          return <Clock size={16} color={getStatusColor()} />;
        case 'in_transit':
          return <MapPin size={16} color={getStatusColor()} />;
        case 'delivered':
          return <Package size={16} color={getStatusColor()} />;
        case 'failed':
          return <AlertCircle size={16} color={getStatusColor()} />;
        default:
          return <Clock size={16} color={getStatusColor()} />;
      }
    };

    /**
     * Priority badge
     */
    const renderPriorityBadge = () => {
      const colors = {
        high: '#EF4444', // Red
        medium: '#F59E0B', // Amber
        low: '#10B981', // Green
      };

      return (
        <View style={[styles.priorityBadge, { backgroundColor: colors[priority] }]}>
          <Text style={styles.priorityText}>{priority.toUpperCase()}</Text>
        </View>
      );
    };

    /**
     * AI badge
     */
    const renderAIBadge = () => {
      if (!assignedByAI) return null;

      return (
        <View style={styles.aiBadge}>
          <Sparkles size={12} color="#3B82F6" />
          <Text style={styles.aiText}>
            AI {Math.round((aiConfidence ?? 0) * 100)}%
          </Text>
        </View>
      );
    };

    /**
     * Left swipe action (delete/reject)
     */
    const renderLeftActions = () => {
      if (!onSwipeLeft || !showActions) return null;

      return (
        <View style={styles.swipeActionLeft}>
          <TouchableOpacity
            style={styles.swipeButtonLeft}
            onPress={() => {
              onSwipeLeft();
              closeSwipe();
            }}
          >
            <Trash2 size={20} color="white" />
            <Text style={styles.swipeText}>Reject</Text>
          </TouchableOpacity>
        </View>
      );
    };

    /**
     * Right swipe action (assign)
     */
    const renderRightActions = () => {
      if (!onSwipeRight || !showActions) return null;

      return (
        <View style={styles.swipeActionRight}>
          <TouchableOpacity
            style={styles.swipeButtonRight}
            onPress={() => {
              onSwipeRight();
              closeSwipe();
            }}
          >
            <UserPlus size={20} color="white" />
            <Text style={styles.swipeText}>Assign</Text>
          </TouchableOpacity>
        </View>
      );
    };

    /**
     * Driver assignment info
     */
    const renderDriverInfo = () => {
      if (!driverName) return null;

      return (
        <View style={styles.driverInfo}>
          <User size={14} color="#64748b" />
          <Text style={styles.driverText}>{driverName}</Text>
        </View>
      );
    };

    return (
      <GestureHandlerRootView>
        <Swipeable
          ref={swipeableRef}
          renderLeftActions={renderLeftActions}
          renderRightActions={renderRightActions}
        >
          <TouchableOpacity
            style={styles.container}
            onPress={onPress}
            activeOpacity={0.7}
          >
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                {getStatusIcon()}
                <Text style={[styles.statusText, { color: getStatusColor() }]}>
                  {status.replace('_', ' ').toUpperCase()}
                </Text>
              </View>

              {renderPriorityBadge()}
            </View>

              {renderAIBadge()}

            {/* Content */}
            <View style={styles.content}>
              <View style={styles.row}>
                <Text style={styles.shipmentNumber}>{shipmentNumber}</Text>
                <View style={styles.timeWindow}>
                  <Calendar size={14} color="#64748b" />
                  <Text style={styles.timeText}>
                    {timeWindow.start} - {timeWindow.end}
                  </Text>
                </View>
              </View>

              <Text style={styles.customer}>{customerName}</Text>
              <Text style={styles.address}>{address}</Text>

              <View style={styles.package}>
                <Text style={styles.packageText}>
                  {packageDescription} • {weight} kg
                </Text>
              </View>

              {renderDriverInfo()}
            </View>

            {/* Chevron */}
            <ChevronRight size={20} color="#94a3b8" />
          </TouchableOpacity>
        </Swipeable>
      </GestureHandlerRootView>
    );
  },
  (prevProps, nextProps) => {
    return (
      prevProps.id === nextProps.id &&
      prevProps.status === nextProps.status &&
      prevProps.priority === nextProps.priority &&
      prevProps.driverName === nextProps.driverName
    );
  }
);

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginVertical: 4,
    marginHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },

  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },

  priorityText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '700',
  },

  aiBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#eff6ff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },

  aiText: {
    fontSize: 11,
    color: '#3B82F6',
    fontWeight: '600',
  },

  // Content
  content: {
    flex: 1,
    gap: 4,
  },

  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  shipmentNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
  },

  timeWindow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  timeText: {
    fontSize: 12,
    color: '#64748b',
  },

  customer: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
  },

  address: {
    fontSize: 13,
    color: '#64748b',
  },

  package: {
    marginTop: 8,
  },

  packageText: {
    fontSize: 12,
    color: '#64748b',
  },

  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },

  driverText: {
    fontSize: 13,
    color: '#334155',
  },

  // Swipe Actions
  swipeActionLeft: {
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingRight: 20,
  },

  swipeActionRight: {
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingLeft: 20,
  },

  swipeButtonLeft: {
    backgroundColor: '#dc2626',
    padding: 16,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  swipeButtonRight: {
    backgroundColor: '#059669',
    padding: 16,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  swipeText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
  },
});

export default ShipmentCard;
