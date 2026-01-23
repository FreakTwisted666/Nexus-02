/**
 * NEXUS Mobile App - Type Definitions
 *
 * Shared type definitions used across the app.
 * @module src/types
 */

// ===== Location Types =====

export interface DeliveryCoordinates {
  lat: number;
  lng: number;
}

// ===== Shipment Types =====

export interface PackageDetails {
  weight: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
  description: string;
  requiresSignature: boolean;
}

export type ShipmentStatus = 'pending' | 'assigned' | 'in_transit' | 'delivered' | 'cancelled';

export interface Shipment {
  _id: string;
  trackingNumber: string;
  customerName: string;
  customerPhone?: string;
  pickupAddress: string;
  pickupCoordinates: DeliveryCoordinates;
  deliveryAddress: string;
  deliveryCoordinates: DeliveryCoordinates;
  packageDetails: PackageDetails;
  status: ShipmentStatus;
  driverId?: string;
  podData?: PODData;
  estimatedDelivery?: number;
}

// ===== POD Types =====

export interface PODData {
  photoUrl: string;
  signatureData?: string;
  gpsLocation: DeliveryCoordinates;
  recipientName: string;
  deliveryNotes?: string;
  packageCondition?: 'good' | 'damaged';
  distanceFromTarget?: number;
  withinGeofence?: boolean;
  submittedAt?: number;
}

// ===== Route Types =====

export interface Route {
  _id: string;
  driverId: string;
  vehicleId: string;
  status: 'active' | 'completed' | 'cancelled';
  shipmentIds: string[];
  optimizedOrder: number[];
  plannedRoute: {
    coordinates: DeliveryCoordinates[];
    distance: number; // meters
    estimatedDuration: number; // seconds
    generatedByAI: boolean;
  };
  actualRoute: DeliveryCoordinates[];
  createdAt: number;
  updatedAt: number;
}

// ===== Queue Types =====

export type QueuedActionType = 'submit_pod' | 'complete_delivery' | 'update_status';

export interface QueuedAction {
  type: QueuedActionType;
  shipmentId: string;
  timestamp: number;
  data?: Record<string, unknown>;
}

// ===== Driver Types =====

export interface Driver {
  _id: string;
  name: string;
  phone: string;
  vehicleType: 'motorcycle' | 'van' | 'truck';
  status: 'active' | 'inactive';
  currentLocation?: DeliveryCoordinates;
}

// ===== Company Types =====

export interface Company {
  _id: string;
  name: string;
  address: string;
  phone: string;
}

// ===== User Types =====

export type UserRole = 'admin' | 'manager' | 'driver';

export interface User {
  _id: string;
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  companyId: string;
}

// ===== Exception Types =====

export type ExceptionSeverity = 'low' | 'medium' | 'high' | 'critical';

export type ExceptionType =
  | 'geofence_violation'
  | 'mock_location_detected'
  | 'gps_spoofing'
  | 'teleportation'
  | 'unusual_route'
  | 'delivery_delay'
  | 'package_damage'
  | 'other';

export interface Exception {
  _id: string;
  type: ExceptionType;
  severity: ExceptionSeverity;
  description: string;
  shipmentId?: string;
  driverId?: string;
  metadata?: Record<string, unknown>;
  resolved: boolean;
  createdAt: number;
}
