/**
 * NEXUS Fleet Management Platform
 *
 * Screen: Exception Center
 *
 * The fraud alerts inbox for fleet managers providing:
 * - List of all exceptions sorted by severity
 * - Filter and search functionality
 * - Exception detail view with GPS trail
 * - Status updates and resolution actions
 * - Driver contact and map navigation
 *
 * Features:
 * - Real-time data via Convex subscriptions
 * - Pull-to-refresh for manual updates
 * - Severity-based color coding
 * - Filter by severity, status, and type
 * - Search by driver name
 * - Quick actions (resolve, contact, view on map)
 */

import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  TextInput,
  Modal,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Linking from 'expo-linking';
import { useMutation } from 'convex/react';
import type { Id } from '../../../../convex/_generated/dataModel';
import { api } from '../../../../convex/_generated/api';
import {
  AlertTriangle,
  Shield,
  MapPin,
  Phone,
  MessageSquare,
  CheckCircle,
  XCircle,
  Search,
  Filter,
  ChevronDown,
  Clock,
  User,
  Truck,
  Navigation as NavigationIcon,
  X,
  AlertCircle,
} from 'lucide-react-native';

// ============================================================================
// Types
// ============================================================================

interface Exception {
  _id: string;
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'open' | 'investigating' | 'resolved' | 'dismissed';
  description: string;
  createdAt: number;
  resolved: boolean;
  driver?: {
    _id: string;
    name: string;
    phone: string;
    vehiclePlate?: string;
  };
  evidence?: {
    gpsLogIds?: string[];
    metadata?: {
      speed?: number;
      distance?: number;
      violationType?: string;
    };
  };
}

interface FilterState {
  severity: string | null;
  status: string | null;
  type: string | null;
}

// ============================================================================
// Constants
// ============================================================================

const SEVERITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };
const SEVERITY_COLORS = {
  critical: 'bg-danger',
  high: 'bg-warning',
  medium: 'bg-warning/70',
  low: 'bg-secondary/70',
};

const SEVERITY_LABELS = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

const EXCEPTION_TYPE_ICONS: Record<string, React.ElementType> = {
  teleportation: AlertTriangle,
  vpn: Shield,
  geofence: MapPin,
  mock_location: AlertCircle,
  delivery_failed: XCircle,
  route_deviation: NavigationIcon,
  vehicle_issue: Truck,
};

const EXCEPTION_TYPE_LABELS: Record<string, string> = {
  teleportation: 'Teleportation',
  vpn: 'VPN Detected',
  geofence: 'Geofence Violation',
  mock_location: 'Mock Location',
  delivery_failed: 'Delivery Failed',
  route_deviation: 'Route Deviation',
  vehicle_issue: 'Vehicle Issue',
};

// ============================================================================
// Mock Data (will be replaced with Convex queries)
// ============================================================================

const mockExceptions: Exception[] = [
  {
    _id: 'exc_1',
    type: 'teleportation',
    severity: 'critical',
    status: 'open',
    description: 'Driver moved 5km in 30 seconds (speed: 600 km/h)',
    createdAt: Date.now() - 120000, // 2 minutes ago
    resolved: false,
    driver: {
      _id: 'driver_1',
      name: 'Juan dela Cruz',
      phone: '+639171234567',
      vehiclePlate: 'ABC-1234',
    },
    evidence: {
      metadata: { speed: 600, distance: 5000 },
    },
  },
  {
    _id: 'exc_2',
    type: 'vpn',
    severity: 'high',
    status: 'investigating',
    description: 'VPN detected during route start',
    createdAt: Date.now() - 900000, // 15 minutes ago
    resolved: false,
    driver: {
      _id: 'driver_2',
      name: 'Maria Santos',
      phone: '+639187654321',
      vehiclePlate: 'DEF-5678',
    },
  },
  {
    _id: 'exc_3',
    type: 'geofence',
    severity: 'medium',
    status: 'open',
    description: 'POD submitted 150m from delivery location',
    createdAt: Date.now() - 3600000, // 1 hour ago
    resolved: false,
    driver: {
      _id: 'driver_3',
      name: 'Pedro Reyes',
      phone: '+639191112223',
      vehiclePlate: 'GHI-9012',
    },
    evidence: {
      metadata: { distance: 150, violationType: 'geofence' },
    },
  },
  {
    _id: 'exc_4',
    type: 'mock_location',
    severity: 'critical',
    status: 'open',
    description: 'Mock location detected during active route',
    createdAt: Date.now() - 7200000, // 2 hours ago
    resolved: false,
    driver: {
      _id: 'driver_1',
      name: 'Juan dela Cruz',
      phone: '+639171234567',
      vehiclePlate: 'ABC-1234',
    },
  },
  {
    _id: 'exc_5',
    type: 'route_deviation',
    severity: 'medium',
    status: 'resolved',
    description: 'Driver deviated 2km from planned route',
    createdAt: Date.now() - 10800000, // 3 hours ago
    resolved: true,
    driver: {
      _id: 'driver_4',
      name: 'Ana Garcia',
      phone: '+639201234567',
      vehiclePlate: 'JKL-3456',
    },
  },
];

// ============================================================================
// Exception Card Component
// ============================================================================

interface ExceptionCardProps {
  exception: Exception;
  onPress: () => void;
}

const ExceptionCard: React.FC<ExceptionCardProps> = ({ exception, onPress }) => {
  const formatTime = (timestamp: number): string => {
    const minutes = Math.floor((Date.now() - timestamp) / 60000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  const getStatusBadge = () => {
    switch (exception.status) {
      case 'open':
        return (
          <View className="bg-danger/10 px-2 py-1 rounded-full">
            <Text className="text-danger text-xs font-bold">Open</Text>
          </View>
        );
      case 'investigating':
        return (
          <View className="bg-warning/10 px-2 py-1 rounded-full">
            <Text className="text-warning text-xs font-bold">Investigating</Text>
          </View>
        );
      case 'resolved':
        return (
          <View className="bg-secondary/10 px-2 py-1 rounded-full">
            <Text className="text-secondary text-xs font-bold">Resolved</Text>
          </View>
        );
      case 'dismissed':
        return (
          <View className="bg-slate-200 px-2 py-1 rounded-full">
            <Text className="text-slate-500 text-xs font-bold">Dismissed</Text>
          </View>
        );
    }
  };

  const IconComponent = EXCEPTION_TYPE_ICONS[exception.type] || AlertTriangle;

  return (
    <TouchableOpacity
      className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 mb-3 active:scale-98"
      onPress={onPress}
    >
      <View className="flex-row items-start mb-3">
        <View className={`w-10 h-10 rounded-full items-center justify-center mr-3 ${SEVERITY_COLORS[exception.severity]}`}>
          <IconComponent size={18} color="white" strokeWidth={2.5} />
        </View>
        <View className="flex-1">
          <View className="flex-row items-center justify-between mb-1">
            <Text className="text-slate-900 font-bold text-base flex-1 mr-2">
              {EXCEPTION_TYPE_LABELS[exception.type] || exception.type}
            </Text>
            {getStatusBadge()}
          </View>
          <Text className="text-slate-600 text-sm mb-2 leading-relaxed">
            {exception.description}
          </Text>
          <View className="flex-row items-center">
            <Clock size={12} color="#94A3B8" strokeWidth={2} />
            <Text className="text-slate-400 text-xs ml-1">
              {formatTime(exception.createdAt)}
            </Text>
          </View>
        </View>
      </View>

      {exception.driver && (
        <View className="flex-row items-center bg-slate-50 p-2 rounded-lg">
          <User size={14} color="#64748B" strokeWidth={2} />
          <Text className="text-slate-700 text-sm font-medium ml-2 flex-1">
            {exception.driver.name}
          </Text>
          {exception.driver.vehiclePlate && (
            <Text className="text-slate-500 text-xs ml-2">
              {exception.driver.vehiclePlate}
            </Text>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
};

// ============================================================================
// Filter Modal Component
// ============================================================================

interface FilterModalProps {
  visible: boolean;
  filters: FilterState;
  onClose: () => void;
  onApplyFilters: (filters: FilterState) => void;
}

const FilterModal: React.FC<FilterModalProps> = ({ visible, filters, onClose, onApplyFilters }) => {
  const [localFilters, setLocalFilters] = useState<FilterState>(filters);

  const severityOptions = [
    { value: null, label: 'All Severities' },
    { value: 'critical', label: 'Critical' },
    { value: 'high', label: 'High' },
    { value: 'medium', label: 'Medium' },
    { value: 'low', label: 'Low' },
  ];

  const statusOptions = [
    { value: null, label: 'All Statuses' },
    { value: 'open', label: 'Open' },
    { value: 'investigating', label: 'Investigating' },
    { value: 'resolved', label: 'Resolved' },
    { value: 'dismissed', label: 'Dismissed' },
  ];

  const typeOptions = [
    { value: null, label: 'All Types' },
    { value: 'teleportation', label: 'Teleportation' },
    { value: 'vpn', label: 'VPN Detected' },
    { value: 'geofence', label: 'Geofence Violation' },
    { value: 'mock_location', label: 'Mock Location' },
    { value: 'delivery_failed', label: 'Delivery Failed' },
    { value: 'route_deviation', label: 'Route Deviation' },
    { value: 'vehicle_issue', label: 'Vehicle Issue' },
  ];

  const handleApply = () => {
    onApplyFilters(localFilters);
    onClose();
  };

  const handleReset = () => {
    setLocalFilters({ severity: null, status: null, type: null });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-white rounded-t-3xl p-6">
          <View className="flex-row items-center justify-between mb-6">
            <Text className="text-slate-900 text-xl font-bold">Filters</Text>
            <TouchableOpacity onPress={onClose}>
              <X size={24} color="#64748B" strokeWidth={2} />
            </TouchableOpacity>
          </View>

          <ScrollView className="max-h-96">
            {/* Severity Filter */}
            <Text className="text-slate-700 text-sm font-bold mb-3">Severity</Text>
            <View className="flex-row flex-wrap mb-6">
              {severityOptions.map((option) => (
                <TouchableOpacity
                  key={`severity-${option.value || 'all'}`}
                  className={`mr-2 mb-2 px-4 py-2 rounded-full border ${
                    localFilters.severity === option.value
                      ? 'bg-primary border-primary'
                      : 'bg-white border-slate-200'
                  }`}
                  onPress={() => setLocalFilters({ ...localFilters, severity: option.value })}
                >
                  <Text
                    className={`text-sm font-medium ${
                      localFilters.severity === option.value ? 'text-white' : 'text-slate-700'
                    }`}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Status Filter */}
            <Text className="text-slate-700 text-sm font-bold mb-3">Status</Text>
            <View className="flex-row flex-wrap mb-6">
              {statusOptions.map((option) => (
                <TouchableOpacity
                  key={`status-${option.value || 'all'}`}
                  className={`mr-2 mb-2 px-4 py-2 rounded-full border ${
                    localFilters.status === option.value
                      ? 'bg-primary border-primary'
                      : 'bg-white border-slate-200'
                  }`}
                  onPress={() => setLocalFilters({ ...localFilters, status: option.value })}
                >
                  <Text
                    className={`text-sm font-medium ${
                      localFilters.status === option.value ? 'text-white' : 'text-slate-700'
                    }`}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Type Filter */}
            <Text className="text-slate-700 text-sm font-bold mb-3">Exception Type</Text>
            <View className="flex-row flex-wrap mb-6">
              {typeOptions.map((option) => (
                <TouchableOpacity
                  key={`type-${option.value || 'all'}`}
                  className={`mr-2 mb-2 px-4 py-2 rounded-full border ${
                    localFilters.type === option.value
                      ? 'bg-primary border-primary'
                      : 'bg-white border-slate-200'
                  }`}
                  onPress={() => setLocalFilters({ ...localFilters, type: option.value })}
                >
                  <Text
                    className={`text-sm font-medium ${
                      localFilters.type === option.value ? 'text-white' : 'text-slate-700'
                    }`}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          {/* Action Buttons */}
          <View className="flex-row space-x-3 mt-4">
            <TouchableOpacity
              className="flex-1 bg-slate-100 py-3 rounded-xl items-center"
              onPress={handleReset}
            >
              <Text className="text-slate-700 font-bold">Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 bg-primary py-3 rounded-xl items-center"
              onPress={handleApply}
            >
              <Text className="text-white font-bold">Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// ============================================================================
// Exception Detail Modal Component
// ============================================================================

interface ExceptionDetailModalProps {
  visible: boolean;
  exception: Exception | null;
  onClose: () => void;
  onUpdateStatus: (exceptionId: string, status: string) => void;
  onContactDriver: (phone: string) => void;
  onMessageDriver: (phone: string) => void;
  onViewMap: () => void;
}

const ExceptionDetailModal: React.FC<ExceptionDetailModalProps> = ({
  visible,
  exception,
  onClose,
  onUpdateStatus,
  onContactDriver,
  onMessageDriver,
  onViewMap,
}) => {
  if (!exception) return null;

  const handleStatusUpdate = (newStatus: string) => {
    onUpdateStatus(exception._id, newStatus);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/50">
        <View className="bg-white mt-12 rounded-t-3xl flex-1">
          {/* Header */}
          <View className="p-6 border-b border-slate-100">
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-1">
                <View className="flex-row items-center mb-2">
                  <View className={`w-3 h-3 rounded-full mr-2 ${SEVERITY_COLORS[exception.severity]}`} />
                  <Text className="text-slate-500 text-xs font-bold uppercase">
                    {SEVERITY_LABELS[exception.severity]}
                  </Text>
                </View>
                <Text className="text-slate-900 text-xl font-bold">
                  {EXCEPTION_TYPE_LABELS[exception.type] || exception.type}
                </Text>
              </View>
              <TouchableOpacity onPress={onClose}>
                <X size={24} color="#64748B" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            {exception.driver && (
              <View className="flex-row items-center bg-slate-50 p-3 rounded-lg">
                <User size={18} color="#64748B" strokeWidth={2} />
                <View className="flex-1 ml-3">
                  <Text className="text-slate-900 font-bold text-sm">
                    {exception.driver.name}
                  </Text>
                  <Text className="text-slate-500 text-xs">
                    {exception.driver.vehiclePlate || 'No vehicle assigned'}
                  </Text>
                </View>
                <TouchableOpacity
                  className="bg-primary p-2 rounded-full"
                  onPress={() => onContactDriver(exception.driver?.phone || '')}
                >
                  <Phone size={16} color="white" strokeWidth={2} />
                </TouchableOpacity>
                <TouchableOpacity
                  className="bg-slate-900 p-2 rounded-full ml-2"
                  onPress={() => onMessageDriver(exception.driver?.phone || '')}
                >
                  <MessageSquare size={16} color="white" strokeWidth={2} />
                </TouchableOpacity>
              </View>
            )}
          </View>

          <ScrollView className="flex-1 p-6">
            {/* Description */}
            <Text className="text-slate-900 font-bold mb-2">Description</Text>
            <Text className="text-slate-600 text-sm mb-6 leading-relaxed">
              {exception.description}
            </Text>

            {/* Evidence */}
            {exception.evidence && (
              <>
                <Text className="text-slate-900 font-bold mb-2">Evidence</Text>
                <View className="bg-slate-50 p-4 rounded-lg mb-6">
                  {exception.evidence.metadata?.speed && (
                    <View className="flex-row items-center mb-2">
                      <Text className="text-slate-500 text-xs w-24">Speed:</Text>
                      <Text className="text-slate-900 text-sm font-bold">
                        {exception.evidence.metadata.speed} km/h
                      </Text>
                    </View>
                  )}
                  {exception.evidence.metadata?.distance && (
                    <View className="flex-row items-center mb-2">
                      <Text className="text-slate-500 text-xs w-24">Distance:</Text>
                      <Text className="text-slate-900 text-sm font-bold">
                        {exception.evidence.metadata.distance}m
                      </Text>
                    </View>
                  )}
                  {exception.evidence.metadata?.violationType && (
                    <View className="flex-row items-center">
                      <Text className="text-slate-500 text-xs w-24">Type:</Text>
                      <Text className="text-slate-900 text-sm font-bold">
                        {exception.evidence.metadata.violationType}
                      </Text>
                    </View>
                  )}
                </View>
              </>
            )}

            {/* Timestamp */}
            <Text className="text-slate-900 font-bold mb-2">Detected At</Text>
            <Text className="text-slate-600 text-sm mb-6">
              {new Date(exception.createdAt).toLocaleString()}
            </Text>

            {/* GPS Trail Placeholder */}
            <Text className="text-slate-900 font-bold mb-2">GPS Trail</Text>
            <View className="bg-slate-100 h-40 rounded-lg items-center justify-center mb-6">
              <MapPin size={32} color="#94A3B8" strokeWidth={2} />
              <Text className="text-slate-400 text-sm mt-2">GPS trail visualization</Text>
            </View>
          </ScrollView>

          {/* Actions */}
          <View className="p-6 border-t border-slate-100">
            {!exception.resolved && (
              <>
                <Text className="text-slate-900 font-bold mb-3">Update Status</Text>
                <View className="flex-row space-x-2 mb-4">
                  <TouchableOpacity
                    className={`flex-1 py-3 rounded-xl items-center ${
                      exception.status === 'investigating'
                        ? 'bg-warning'
                        : 'bg-slate-100'
                    }`}
                    onPress={() => handleStatusUpdate('investigating')}
                  >
                    <Text
                      className={`font-bold text-sm ${
                        exception.status === 'investigating' ? 'text-white' : 'text-slate-700'
                      }`}
                    >
                      Investigating
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    className="flex-1 bg-secondary py-3 rounded-xl items-center"
                    onPress={() => handleStatusUpdate('resolved')}
                  >
                    <Text className="text-white font-bold text-sm">Resolved</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            <View className="flex-row space-x-3">
              <TouchableOpacity
                className="flex-1 bg-slate-100 py-3 rounded-xl items-center"
                onPress={onViewMap}
              >
                <View className="flex-row items-center">
                  <MapPin size={18} color="#0EA5E9" strokeWidth={2} />
                  <Text className="text-primary font-bold ml-2">View on Map</Text>
                </View>
              </TouchableOpacity>
              {exception.driver && (
                <TouchableOpacity
                  className="flex-1 bg-primary py-3 rounded-xl items-center"
                  onPress={() => onContactDriver(exception.driver?.phone || '')}
                >
                  <View className="flex-row items-center">
                    <Phone size={18} color="white" strokeWidth={2} />
                    <Text className="text-white font-bold ml-2">Contact Driver</Text>
                  </View>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// ============================================================================
// Main Exception Center Screen
// ============================================================================

export default function ExceptionCenterScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<FilterState>({
    severity: null,
    status: null,
    type: null,
  });
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedException, setSelectedException] = useState<Exception | null>(null);

  // Filter exceptions based on search and filters
  const filteredExceptions = useMemo(() => {
    let result = [...mockExceptions];

    // Apply search
    if (searchQuery) {
      result = result.filter((exc) =>
        exc.driver?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exc.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exc.type.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply filters
    if (filters.severity) {
      result = result.filter((exc) => exc.severity === filters.severity);
    }
    if (filters.status) {
      result = result.filter((exc) => exc.status === filters.status);
    }
    if (filters.type) {
      result = result.filter((exc) => exc.type === filters.type);
    }

    // Sort by severity and time
    result.sort((a, b) => {
      const severityA = SEVERITY_ORDER[a.severity] ?? 999;
      const severityB = SEVERITY_ORDER[b.severity] ?? 999;
      if (severityA !== severityB) {
        return severityA - severityB;
      }
      return b.createdAt - a.createdAt;
    });

    return result;
  }, [searchQuery, filters]);

  // Count active filters
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.severity) count++;
    if (filters.status) count++;
    if (filters.type) count++;
    return count;
  }, [filters]);

  // Pull-to-refresh handler
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // Simulate refresh delay
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  }, []);

  // Filter handlers
  const handleApplyFilters = (newFilters: FilterState) => {
    setFilters(newFilters);
  };

  // Exception actions
  const handleExceptionPress = (exception: Exception) => {
    setSelectedException(exception);
    setDetailModalVisible(true);
  };

  // Convex mutation for updating exception status
  const updateExceptionStatus = useMutation(api.exceptions.mutations.updateStatus);

  const handleUpdateStatus = useCallback(async (exceptionId: string, status: string) => {
    try {
      await updateExceptionStatus({
        exceptionId: exceptionId as unknown as Id<'exceptions'>,
        status,
      });

      Alert.alert('Success', `Exception status updated to ${status}`);
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error ? error.message : 'Failed to update exception status'
      );
    }
  }, [updateExceptionStatus]);

  const handleContactDriver = useCallback(async (phone: string) => {
    if (!phone) {
      Alert.alert('Error', 'Driver phone number not available');
      return;
    }

    // Show confirmation alert before dialing
    Alert.alert(
      'Contact Driver',
      `Call ${phone}?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Call',
          onPress: async () => {
            try {
              const isSupported = await Linking.canOpenURL(`tel:${phone}`);
              if (isSupported) {
                await Linking.openURL(`tel:${phone}`);
              } else {
                Alert.alert('Error', 'Phone calls are not supported on this device');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to initiate phone call. Please try again.');
            }
          },
        },
      ],
      { cancelable: true }
    );
  }, []);

  const handleMessageDriver = useCallback(async (phone: string) => {
    if (!phone) {
      Alert.alert('Error', 'Driver phone number not available');
      return;
    }

    const url = `sms:${phone}`;
    const isSupported = await Linking.canOpenURL(url);
    if (!isSupported) {
      Alert.alert('Error', 'Messaging is not supported on this device');
      return;
    }

    await Linking.openURL(url);
  }, []);

  const handleViewMap = () => {
    // TODO: Navigate to LiveMap with exception location
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={['top']} testID="exception-center-screen">
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

      <View className="flex-1">
        {/* ========================================================================
            Header Section
        ======================================================================== */}
        <View className="bg-white px-4 pt-4 pb-4 border-b border-slate-100">
          <Text className="text-slate-900 text-2xl font-bold mb-4">Exception Center</Text>

          {/* Search Bar */}
          <View className="flex-row items-center bg-slate-100 rounded-xl px-4 py-3 mb-3">
            <Search size={18} color="#94A3B8" strokeWidth={2} />
            <TextInput
              className="flex-1 ml-3 text-slate-900 text-sm"
              placeholder="Search by driver name..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X size={16} color="#94A3B8" strokeWidth={2} />
              </TouchableOpacity>
            )}
          </View>

          {/* Filter Button */}
          <TouchableOpacity
            className={`flex-row items-center justify-center py-3 rounded-xl ${
              activeFilterCount > 0 ? 'bg-primary' : 'bg-slate-100'
            }`}
            onPress={() => setFilterModalVisible(true)}
          >
            <Filter size={18} color={activeFilterCount > 0 ? 'white' : '#64748B'} strokeWidth={2} />
            <Text
              className={`font-bold ml-2 ${
                activeFilterCount > 0 ? 'text-white' : 'text-slate-700'
              }`}
            >
              Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
            </Text>
            <ChevronDown
              size={18}
              color={activeFilterCount > 0 ? 'white' : '#64748B'}
              strokeWidth={2}
              className="ml-1"
            />
          </TouchableOpacity>
        </View>

        {/* ========================================================================
            Exception List
        ======================================================================== */}
        <FlatList
          className="flex-1 px-4 pt-4"
          data={filteredExceptions}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <ExceptionCard exception={item} onPress={() => handleExceptionPress(item)} />
          )}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#0EA5E9"
              colors={['#0EA5E9']}
            />
          }
          ListEmptyComponent={
            <View className="items-center justify-center py-20">
              <Shield size={48} color="#CBD5E1" strokeWidth={2} />
              <Text className="text-slate-500 text-base font-medium mt-4">No exceptions found</Text>
              <Text className="text-slate-400 text-sm mt-1">
                {searchQuery || activeFilterCount > 0
                  ? 'Try adjusting your filters or search query'
                  : 'All systems operating normally'}
              </Text>
            </View>
          }
        />
      </View>

      {/* ========================================================================
        Filter Modal
      ======================================================================== */}
      <FilterModal
        visible={filterModalVisible}
        filters={filters}
        onClose={() => setFilterModalVisible(false)}
        onApplyFilters={handleApplyFilters}
      />

      {/* ========================================================================
        Exception Detail Modal
      ======================================================================== */}
      <ExceptionDetailModal
        visible={detailModalVisible}
        exception={selectedException}
        onClose={() => {
          setDetailModalVisible(false);
          setSelectedException(null);
        }}
        onUpdateStatus={handleUpdateStatus}
        onContactDriver={handleContactDriver}
        onMessageDriver={handleMessageDriver}
        onViewMap={handleViewMap}
      />
    </SafeAreaView>
  );
}
