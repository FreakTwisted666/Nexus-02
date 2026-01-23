/**
 * NEXUS - Mock Data Service
 *
 * Provides mock data for dashboard development and testing.
 * This service will be replaced with real Convex queries when the backend is fully integrated.
 *
 * @module services/mockData
 */

/**
 * KPI metrics for the dashboard
 */
export interface KPIMetrics {
  /** Active drivers KPI */
  activeDrivers: {
    count: number;
    total: number;
    onTimePercent: number;
  };
  /** Pending shipments KPI */
  pendingShipments: {
    count: number;
    urgent: number;
  };
  /** Today's deliveries KPI */
  todayDeliveries: {
    completed: number;
    total: number;
  };
  /** Fraud alerts KPI */
  fraudAlerts: {
    count: number;
    critical: number;
  };
}

/**
 * Route data for active routes display
 */
export interface Route {
  _id: string;
  driverName: string;
  vehiclePlate: string;
  progress: number;
  estimatedCompletion: number;
  status: "in_progress" | "completed" | "failed";
}

/**
 * Activity data for activity feed
 */
export interface Activity {
  _id: string;
  type: string;
  description: string;
  timestamp: number;
  icon: string;
  severity?: "low" | "medium" | "high" | "critical";
}

/**
 * Get KPI metrics for the dashboard
 *
 * Returns mock KPI data for development. In production, this will be
 * replaced with real Convex queries.
 *
 * @returns KPI metrics object
 *
 * @example
 * ```tsx
 * const kpiData = getKPIData();
 * console.log(kpiData.activeDrivers.count); // 8
 * console.log(kpiData.pendingShipments.urgent); // 3
 * ```
 */
export function getKPIData(): KPIMetrics {
  return {
    activeDrivers: {
      count: 8,
      total: 10,
      onTimePercent: 85,
    },
    pendingShipments: {
      count: 12,
      urgent: 3,
    },
    todayDeliveries: {
      completed: 45,
      total: 52,
    },
    fraudAlerts: {
      count: 2,
      critical: 1,
    },
  };
}

/**
 * Mock routes data for active routes display
 *
 * In production, this will be replaced with real route data from Convex.
 */
export const mockRoutes: Route[] = [
  {
    _id: "route_001",
    driverName: "Juan Dela Cruz",
    vehiclePlate: "ABC 123",
    progress: 75,
    estimatedCompletion: Date.now() + 45 * 60 * 1000, // 45 minutes from now
    status: "in_progress",
  },
  {
    _id: "route_002",
    driverName: "Maria Santos",
    vehiclePlate: "DEF 456",
    progress: 50,
    estimatedCompletion: Date.now() + 90 * 60 * 1000, // 90 minutes from now
    status: "in_progress",
  },
  {
    _id: "route_003",
    driverName: "Carlos Reyes",
    vehiclePlate: "GHI 789",
    progress: 25,
    estimatedCompletion: Date.now() + 120 * 60 * 1000, // 2 hours from now
    status: "in_progress",
  },
  {
    _id: "route_004",
    driverName: "Ana Garcia",
    vehiclePlate: "JKL 012",
    progress: 90,
    estimatedCompletion: Date.now() + 15 * 60 * 1000, // 15 minutes from now
    status: "in_progress",
  },
  {
    _id: "route_005",
    driverName: "Pedro Martinez",
    vehiclePlate: "MNO 345",
    progress: 100,
    estimatedCompletion: Date.now() - 30 * 60 * 1000, // completed 30 min ago
    status: "completed",
  },
];

/**
 * Mock activities data for activity feed
 *
 * In production, this will be replaced with real activity data from Convex.
 */
export const mockActivities: Activity[] = [
  {
    _id: "activity_001",
    type: "delivery",
    description: "Package delivered to 123 Main St",
    timestamp: Date.now() - 5 * 60 * 1000, // 5 minutes ago
    icon: "CheckCircle",
  },
  {
    _id: "activity_002",
    type: "fraud",
    description: "GPS anomaly detected on Route 3",
    timestamp: Date.now() - 15 * 60 * 1000, // 15 minutes ago
    icon: "AlertTriangle",
    severity: "high",
  },
  {
    _id: "activity_003",
    type: "dispatch",
    description: "Auto-dispatch assigned 3 new shipments",
    timestamp: Date.now() - 30 * 60 * 1000, // 30 minutes ago
    icon: "Zap",
  },
  {
    _id: "activity_004",
    type: "alert",
    description: "Vehicle ABC 123 approaching service deadline",
    timestamp: Date.now() - 45 * 60 * 1000, // 45 minutes ago
    icon: "Clock",
    severity: "medium",
  },
  {
    _id: "activity_005",
    type: "pickup",
    description: "Driver picked up 5 packages from warehouse",
    timestamp: Date.now() - 60 * 60 * 1000, // 1 hour ago
    icon: "Package",
  },
  {
    _id: "activity_006",
    type: "delivery",
    description: "Failed delivery at 456 Oak Ave - customer not available",
    timestamp: Date.now() - 75 * 60 * 1000, // 75 minutes ago
    icon: "XCircle",
    severity: "low",
  },
  {
    _id: "activity_007",
    type: "dispatch",
    description: "New shipment created for Express Delivery Co.",
    timestamp: Date.now() - 90 * 60 * 1000, // 90 minutes ago
    icon: "Plus",
  },
];

/**
 * Helper function to get activities by type
 *
 * @param type - The activity type to filter by
 * @returns Filtered activities array
 */
export function getActivitiesByType(type: string): Activity[] {
  return mockActivities.filter((a) => a.type === type);
}

/**
 * Helper function to get activities by severity
 *
 * @param severity - The severity level to filter by
 * @returns Filtered activities array
 */
export function getActivitiesBySeverity(severity: string): Activity[] {
  return mockActivities.filter((a) => a.severity === severity);
}

/**
 * Helper function to get recent activities
 *
 * @param count - Number of recent activities to return
 * @param minutesAgo - Only include activities from this many minutes ago
 * @returns Filtered activities array
 */
export function getRecentActivities(count: number = 10, minutesAgo: number = 1440): Activity[] {
  const cutoff = Date.now() - minutesAgo * 60 * 1000;
  return mockActivities
    .filter((a) => a.timestamp >= cutoff)
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, count);
}
