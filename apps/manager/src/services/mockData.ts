/**
 * NEXUS Fleet Management Platform
 *
 * Service: Mock Data for Dashboard
 *
 * Provides mock data for development and testing before Convex backend
 * is fully connected. This will be removed once real Convex queries are implemented.
 */

import type { Doc, Id } from '../../convex/_generated/dataModel';

// Mock types matching Convex schema
export interface MockDriver {
  _id: string;
  name: string;
  status: 'active' | 'on_route' | 'offline' | 'suspended';
  vehicleType: string;
  currentLocation?: {
    latitude: number;
    longitude: number;
  };
  completionRate: number;
  avgDeliveryTime: number; // minutes
}

export interface MockShipment {
  _id: string;
  trackingNumber: string;
  status: 'pending' | 'assigned' | 'in_transit' | 'delivered' | 'failed';
  pickupAddress: string;
  deliveryAddress: string;
  scheduledTime: number;
  isUrgent: boolean;
  driverId?: string;
}

export interface MockRoute {
  _id: string;
  driverId: string;
  driverName: string;
  vehiclePlate: string;
  status: 'in_progress' | 'completed' | 'failed';
  shipments: MockShipment[];
  progress: number; // 0-100
  startedAt: number;
  estimatedCompletion: number;
}

export interface MockException {
  _id: string;
  type: 'geofence_violation' | 'delivery_failed' | 'fraud_suspected' | 'route_deviation';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  driverName?: string;
  shipmentId?: string;
  createdAt: number;
  aiConfidence?: number;
}

export interface MockActivity {
  _id: string;
  type: 'delivery' | 'alert' | 'dispatch' | 'fraud';
  description: string;
  timestamp: number;
  icon: string;
  severity?: 'low' | 'medium' | 'high' | 'critical';
}

// Mock data generators
export const mockDrivers: MockDriver[] = [
  {
    _id: 'driver_1',
    name: 'Juan Dela Cruz',
    status: 'on_route',
    vehicleType: 'Motorcycle',
    currentLocation: { latitude: 14.5995, longitude: 120.9842 },
    completionRate: 95.5,
    avgDeliveryTime: 28,
  },
  {
    _id: 'driver_2',
    name: 'Maria Santos',
    status: 'on_route',
    vehicleType: 'Van',
    currentLocation: { latitude: 14.6095, longitude: 120.9942 },
    completionRate: 92.0,
    avgDeliveryTime: 35,
  },
  {
    _id: 'driver_3',
    name: 'Carlos Reyes',
    status: 'active',
    vehicleType: 'Motorcycle',
    currentLocation: { latitude: 14.5895, longitude: 120.9742 },
    completionRate: 88.5,
    avgDeliveryTime: 32,
  },
  {
    _id: 'driver_4',
    name: 'Ana Garcia',
    status: 'on_route',
    vehicleType: 'Truck',
    currentLocation: { latitude: 14.6195, longitude: 121.0042 },
    completionRate: 97.2,
    avgDeliveryTime: 40,
  },
];

export const mockShipments: MockShipment[] = [
  {
    _id: 'ship_1',
    trackingNumber: 'NXS-2024-001',
    status: 'pending',
    pickupAddress: '123 Main St, Manila',
    deliveryAddress: '456 Oak Ave, Quezon City',
    scheduledTime: Date.now() + 3600000,
    isUrgent: true,
  },
  {
    _id: 'ship_2',
    trackingNumber: 'NXS-2024-002',
    status: 'pending',
    pickupAddress: '789 Pine Rd, Makati',
    deliveryAddress: '321 Elm St, Pasig',
    scheduledTime: Date.now() + 7200000,
    isUrgent: false,
  },
  {
    _id: 'ship_3',
    trackingNumber: 'NXS-2024-003',
    status: 'in_transit',
    pickupAddress: '555 Maple Dr, Taguig',
    deliveryAddress: '777 Cedar Ln, Mandaluyong',
    scheduledTime: Date.now() - 1800000,
    isUrgent: false,
    driverId: 'driver_1',
  },
];

export const mockRoutes: MockRoute[] = [
  {
    _id: 'route_1',
    driverId: 'driver_1',
    driverName: 'Juan Dela Cruz',
    vehiclePlate: 'MTC-1234',
    status: 'in_progress',
    shipments: [mockShipments[2]],
    progress: 65,
    startedAt: Date.now() - 3600000,
    estimatedCompletion: Date.now() + 1800000,
  },
  {
    _id: 'route_2',
    driverId: 'driver_2',
    driverName: 'Maria Santos',
    vehiclePlate: 'VAN-5678',
    status: 'in_progress',
    shipments: [],
    progress: 40,
    startedAt: Date.now() - 5400000,
    estimatedCompletion: Date.now() + 3600000,
  },
  {
    _id: 'route_3',
    driverId: 'driver_4',
    driverName: 'Ana Garcia',
    vehiclePlate: 'TRK-9012',
    status: 'in_progress',
    shipments: [],
    progress: 85,
    startedAt: Date.now() - 7200000,
    estimatedCompletion: Date.now() + 900000,
  },
];

export const mockExceptions: MockException[] = [
  {
    _id: 'exc_1',
    type: 'fraud_suspected',
    severity: 'critical',
    description: 'Teleportation anomaly detected - impossible GPS movement',
    driverName: 'Juan Dela Cruz',
    shipmentId: 'ship_3',
    createdAt: Date.now() - 900000,
    aiConfidence: 0.95,
  },
  {
    _id: 'exc_2',
    type: 'geofence_violation',
    severity: 'medium',
    description: 'POD submitted 150m from delivery location',
    driverName: 'Maria Santos',
    shipmentId: 'ship_2',
    createdAt: Date.now() - 3600000,
    aiConfidence: 1.0,
  },
  {
    _id: 'exc_3',
    type: 'delivery_failed',
    severity: 'high',
    description: 'Customer not available after 3 attempts',
    driverName: 'Carlos Reyes',
    createdAt: Date.now() - 7200000,
  },
];

export const mockActivities: MockActivity[] = [
  {
    _id: 'act_1',
    type: 'delivery',
    description: 'Juan Dela Cruz completed delivery NXS-2024-003',
    timestamp: Date.now() - 300000,
    icon: 'Package',
  },
  {
    _id: 'act_2',
    type: 'fraud',
    description: 'Critical fraud alert: Teleportation detected for Juan Dela Cruz',
    timestamp: Date.now() - 900000,
    icon: 'AlertTriangle',
    severity: 'critical',
  },
  {
    _id: 'act_3',
    type: 'dispatch',
    description: 'Auto-dispatch assigned 2 shipments to available drivers',
    timestamp: Date.now() - 1800000,
    icon: 'Zap',
  },
  {
    _id: 'act_4',
    type: 'alert',
    description: 'Geofence violation: Maria Santos submitted POD outside range',
    timestamp: Date.now() - 3600000,
    icon: 'MapPin',
    severity: 'medium',
  },
  {
    _id: 'act_5',
    type: 'delivery',
    description: 'Ana Garcia started route with 5 deliveries',
    timestamp: Date.now() - 7200000,
    icon: 'PlayCircle',
  },
];

// KPI data aggregation
export function getKPIData() {
  const activeDrivers = mockDrivers.filter(
    (d) => d.status === 'active' || d.status === 'on_route'
  );
  const avgCompletionRate =
    activeDrivers.reduce((sum, d) => sum + d.completionRate, 0) /
      activeDrivers.length || 0;

  const pendingShipments = mockShipments.filter((s) => s.status === 'pending');
  const urgentShipments = pendingShipments.filter((s) => s.isUrgent);

  const todayDeliveries = mockShipments.filter(
    (s) => s.status === 'delivered' && s.scheduledTime > Date.now() - 86400000
  );

  const fraudAlerts = mockExceptions.filter(
    (e) => e.type === 'fraud_suspected' || e.severity === 'critical'
  );

  return {
    activeDrivers: {
      count: activeDrivers.length,
      total: mockDrivers.length,
      onTimePercent: Math.round(avgCompletionRate),
    },
    pendingShipments: {
      count: pendingShipments.length,
      urgent: urgentShipments.length,
    },
    todayDeliveries: {
      completed: todayDeliveries.length,
      total: mockShipments.filter((s) => s.scheduledTime > Date.now() - 86400000)
        .length,
    },
    fraudAlerts: {
      count: fraudAlerts.length,
      critical: fraudAlerts.filter((e) => e.severity === 'critical').length,
      high: fraudAlerts.filter((e) => e.severity === 'high').length,
      medium: fraudAlerts.filter((e) => e.severity === 'medium').length,
    },
  };
}
