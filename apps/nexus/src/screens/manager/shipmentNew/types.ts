/**
 * NEXUS Fleet Management Platform
 *
 * Types: Shipment Form
 *
 * Type definitions for the new shipment form.
 * Defines the structure for form data, validation errors,
 * and coordinate parsing.
 *
 * @module apps/nexus/src/screens/manager/shipmentNew/types
 */

/**
 * Shipment form data structure
 * Matches the Convex mutation input schema
 */
export interface ShipmentFormData {
  // Customer Information
  customerName: string;
  customerPhone: string;

  // Pickup Details
  pickupAddress: string;
  pickupCoordinates: string;
  pickupTimeStart: string;
  pickupTimeEnd: string;

  // Delivery Details
  deliveryAddress: string;
  deliveryCoordinates: string;
  deliveryTimeStart: string;
  deliveryTimeEnd: string;

  // Package Details
  packageWeight: string;
  packageDimensions: {
    length: string;
    width: string;
    height: string;
  };
  packageDescription: string;
  packageCategory: string;
  packageValue: string;
  requiresSignature: boolean;
  isFragile: boolean;

  // Priority and Notes
  selectedPriority: 'normal' | 'high' | 'urgent';
  specialInstructions: string;
  notes: string;
}

/**
 * Form validation errors
 * Maps field names to error messages
 */
export interface ShipmentFormErrors {
  customerName?: string;
  customerPhone?: string;
  pickupAddress?: string;
  pickupCoordinates?: string;
  pickupTimeStart?: string;
  pickupTimeEnd?: string;
  deliveryAddress?: string;
  deliveryCoordinates?: string;
  deliveryTimeStart?: string;
  deliveryTimeEnd?: string;
  packageWeight?: string;
  packageDimensions?: string;
  packageDescription?: string;
  specialInstructions?: string;
  notes?: string;
}

/**
 * Parsed coordinates
 */
export interface Coordinates {
  lat: number;
  lng: number;
}

/**
 * Priority levels with display names
 */
export const PRIORITY_OPTIONS: Array<{
  value: 'normal' | 'high' | 'urgent';
  label: string;
  color: string;
}> = [
  { value: 'normal', label: 'Normal', color: '#10B981' },
  { value: 'high', label: 'High', color: '#F59E0B' },
  { value: 'urgent', label: 'Urgent', color: '#EF4444' },
];

/**
 * Package category options
 */
export const PACKAGE_CATEGORIES = [
  'Documents',
  'Electronics',
  'Fragile Items',
  'Food & Perishables',
  'Furniture',
  'Clothing',
  'Automotive Parts',
  'Medical Supplies',
  'Other',
] as const;

export type PackageCategory = (typeof PACKAGE_CATEGORIES)[number] | 'Other';

/**
 * Form field names for validation
 */
export type FormFieldName = keyof ShipmentFormErrors;
