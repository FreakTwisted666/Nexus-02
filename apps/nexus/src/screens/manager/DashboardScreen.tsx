/**
 * NEXUS Fleet Management Platform
 *
 * Screen: Dashboard
 *
 * The main command center for fleet managers providing:
 * - KPI overview with real-time metrics
 * - Active routes summary with progress tracking
 * - Recent activity feed
 * - Quick action buttons for common tasks
 *
 * Features:
 * - Real-time data via Convex subscriptions
 * - Pull-to-refresh for manual updates
 * - AI-powered auto-dispatch triggering
 * - Navigation to detailed views (LiveMap, ShipmentList, ExceptionCenter)
 */

import React, { useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Map as MapIcon,
  MessageSquare,
  Package,
  Plus,
  TrendingUp,
  Truck,
  Users,
  Zap,
  CheckCircle,
  Clock,
  AlertCircle,
} from 'lucide-react-native';
import { getKPIData, mockRoutes, mockActivities } from '../services/mockData';
import { useAction } from 'convex/react';
import type { Id } from '../../../../convex/_generated/dataModel';
import { api } from '../../../../convex/_generated/api';
import { useCompany } from '../hooks/useCompany';

// ============================================================================
// Types
// ============================================================================

type ManagerStackParamList = {
  Dashboard: undefined;
  LiveMap: undefined;
  ExceptionCenter: undefined;
  AICommand: undefined;
  ShipmentList: undefined;
  ShipmentNew: undefined;
  Settings: undefined;
  AuditLogViewer: undefined;
};

interface KPICardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ElementType;
  color: string;
  onPress?: () => void;
}

interface RouteCardProps {
  route: {
    _id: string;
    driverName: string;
    vehiclePlate: string;
    progress: number;
    estimatedCompletion: number;
    status: string;
  };
  onPress: () => void;
}

interface ActivityItemProps {
  activity: {
    type: string;
    description: string;
    timestamp: number;
    icon: string;
    severity?: string;
  };
}

// ============================================================================
// KPI Card Component
// ============================================================================

const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
  onPress,
}) => (
  <TouchableOpacity
    className={`bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex-1 m-1 ${onPress ? 'active:scale-95' : ''}`}
    onPress={onPress}
    disabled={!onPress}
  >
    <View className={`w-10 h-10 rounded-full items-center justify-center mb-2 ${color}`}>
      <Icon size={20} color="white" strokeWidth={2.5} />
    </View>
    <Text className="text-slate-500 text-xs font-medium uppercase tracking-wider mb-1">
      {title}
    </Text>
    <Text className="text-slate-900 text-2xl font-bold mb-1">{value}</Text>
    {subtitle && (
      <Text className="text-slate-400 text-xs">{subtitle}</Text>
    )}
  </TouchableOpacity>
);

// ============================================================================
// Route Card Component
// ============================================================================

const RouteCard: React.FC<RouteCardProps> = ({ route, onPress }) => {
  const getTimeRemaining = (timestamp: number): string => {
    const minutes = Math.floor((timestamp - Date.now()) / 60000);
    if (minutes < 0) return 'Overdue';
    if (minutes < 60) return `${minutes}m left`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ${minutes % 60}m left`;
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'in_progress':
        return 'bg-primary';
      case 'completed':
        return 'bg-secondary';
      case 'failed':
        return 'bg-danger';
      default:
        return 'bg-slate-400';
    }
  };

  return (
    <TouchableOpacity
      className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 mb-3 active:scale-98"
      onPress={onPress}
    >
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center flex-1">
          <View className="bg-primary/10 p-2 rounded-full mr-3">
            <Truck size={18} color="#0EA5E9" strokeWidth={2.5} />
          </View>
          <View className="flex-1">
            <Text className="text-slate-900 font-bold text-base">
              {route.driverName}
            </Text>
            <Text className="text-slate-500 text-xs">
              {route.vehiclePlate}
            </Text>
          </View>
        </View>
        <View className="bg-secondary/10 px-2 py-1 rounded-full">
          <Text className="text-secondary text-xs font-bold">
            {getTimeRemaining(route.estimatedCompletion)}
          </Text>
        </View>
      </View>

      <View className="mb-2">
        <View className="flex-row justify-between items-center mb-1">
          <Text className="text-slate-600 text-xs font-medium">
            Route Progress
          </Text>
          <Text className="text-slate-900 text-xs font-bold">
            {route.progress}%
          </Text>
        </View>
        <View className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <View
            className={`h-full ${getStatusColor(route.status)} rounded-full`}
            style={{ width: `${route.progress}%` }}
          />
        </View>
      </View>

      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center">
          <CheckCircle size={14} color="#10B981" strokeWidth={2} />
          <Text className="text-slate-500 text-xs ml-1">
            On Track
          </Text>
        </View>
        <ArrowRight size={16} color="#94A3B8" strokeWidth={2} />
      </View>
    </TouchableOpacity>
  );
};

// ============================================================================
// Activity Item Component
// ============================================================================

const ActivityItem: React.FC<ActivityItemProps> = ({ activity }) => {
  const getIcon = () => {
    switch (activity.icon) {
      case 'Package':
        return Package;
      case 'AlertTriangle':
        return AlertTriangle;
      case 'Zap':
        return Zap;
      case 'MapPin':
        return MapIcon;
      case 'PlayCircle':
        return Activity;
      default:
        return Activity;
    }
  };

  const getIconColor = (): string => {
    if (activity.severity === 'critical') return 'bg-danger';
    if (activity.severity === 'high') return 'bg-warning';
    if (activity.severity === 'medium') return 'bg-warning/70';
    if (activity.type === 'fraud') return 'bg-danger';
    if (activity.type === 'alert') return 'bg-warning';
    if (activity.type === 'dispatch') return 'bg-primary';
    return 'bg-secondary';
  };

  const formatTime = (timestamp: number): string => {
    const minutes = Math.floor((Date.now() - timestamp) / 60000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  const Icon = getIcon();

  return (
    <View className="flex-row items-start mb-3">
      <View className={`w-8 h-8 rounded-full items-center justify-center mr-3 ${getIconColor()}`}>
        <Icon size={14} color="white" strokeWidth={2.5} />
      </View>
      <View className="flex-1">
        <Text className="text-slate-900 text-sm font-medium mb-0.5">
          {activity.description}
        </Text>
        <Text className="text-slate-400 text-xs">
          {formatTime(activity.timestamp)}
        </Text>
      </View>
    </View>
  );
};

// ============================================================================
// Main Dashboard Screen
// ============================================================================

export default function DashboardScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ManagerStackParamList>>();
  const [refreshing, setRefreshing] = useState(false);
  const [isAutoDispatching, setIsAutoDispatching] = useState(false);
  const autoDispatch = useAction(api.ai.autoDispatch);
  const { companyId } = useCompany();

  // Get KPI data from mock service (will be replaced with Convex queries)
  const kpiData = getKPIData();

  // Active routes (in_progress only)
  const activeRoutes = mockRoutes.filter((r) => r.status === 'in_progress');
  const recentActivities = mockActivities.slice(0, 5);

  // Pull-to-refresh handler
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // Simulate refresh delay
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  }, []);

  // Quick action handler for auto-assign
  const handleAutoAssign = useCallback(async () => {
    try {
      console.log('[Dashboard] Auto-Assign triggered');
      setIsAutoDispatching(true);
      const result = await autoDispatch({ companyId, timeWindow: '2 hours', maxRecommendations: 3 });

      // Show success alert with recommendations count
      const recommendationCount = result?.recommendations?.length ?? 0;
      Alert.alert(
        'Auto-Dispatch Complete',
        `Generated ${recommendationCount} driver assignment recommendations. Navigate to Shipments to review.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'View Recommendations',
            onPress: () => navigation.navigate('ShipmentList' as never),
          },
        ]
      );
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      Alert.alert(
        'Auto-Dispatch Failed',
        `Unable to generate recommendations: ${errorMessage}. Please try again.`,
        [{ text: 'OK' }]
      );
    } finally {
      setIsAutoDispatching(false);
    }
  }, [autoDispatch, companyId, navigation]);

  const handleViewMap = useCallback(() => {
    navigation.navigate('LiveMap' as never);
  }, [navigation]);

  const handleNewShipment = useCallback(() => {
    console.log('[Dashboard] New Shipment triggered');
    navigation.navigate('ShipmentNew' as never);
  }, [navigation]);

  const handleViewExceptions = useCallback(() => {
    navigation.navigate('ExceptionCenter' as never);
  }, [navigation]);

  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={['top']} testID="dashboard-screen">
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

      <ScrollView
        className="flex-1 px-4 pt-4 pb-6"
        showsVerticalScrollIndicator={false}
        testID="dashboard-scroll"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#0EA5E9"
            colors={['#0EA5E9']}
          />
        }
      >
        {/* ========================================================================
            Header Section
        ======================================================================== */}
        <View className="flex-row justify-between items-center mb-6">
          <View className="flex-1">
            <Text className="text-slate-500 text-sm font-medium">
              Welcome back,
            </Text>
            <Text className="text-slate-900 text-2xl font-bold">
              Fleet Manager
            </Text>
          </View>
          <TouchableOpacity
            className="bg-primary/10 p-2.5 rounded-full active:scale-95"
            onPress={() => Alert.alert('Notifications', 'Notifications are not configured yet.')}
          >
            <Activity size={24} color="#0EA5E9" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>

        {/* ========================================================================
            AI Insights Banner
        ======================================================================== */}
        <View className="bg-gradient-to-r from-primary to-primary/80 p-5 rounded-3xl mb-6 shadow-md">
          <View className="flex-row items-center mb-2">
            <TrendingUp size={20} color="white" strokeWidth={2.5} />
            <Text className="text-white/80 text-xs font-bold ml-2 uppercase tracking-widest">
              AI Insights
            </Text>
          </View>
          <Text className="text-white text-lg font-semibold mb-1">
            Auto-Dispatch Available
          </Text>
          <Text className="text-white/80 text-sm mb-4 leading-relaxed">
            {kpiData.pendingShipments.count} unassigned shipments can be
            optimized for current drivers.
          </Text>
          <TouchableOpacity
            className="bg-white py-3 rounded-xl items-center shadow-sm active:scale-95"
            onPress={handleAutoAssign}
            disabled={isAutoDispatching}
          >
            <View className="flex-row items-center">
              {isAutoDispatching ? (
                <ActivityIndicator size={18} color="#0EA5E9" />
              ) : (
                <Zap size={18} color="#0EA5E9" strokeWidth={2.5} />
              )}
              <Text className="text-primary font-bold ml-2">
                {isAutoDispatching ? 'Running AI...' : 'Run Auto-Dispatch'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* ========================================================================
            KPI Cards Grid
        ======================================================================== */}
        <View className="flex-row mb-2">
          <KPICard
            title="Active Drivers"
            value={`${kpiData.activeDrivers.count}/${kpiData.activeDrivers.total}`}
            subtitle={`${kpiData.activeDrivers.onTimePercent}% on-time`}
            icon={Users}
            color="bg-primary"
          />
          <KPICard
            title="Pending"
            value={kpiData.pendingShipments.count.toString()}
            subtitle={`${kpiData.pendingShipments.urgent} urgent`}
            icon={Package}
            color="bg-secondary"
            onPress={() => navigation.navigate('ShipmentList' as never)}
          />
        </View>

        <View className="flex-row mb-6">
          <KPICard
            title="Today's"
            value={`${kpiData.todayDeliveries.completed}/${kpiData.todayDeliveries.total}`}
            subtitle="deliveries completed"
            icon={CheckCircle}
            color="bg-secondary"
          />
          <KPICard
            title="Fraud Alerts"
            value={kpiData.fraudAlerts.count.toString()}
            subtitle={`${kpiData.fraudAlerts.critical} critical`}
            icon={AlertTriangle}
            color="bg-danger"
            onPress={handleViewExceptions}
          />
        </View>

        {/* ========================================================================
            Quick Actions
        ======================================================================== */}
        <View className="flex-row space-x-2 mb-6">
          <TouchableOpacity
            className="flex-1 bg-white py-3 rounded-xl items-center border border-slate-200 shadow-sm active:scale-95"
            onPress={handleViewMap}
          >
            <View className="flex-row items-center">
              <MapIcon size={18} color="#0EA5E9" strokeWidth={2.5} />
              <Text className="text-slate-700 font-bold ml-2">View Map</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-primary py-3 rounded-xl items-center shadow-sm active:scale-95"
            onPress={handleAutoAssign}
            disabled={isAutoDispatching}
          >
            <View className="flex-row items-center">
              {isAutoDispatching ? (
                <ActivityIndicator size={18} color="white" />
              ) : (
                <Zap size={18} color="white" strokeWidth={2.5} />
              )}
              <Text className="text-white font-bold ml-2">
                {isAutoDispatching ? 'AI Running...' : 'Auto-Assign'}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            className="w-12 bg-white rounded-xl items-center justify-center border border-slate-200 shadow-sm active:scale-95"
            onPress={handleNewShipment}
            testID="dashboard-new-shipment"
          >
            <Plus size={20} color="#0EA5E9" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>

        {/* ========================================================================
            Active Routes Section
        ======================================================================== */}
        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-slate-900 text-lg font-bold">
            Active Routes
          </Text>
          <TouchableOpacity
            className="flex-row items-center"
            onPress={handleViewMap}
          >
            <Text className="text-primary text-sm font-bold mr-1">
              View All
            </Text>
            <ArrowRight size={14} color="#0EA5E9" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>

        {activeRoutes.length === 0 ? (
          <View className="bg-white p-8 rounded-2xl items-center justify-center border border-slate-100 mb-6">
            <Truck size={40} color="#CBD5E1" strokeWidth={2} />
            <Text className="text-slate-500 text-sm font-medium mt-3">
              No active routes
            </Text>
            <Text className="text-slate-400 text-xs mt-1">
              Assign shipments to drivers to see routes here
            </Text>
          </View>
        ) : (
          <View className="mb-6">
            {activeRoutes.map((route) => (
              <RouteCard
                key={route._id}
                route={route}
                onPress={handleViewMap}
              />
            ))}
          </View>
        )}

        {/* ========================================================================
            Recent Activity Feed
        ======================================================================== */}
        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-slate-900 text-lg font-bold">
            Recent Activity
          </Text>
          <TouchableOpacity>
            <Text className="text-primary text-sm font-bold">
              View All
            </Text>
          </TouchableOpacity>
        </View>

        <View className="bg-white p-4 rounded-2xl border border-slate-100 mb-6">
          {recentActivities.map((activity) => (
            <ActivityItem key={activity._id} activity={activity} />
          ))}
        </View>

        {/* ========================================================================
            Fraud Alerts Preview
        ======================================================================== */}
        {kpiData.fraudAlerts.count > 0 && (
          <View className="bg-danger/5 border border-danger/20 p-4 rounded-2xl">
            <View className="flex-row items-center mb-3">
              <AlertTriangle size={20} color="#EF4444" strokeWidth={2.5} />
              <Text className="text-danger font-bold ml-2">
                Critical Alerts Require Attention
              </Text>
            </View>
            <Text className="text-slate-700 text-sm mb-3 leading-relaxed">
              {kpiData.fraudAlerts.critical > 0
                ? `${kpiData.fraudAlerts.critical} critical fraud alerts need immediate review.`
                : `${kpiData.fraudAlerts.count} alerts require attention.`}
            </Text>
            <TouchableOpacity
              className="bg-danger py-2.5 rounded-lg items-center active:scale-95"
              onPress={handleViewExceptions}
            >
              <Text className="text-white font-bold text-sm">
                Review Alerts
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
