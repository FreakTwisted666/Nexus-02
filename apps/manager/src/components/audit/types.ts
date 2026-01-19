/**
 * NEXUS Fleet Management Platform
 *
 * Component: Audit Log Types
 *
 * Shared types for audit log components.
 *
 * @module components/audit/types
 */

export type DateRangePreset = 'today' | 'week' | 'month' | 'custom' | 'all';

export type SeverityLevel = 'info' | 'warning' | 'critical';

export interface AuditLog {
  _id: string;
  companyId: string;
  userId: string;
  userRole: string;
  action: string;
  entityType: string;
  entityId: string;
  changes?: {
    before: unknown;
    after: unknown;
  };
  metadata: unknown;
  ipAddress?: string;
  userAgent?: string;
  timestamp: number;
}

export interface AuditLogsResponse {
  logs: AuditLog[];
  pagination: {
    pageNum: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface FilterState {
  dateRange: DateRangePreset;
  customStartDate?: Date;
  customEndDate?: Date;
  action?: string;
  userId?: string;
}

export interface PaginationState {
  pageNum: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ActionType {
  value: string;
  label: string;
}

export const ACTION_TYPES: ActionType[] = [
  { value: '', label: 'All Actions' },
  { value: 'api_key_updated', label: 'API Key Updated' },
  { value: 'api_key_rotated', label: 'API Key Rotated' },
  { value: 'api_key_removed', label: 'API Key Removed' },
  { value: 'ai_config_updated', label: 'AI Config Updated' },
  { value: 'budget_updated', label: 'Budget Updated' },
  { value: 'user_created', label: 'User Created' },
  { value: 'user_updated', label: 'User Updated' },
  { value: 'user_deleted', label: 'User Deleted' },
  { value: 'driver_assigned', label: 'Driver Assigned' },
  { value: 'shipment_created', label: 'Shipment Created' },
  { value: 'shipment_updated', label: 'Shipment Updated' },
  { value: 'route_created', label: 'Route Created' },
];

export const DATE_RANGES: Array<{ value: DateRangePreset; label: string }> = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'custom', label: 'Custom Range' },
];
