/**
 * NEXUS Fleet Management Platform
 *
 * Screen: Audit Log Viewer
 *
 * Admin-only screen for viewing and filtering audit logs.
 * Provides comprehensive tracking of all user actions and system events
 * for compliance and security monitoring.
 *
 * Features:
 * - Paginated audit log list with pull-to-refresh
 * - Advanced filtering (date range, action type, user)
 * - Detail view with full before/after JSON diff
 * - CSV export functionality
 * - Severity badges (info/warning/critical)
 *
 * @module screens/AuditLogViewerScreen
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  Alert,
  Linking,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { Download } from 'lucide-react-native';
import { useConvex } from 'convex/react';
import type { Id } from '../../../../convex/_generated/dataModel';
import { api } from '../../../../convex/_generated/api';
import { useCompany } from '../hooks/useCompany';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {
  AuditLogFilters,
  AuditLogTimeline,
  AuditLogDetails,
  AuditLogExportModal,
} from '../components/audit';
import type {
  AuditLog,
  FilterState,
  DateRangePreset,
  PaginationState,
} from '../components/audit';
import { ACTION_TYPES } from '../components/audit';

// ============================================================================
// Types & Interfaces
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

// ============================================================================
// Main Screen Component
// ============================================================================

export default function AuditLogViewerScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ManagerStackParamList>>();

  // ==========================================================================
  // State
  // ==========================================================================

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [pagination, setPagination] = useState<PaginationState>({
    pageNum: 1,
    pageSize: 20,
    totalCount: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });

  const [filters, setFilters] = useState<FilterState>({
    dateRange: 'all',
  });

  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const convex = useConvex();
  const { companyId } = useCompany();

  // ==========================================================================
  // Helper Functions
  // ==========================================================================

  const getStartDate = useCallback((dateRange: DateRangePreset): number | undefined => {
    const now = Date.now();
    switch (dateRange) {
      case 'today':
        return now - 24 * 60 * 60 * 1000; // 24 hours ago
      case 'week':
        return now - 7 * 24 * 60 * 60 * 1000; // 7 days ago
      case 'month':
        return now - 30 * 24 * 60 * 60 * 1000; // 30 days ago
      case 'custom':
        return filters.customStartDate?.getTime();
      case 'all':
      default:
        return undefined;
    }
  }, [filters.customStartDate]);

  const getEndDate = useCallback((dateRange: DateRangePreset): number | undefined => {
    if (dateRange === 'custom' && filters.customEndDate) {
      return filters.customEndDate.getTime();
    }
    return undefined; // No end date filter for other presets
  }, [filters.customEndDate]);

  // ==========================================================================
  // Data Fetching
  // ==========================================================================

  const fetchAuditLogs = useCallback(
    async (pageNum: number = 1, append: boolean = false) => {
      try {
        const raw = await convex.query(api.audit_logs.listByCompany, {
          companyId,
          limit: pagination.pageSize,
          userId: filters.userId,
          action: filters.action,
          startDate: getStartDate(filters.dateRange),
          endDate: getEndDate(filters.dateRange),
        });

        const logs: AuditLog[] = Array.isArray(raw) ? (raw as AuditLog[]) : [];

        const result = {
          logs,
          pagination: {
            pageNum,
            pageSize: pagination.pageSize,
            totalCount: logs.length,
            totalPages: 1,
            hasNextPage: false,
            hasPrevPage: false,
          },
        };

        if (append) {
          setAuditLogs((prev) => [...prev, ...result.logs]);
        } else {
          setAuditLogs(result.logs);
        }

        setPagination(result.pagination);
      } catch (error) {
        console.error('[AuditLogViewer] Failed to fetch logs:', error);
        Alert.alert('Error', 'Failed to load audit logs');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [companyId, convex, filters, pagination.pageSize, getStartDate, getEndDate]
  );

  useEffect(() => {
    fetchAuditLogs(1, false);
    // Only run on mount and filter changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  // ==========================================================================
  // Handlers
  // ==========================================================================

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchAuditLogs(1, false);
  }, [fetchAuditLogs]);

  const handleLoadMore = useCallback(() => {
    if (pagination.hasNextPage && !isLoadingMore) {
      setIsLoadingMore(true);
      fetchAuditLogs(pagination.pageNum + 1, true);
    }
  }, [pagination, isLoadingMore, fetchAuditLogs]);

  const handleFilterChange = useCallback((newFilters: FilterState) => {
    setFilters(newFilters);
    setAuditLogs([]);
    setIsLoading(true);
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters({ dateRange: 'all' });
  }, []);

  const handleLogPress = useCallback((log: AuditLog) => {
    setSelectedLog(log);
    setShowDetailModal(true);
  }, []);

  const handleCloseDetailModal = useCallback(() => {
    setShowDetailModal(false);
    setSelectedLog(null);
  }, []);

  const handleCloseExportModal = useCallback(() => {
    setShowExportModal(false);
  }, []);

  // ==========================================================================
  // CSV Export Helper Functions
  // ==========================================================================

  /**
   * Escapes a CSV value by wrapping in quotes if it contains special characters
   * and doubling any internal quotes.
   */
  const escapeCsvValue = useCallback((value: string): string => {
    // Check if value contains comma, quote, or newline
    if (value.includes(',') || value.includes('"') || value.includes('\n') || value.includes('\r')) {
      // Double any quotes and wrap in quotes
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }, []);

  /**
   * Gets the display label for an action type
   */
  const getActionLabel = useCallback((action: string): string => {
    const actionType = ACTION_TYPES.find((t) => t.value === action);
    return actionType?.label || action.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());
  }, []);

  /**
   * Generates CSV content from audit logs
   */
  const generateCsvContent = useCallback((logs: AuditLog[]): string => {
    if (logs.length === 0) {
      return 'No audit logs to export';
    }

    // CSV Header
    const headers = [
      'Timestamp',
      'Date',
      'Action',
      'Entity Type',
      'Entity ID',
      'User ID',
      'User Role',
      'IP Address',
      'Changes Before',
      'Changes After',
      'Metadata',
      'Log ID',
    ];

    // Build CSV rows
    const rows = logs.map((log) => {
      const date = new Date(log.timestamp);
      const dateStr = date.toLocaleString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });

      return [
        log.timestamp.toString(),
        dateStr,
        escapeCsvValue(getActionLabel(log.action)),
        escapeCsvValue(log.entityType),
        escapeCsvValue(log.entityId),
        escapeCsvValue(log.userId),
        escapeCsvValue(log.userRole),
        escapeCsvValue(log.ipAddress || 'N/A'),
        escapeCsvValue(log.changes?.before ? JSON.stringify(log.changes.before) : 'N/A'),
        escapeCsvValue(log.changes?.after ? JSON.stringify(log.changes.after) : 'N/A'),
        escapeCsvValue(log.metadata ? JSON.stringify(log.metadata) : 'N/A'),
        escapeCsvValue(log._id),
      ].join(',');
    });

    return [headers.join(','), ...rows].join('\n');
  }, [escapeCsvValue, getActionLabel]);

  /**
   * Exports audit logs to a CSV file and shares/downloads it
   */
  const exportToCsv = useCallback(async (): Promise<void> => {
    try {
      if (auditLogs.length === 0) {
        Alert.alert('Export Failed', 'No audit logs available to export');
        return;
      }

      // Generate CSV content
      const csvContent = generateCsvContent(auditLogs);

      // Generate filename with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
      const filename = `audit-logs-${timestamp}.csv`;

      // Determine file path based on platform
      const fileUri = `${FileSystem.documentDirectory}${filename}`;

      // Write CSV file
      await FileSystem.writeAsStringAsync(fileUri, csvContent, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      // Check if sharing is available (for mobile)
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: 'Export Audit Logs',
          UTI: 'public.comma-separated-values-text',
        });
      } else {
        // Fallback for platforms where sharing isn't available (e.g., web)
        // Create a download link
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }

      Alert.alert('Export Successful', `${auditLogs.length} audit log(s) exported to ${filename}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('[AuditLogViewer] CSV export failed:', errorMessage);
      Alert.alert('Export Failed', `Failed to export audit logs: ${errorMessage}`);
      throw error;
    }
  }, [auditLogs, generateCsvContent]);

  /**
   * Sends audit log report via email (placeholder for future implementation)
   */
  const sendEmailReport = useCallback(async (): Promise<void> => {
    const subject = `NEXUS Audit Logs Report (${new Date().toLocaleDateString('en-US')})`;
    const body =
      `Audit logs report requested from the NEXUS Manager app.\n\n` +
      `CSV attachments are not generated automatically on this screen. ` +
      `Use the CSV export option to generate the file, then attach it to this email.\n\n` +
      `Records in current view: ${auditLogs.length}`;

    const mailtoUrl = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const isSupported = await Linking.canOpenURL(mailtoUrl);

    if (!isSupported) {
      Alert.alert('Email Not Supported', 'Email is not configured on this device.');
      return;
    }

    await Linking.openURL(mailtoUrl);
  }, [auditLogs.length]);

  const handleExport = useCallback(async (format: 'csv' | 'email') => {
    setIsExporting(true);
    setShowExportModal(false);

    try {
      if (format === 'csv') {
        await exportToCsv();
      } else {
        await sendEmailReport();
      }
    } catch {
      // Error already handled in export functions
    } finally {
      setIsExporting(false);
    }
  }, [exportToCsv, sendEmailReport]);

  // ==========================================================================
  // Render
  // ==========================================================================

  if (isLoading && auditLogs.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-slate-50 items-center justify-center">
        <ActivityIndicator size="large" color="#0EA5E9" />
        <Text className="text-slate-500 mt-4">Loading audit logs...</Text>
      </SafeAreaView>
    );
  }

  const hasActiveFilters = filters.dateRange !== 'all' || !!filters.action || !!filters.userId;

  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={['top']} testID="audit-log-screen">
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

      {/* ========================================================================
          Header
      ======================================================================== */}
      <View className="bg-white border-b border-slate-200 px-4 py-3">
        <View className="flex-row items-center justify-between">
          <View className="flex-1">
            <Text className="text-slate-900 text-xl font-bold">Audit Logs</Text>
            <Text className="text-slate-500 text-xs mt-0.5">
              {pagination.totalCount} records · Page {pagination.pageNum} of {pagination.totalPages}
            </Text>
          </View>
          <TouchableOpacity
            className="bg-primary/10 p-2 rounded-lg"
            onPress={() => setShowExportModal(true)}
          >
            <Download size={20} color="#0EA5E9" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </View>

      {/* ========================================================================
          Filter Bar
      ======================================================================== */}
      <AuditLogFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
        hasActiveFilters={hasActiveFilters}
      />

      {/* ========================================================================
          Audit Log Timeline
      ======================================================================== */}
      <View className="flex-1">
        <AuditLogTimeline
          auditLogs={auditLogs}
          isLoading={isLoading}
          isRefreshing={isRefreshing}
          onRefresh={handleRefresh}
          onLogPress={handleLogPress}
          onLoadMore={handleLoadMore}
          hasActiveFilters={hasActiveFilters}
          hasNextPage={pagination.hasNextPage}
          isLoadingMore={isLoadingMore}
        />
      </View>

      {/* ========================================================================
          Detail Modal
      ======================================================================== */}
      <AuditLogDetails
        visible={showDetailModal}
        log={selectedLog}
        onClose={handleCloseDetailModal}
      />

      {/* ========================================================================
          Export Modal
      ======================================================================== */}
      <AuditLogExportModal
        visible={showExportModal}
        onClose={handleCloseExportModal}
        onExport={handleExport}
        isLoading={isExporting}
      />
    </SafeAreaView>
  );
}
