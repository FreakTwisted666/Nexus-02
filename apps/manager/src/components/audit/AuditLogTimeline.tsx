/**
 * NEXUS Fleet Management Platform
 *
 * Component: Audit Log Timeline
 *
 * Timeline view for audit logs with cards, pull-to-refresh,
 * pagination, and empty states.
 *
 * @module components/audit/AuditLogTimeline
 */

import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import {
  FileText,
  Clock,
  User,
  ArrowUpDown,
  Info,
  AlertTriangle,
  AlertCircle,
} from 'lucide-react-native';
import type {
  AuditLog,
  SeverityLevel,
} from './types';
import { ACTION_TYPES } from './types';

interface AuditLogTimelineProps {
  auditLogs: AuditLog[];
  isLoading: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
  onLogPress: (log: AuditLog) => void;
  onLoadMore?: () => void;
  hasActiveFilters: boolean;
  hasNextPage?: boolean;
  isLoadingMore?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

/**
 * Severity badge component
 */
interface SeverityBadgeProps {
  severity: SeverityLevel;
  label: string;
}

const SeverityBadge: React.FC<SeverityBadgeProps> = ({ severity, label }) => {
  const colors = {
    info: 'bg-blue-100 text-blue-700 border-blue-200',
    warning: 'bg-orange-100 text-orange-700 border-orange-200',
    critical: 'bg-red-100 text-red-700 border-red-200',
  };

  const icons = {
    info: Info,
    warning: AlertTriangle,
    critical: AlertCircle,
  };

  const Icon = icons[severity];

  return (
    <View className={`px-2 py-1 rounded-full border flex-row items-center ${colors[severity]}`}>
      <Icon size={12} strokeWidth={2.5} />
      <Text className="text-xs font-bold ml-1">{label}</Text>
    </View>
  );
};

/**
 * Single audit log card component
 */
interface AuditLogCardProps {
  log: AuditLog;
  onPress: () => void;
}

const AuditLogCard: React.FC<AuditLogCardProps> = ({ log, onPress }) => {
  const getSeverity = (): SeverityLevel => {
    const criticalActions = ['api_key_rotated', 'api_key_removed', 'user_deleted'];
    const warningActions = ['api_key_updated', 'ai_config_updated', 'budget_updated'];

    if (criticalActions.includes(log.action)) return 'critical';
    if (warningActions.includes(log.action)) return 'warning';
    return 'info';
  };

  const formatTimestamp = (timestamp: number): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    let relative: string;
    if (diffMins < 1) relative = 'Just now';
    else if (diffMins < 60) relative = `${diffMins}m ago`;
    else if (diffHours < 24) relative = `${diffHours}h ago`;
    else relative = `${diffDays}d ago`;

    const absolute = date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    return `${relative} · ${absolute}`;
  };

  const getActionLabel = (action: string): string => {
    const actionType = ACTION_TYPES.find((t) => t.value === action);
    return actionType?.label || action.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());
  };

  const severity = getSeverity();

  return (
    <TouchableOpacity
      className="bg-white rounded-xl border border-slate-200 p-4 mb-3 active:bg-slate-50"
      onPress={onPress}
    >
      {/* Header Row */}
      <View className="flex-row items-start justify-between mb-2">
        <View className="flex-1 mr-2">
          <Text className="text-slate-900 text-sm font-semibold mb-0.5">
            {getActionLabel(log.action)}
          </Text>
          <Text className="text-slate-500 text-xs">
            {log.entityType} · {log.entityId.slice(0, 8)}...
          </Text>
        </View>
        <SeverityBadge severity={severity} label={severity} />
      </View>

      {/* User Info */}
      <View className="flex-row items-center mb-2">
        <User size={14} color="#64748B" strokeWidth={2} />
        <Text className="text-slate-600 text-xs ml-1.5 flex-1">
          {log.userId} · {log.userRole}
        </Text>
      </View>

      {/* Timestamp */}
      <View className="flex-row items-center">
        <Clock size={14} color="#64748B" strokeWidth={2} />
        <Text className="text-slate-500 text-xs ml-1.5">{formatTimestamp(log.timestamp)}</Text>
      </View>

      {/* Changes Summary */}
      {log.changes && (
        <View className="mt-2 pt-2 border-t border-slate-100">
          <View className="flex-row items-start">
            <ArrowUpDown size={14} color="#0EA5E9" strokeWidth={2} />
            <View className="flex-1 ml-2">
              <Text className="text-slate-700 text-xs font-semibold mb-1">Changes Made</Text>
              {log.changes.before && (
                <Text className="text-slate-500 text-xs">Before: {JSON.stringify(log.changes.before).slice(0, 50)}...</Text>
              )}
              {log.changes.after && (
                <Text className="text-slate-500 text-xs">After: {JSON.stringify(log.changes.after).slice(0, 50)}...</Text>
              )}
            </View>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
};

/**
 * Empty state component
 */
interface EmptyStateProps {
  hasActiveFilters: boolean;
}

const EmptyState: React.FC<EmptyStateProps> = ({ hasActiveFilters }) => (
  <View className="items-center justify-center py-16">
    <FileText size={48} color="#CBD5E1" strokeWidth={1.5} />
    <Text className="text-slate-900 text-lg font-bold mt-4">No Audit Logs Found</Text>
    <Text className="text-slate-500 text-sm mt-2">
      {hasActiveFilters
        ? 'Try adjusting your filters'
        : 'Audit logs will appear here once users perform actions'}
    </Text>
  </View>
);

/**
 * Loading footer component
 */
const LoadingFooter: React.FC = () => (
  <View className="py-4 items-center">
    <ActivityIndicator color="#0EA5E9" />
    <Text className="text-slate-500 text-xs mt-2">Loading more...</Text>
  </View>
);

/**
 * Main timeline component
 */
export const AuditLogTimeline: React.FC<AuditLogTimelineProps> = ({
  auditLogs,
  isLoading,
  isRefreshing,
  onRefresh,
  onLogPress,
  onLoadMore,
  hasActiveFilters,
  hasNextPage = false,
  isLoadingMore = false,
  contentContainerStyle,
}) => {
  if (isLoading && auditLogs.length === 0) {
    return (
      <View className="flex-1 bg-slate-50 items-center justify-center">
        <ActivityIndicator size="large" color="#0EA5E9" />
        <Text className="text-slate-500 mt-4">Loading audit logs...</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={auditLogs}
      keyExtractor={(item) => item._id}
      renderItem={({ item }) => <AuditLogCard log={item} onPress={() => onLogPress(item)} />}
      contentContainerClassName="px-4 py-3"
      contentContainerStyle={contentContainerStyle}
      refreshControl={
        <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#0EA5E9" />
      }
      onEndReached={onLoadMore && hasNextPage ? onLoadMore : undefined}
      onEndReachedThreshold={0.5}
      ListEmptyComponent={<EmptyState hasActiveFilters={hasActiveFilters} />}
      ListFooterComponent={isLoadingMore ? <LoadingFooter /> : null}
    />
  );
};
