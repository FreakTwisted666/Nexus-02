/**
 * NEXUS Driver App - Route Component Types
 *
 * Type definitions specific to route navigation components.
 * @module src/screens/driver/route/types
 */

import type { DeliveryCoordinates, PackageDetails } from '../../../../types';

// ===== Route Stop Types =====

export type RouteStopStatus = 'pending' | 'in_progress' | 'completed' | 'failed';

export interface RouteStop {
  id: string;
  shipmentId: string;
  customerName: string;
  address: string;
  coordinates: DeliveryCoordinates;
  packageDetails: PackageDetails;
  instructions?: string;
  status: RouteStopStatus;
  estimatedArrival?: number;
  actualArrival?: number;
}

// ===== Turn Instruction Types =====

export type TurnType =
  | 'straight'
  | 'left'
  | 'right'
  | 'slight_left'
  | 'slight_right'
  | 'u_turn'
  | 'merge'
  | 'roundabout'
  | 'destination';

export interface TurnInstruction {
  text: string;
  distance: number; // meters
  type: TurnType;
  streetName?: string;
  duration?: number; // seconds
}

// ===== Navigation Types =====

export interface NavigationState {
  isActive: boolean;
  currentStopIndex: number;
  distanceToNextStop: number;
  etaToNextStop: string;
  isWithinGeofence: boolean;
}

// ===== Security Types =====

export interface SecurityStatus {
  mockLocationDetected: boolean;
  vpnDetected: boolean;
  teleportationDetected: boolean;
  unusualActivity: boolean;
}

// ===== GPS Tracking Types =====

export interface GPSTrackingStatus {
  isTracking: boolean;
  currentSpeed: number; // km/h
  currentHeading: number; // degrees
  accuracy?: number; // meters
  lastUpdateTime?: number;
}
