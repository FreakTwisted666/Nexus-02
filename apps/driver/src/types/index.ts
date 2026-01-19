/**
 * NEXUS Driver App Type Definitions
 */

export interface DeliveryCoordinates {
  lat: number;
  lng: number;
}

export interface Shipment {
  _id: string;
  trackingNumber: string;
  customerName: string;
  deliveryCoordinates: DeliveryCoordinates;
  deliveryAddress: string;
  packageDetails: {
    weight: number;
    requiresSignature: boolean;
    description?: string;
  };
  status: string;
}

export interface PODData {
  photoUrl: string;
  signatureData?: string;
  gpsLocation: DeliveryCoordinates;
  recipientName: string;
  deliveryNotes?: string;
  packageCondition: 'good' | 'damaged';
  distanceFromTarget: number;
  withinGeofence: boolean;
}

export interface GPSLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export interface RouteParams {
  shipmentId: string;
  shipment: Shipment;
}

/**
 * Route data structure matching Convex schema
 */
export interface Route {
  _id: string;
  driverId: string;
  vehicleId: string;
  status: string;
  shipmentIds: string[];
  optimizedOrder: number[];
  plannedRoute: {
    coordinates: DeliveryCoordinates[];
    distance: number;
    estimatedDuration: number;
    generatedByAI: boolean;
  };
  actualRoute?: Array<{
    lat: number;
    lng: number;
    timestamp: number;
  }>;
  createdAt: number;
  updatedAt: number;
}

/**
 * Queued action for offline sync
 */
export interface QueuedAction {
  type: 'complete_delivery' | 'update_location' | 'submit_pod';
  shipmentId?: string;
  timestamp: number;
  data?: Record<string, unknown>;
}
