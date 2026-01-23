/**
 * NEXUS Fleet Management Platform
 *
 * Hook: useShipmentForm
 *
 * Custom hook for managing shipment form state, validation,
 * and helper functions for coordinate parsing and phone formatting.
 *
 * @module apps/nexus/src/screens/manager/shipmentNew/useShipmentForm
 */

import { useState, useCallback } from 'react';
import type {
  ShipmentFormData,
  ShipmentFormErrors,
  Coordinates,
} from './types';

/**
 * Initial form state
 */
const initialFormState: ShipmentFormData = {
  customerName: '',
  customerPhone: '',
  pickupAddress: '',
  pickupCoordinates: '',
  pickupTimeStart: '',
  pickupTimeEnd: '',
  deliveryAddress: '',
  deliveryCoordinates: '',
  deliveryTimeStart: '',
  deliveryTimeEnd: '',
  packageWeight: '',
  packageDimensions: {
    length: '',
    width: '',
    height: '',
  },
  packageDescription: '',
  packageCategory: '',
  packageValue: '',
  requiresSignature: false,
  isFragile: false,
  selectedPriority: 'normal',
  specialInstructions: '',
  notes: '',
};

/**
 * Magic Fill result type
 */
export interface MagicFillData {
  customerName?: string;
  customerPhone?: string;
  pickupAddress?: string;
  pickupCoordinates?: string;
  deliveryAddress?: string;
  deliveryCoordinates?: string;
  packageWeight?: string;
  packageDimensions?: {
    length?: string;
    width?: string;
    height?: string;
  };
  packageDescription?: string;
  packageCategory?: string;
  packageValue?: string;
  selectedPriority?: 'normal' | 'high' | 'urgent';
  specialInstructions?: string;
  notes?: string;
}

/**
 * Shipment form hook return type
 */
export interface ShipmentFormReturn {
  /** Current form values */
  values: ShipmentFormData;

  /** Current validation errors */
  errors: ShipmentFormErrors;

  /** Populate form from AI-extracted data */
  magicFill: (data: MagicFillData) => void;

  /** Set customer name */
  setCustomerName: (value: string) => void;

  /** Set customer phone */
  setCustomerPhone: (value: string) => void;

  /** Set pickup address */
  setPickupAddress: (value: string) => void;

  /** Set pickup coordinates */
  setPickupCoordinates: (value: string) => void;

  /** Set pickup time start */
  setPickupTimeStart: (value: string) => void;

  /** Set pickup time end */
  setPickupTimeEnd: (value: string) => void;

  /** Set delivery address */
  setDeliveryAddress: (value: string) => void;

  /** Set delivery coordinates */
  setDeliveryCoordinates: (value: string) => void;

  /** Set delivery time start */
  setDeliveryTimeStart: (value: string) => void;

  /** Set delivery time end */
  setDeliveryTimeEnd: (value: string) => void;

  /** Set package weight */
  setPackageWeight: (value: string) => void;

  /** Set package dimensions */
  setPackageDimensions: (dimensions: { length: string; width: string; height: string }) => void;

  /** Set package description */
  setPackageDescription: (value: string) => void;

  /** Set package category */
  setPackageCategory: (value: string) => void;

  /** Set package value */
  setPackageValue: (value: string) => void;

  /** Set requires signature */
  setRequiresSignature: (value: boolean) => void;

  /** Set is fragile */
  setIsFragile: (value: boolean) => void;

  /** Set selected priority */
  setSelectedPriority: (value: 'normal' | 'high' | 'urgent') => void;

  /** Set special instructions */
  setSpecialInstructions: (value: string) => void;

  /** Set notes */
  setNotes: (value: string) => void;

  /** Validate the entire form */
  validateForm: () => boolean;

  /** Validate a single field */
  validateField: (fieldName: string) => string | undefined;

  /** Clear all errors */
  clearErrors: () => void;

  /** Reset form to initial state */
  resetForm: () => void;
}

/**
 * Coordinate parsing result
 */
export interface ParsedCoordinates {
  lat: number;
  lng: number;
}

/**
 * Parse coordinates from string format
 * Accepts: "lat, lng", "lat lng", "{lat, lng}", etc.
 *
 * @param coordinatesString - String containing coordinates
 * @returns Parsed coordinates or null if invalid
 */
export const parseCoordinates = (coordinatesString: string): ParsedCoordinates | null => {
  if (!coordinatesString || coordinatesString.trim() === '') {
    return null;
  }

  // Remove common formatting characters
  const cleaned = coordinatesString
    .replace(/[{}()\[\]]/g, '')
    .replace(/[lat:lng:latitude:longitude]/gi, '')
    .trim();

  // Split by comma or space
  const parts = cleaned.split(/[,\s]+/).filter(p => p.length > 0);

  if (parts.length < 2) {
    return null;
  }

  const lat = parseFloat(parts[0]);
  const lng = parseFloat(parts[1]);

  // Validate coordinates (Philippines bounds: lat 4-22, lng 116-128)
  if (
    isNaN(lat) ||
    isNaN(lng) ||
    lat < 4 ||
    lat > 22 ||
    lng < 116 ||
    lng > 128
  ) {
    return null;
  }

  return { lat, lng };
};

/**
 * Format phone number to Philippine format
 * Ensures +63 prefix and proper formatting
 *
 * @param phone - Phone number string
 * @returns Formatted phone number
 */
export const formatPhoneNumber = (phone: string): string => {
  if (!phone || phone.trim() === '') {
    return '';
  }

  let cleaned = phone.replace(/[^\d+]/g, '');

  // If starts with 0, replace with +63
  if (cleaned.startsWith('0')) {
    cleaned = '+63' + cleaned.slice(1);
  }

  // If doesn't start with +, add +63
  if (!cleaned.startsWith('+')) {
    cleaned = '+63' + cleaned;
  }

  // Validate length: +63 XXX XXX XXXX (13 chars) or +63 XX XXX XXXX (12 chars for mobile)
  if (cleaned.length < 12) {
    return phone; // Return original if invalid
  }

  return cleaned;
};

/**
 * Validate phone number format
 */
const validatePhone = (phone: string): boolean => {
  const cleaned = phone.replace(/[^\d+]/g, '');
  const phoneNumber = cleaned.startsWith('+')
    ? cleaned.slice(1)
    : cleaned;

  // Philippine phone numbers: 10-12 digits
  return /^\d{10,12}$/.test(phoneNumber);
};

/**
 * Validate coordinate string format
 */
const validateCoordinateString = (coords: string): boolean => {
  const parsed = parseCoordinates(coords);
  return parsed !== null;
};

/**
 * Shipment form hook
 *
 * Manages form state and validation for the shipment creation form.
 *
 * @example
 * ```tsx
 * const form = useShipmentForm();
 * const { values, errors } = form;
 *
 * return (
 *   <TextField
 *     label="Customer Name"
 *     value={values.customerName}
 *     onChangeText={form.setCustomerName}
 *     error={errors.customerName}
 *   />
 * );
 * ```
 */
export const useShipmentForm = (): ShipmentFormReturn => {
  const [values, setValues] = useState<ShipmentFormData>(initialFormState);
  const [errors, setErrors] = useState<ShipmentFormErrors>({});

  /**
   * Clear all errors
   */
  const clearErrors = useCallback(() => {
    setErrors({});
  }, []);

  /**
   * Reset form to initial state
   */
  const resetForm = useCallback(() => {
    setValues(initialFormState);
    setErrors({});
  }, []);

  /**
   * Validate a single field
   */
  const validateField = useCallback((fieldName: string): string | undefined => {
    let error: string | undefined;

    switch (fieldName) {
      case 'customerName':
        if (!values.customerName.trim()) {
          error = 'Customer name is required';
        } else if (values.customerName.trim().length < 2) {
          error = 'Name must be at least 2 characters';
        }
        break;

      case 'customerPhone':
        if (!values.customerPhone.trim()) {
          error = 'Phone number is required';
        } else if (!validatePhone(values.customerPhone)) {
          error = 'Invalid phone number format';
        }
        break;

      case 'pickupAddress':
        if (!values.pickupAddress.trim()) {
          error = 'Pickup address is required';
        }
        break;

      case 'pickupCoordinates':
        if (!values.pickupCoordinates.trim()) {
          error = 'Pickup coordinates are required';
        } else if (!validateCoordinateString(values.pickupCoordinates)) {
          error = 'Invalid coordinates (use format: 14.5995, 120.9842)';
        }
        break;

      case 'pickupTimeStart':
        if (!values.pickupTimeStart.trim()) {
          error = 'Pickup start time is required';
        }
        break;

      case 'pickupTimeEnd':
        if (!values.pickupTimeEnd.trim()) {
          error = 'Pickup end time is required';
        }
        break;

      case 'deliveryAddress':
        if (!values.deliveryAddress.trim()) {
          error = 'Delivery address is required';
        }
        break;

      case 'deliveryCoordinates':
        if (!values.deliveryCoordinates.trim()) {
          error = 'Delivery coordinates are required';
        } else if (!validateCoordinateString(values.deliveryCoordinates)) {
          error = 'Invalid coordinates (use format: 14.6760, 121.0437)';
        }
        break;

      case 'deliveryTimeStart':
        if (!values.deliveryTimeStart.trim()) {
          error = 'Delivery start time is required';
        }
        break;

      case 'deliveryTimeEnd':
        if (!values.deliveryTimeEnd.trim()) {
          error = 'Delivery end time is required';
        }
        break;

      case 'packageWeight':
        if (!values.packageWeight.trim()) {
          error = 'Package weight is required';
        } else {
          const weight = parseFloat(values.packageWeight);
          if (isNaN(weight) || weight <= 0) {
            error = 'Weight must be a positive number';
          } else if (weight > 1000) {
            error = 'Weight cannot exceed 1000 kg';
          }
        }
        break;

      case 'packageDimensions':
        const { length, width, height } = values.packageDimensions;
        if (!length || !width || !height) {
          error = 'All dimensions are required';
        } else {
          const l = parseFloat(length);
          const w = parseFloat(width);
          const h = parseFloat(height);
          if (isNaN(l) || isNaN(w) || isNaN(h) || l <= 0 || w <= 0 || h <= 0) {
            error = 'Dimensions must be positive numbers';
          }
        }
        break;

      case 'packageDescription':
        if (!values.packageDescription.trim()) {
          error = 'Package description is required';
        } else if (values.packageDescription.trim().length < 5) {
          error = 'Description must be at least 5 characters';
        }
        break;

      default:
        break;
    }

    // Update error state
    setErrors(prev => ({
      ...prev,
      [fieldName]: error,
    }));

    return error;
  }, [values]);

  /**
   * Validate the entire form
   * Returns true if all validations pass
   */
  const validateForm = useCallback((): boolean => {
    const fieldsToValidate: Array<keyof ShipmentFormErrors> = [
      'customerName',
      'customerPhone',
      'pickupAddress',
      'pickupCoordinates',
      'pickupTimeStart',
      'pickupTimeEnd',
      'deliveryAddress',
      'deliveryCoordinates',
      'deliveryTimeStart',
      'deliveryTimeEnd',
      'packageWeight',
      'packageDimensions',
      'packageDescription',
    ];

    const newErrors: ShipmentFormErrors = {};
    let isValid = true;

    for (const field of fieldsToValidate) {
      const error = validateField(field);
      if (error) {
        newErrors[field] = error;
        isValid = false;
      }
    }

    setErrors(newErrors);
    return isValid;
  }, [validateField]);

  /**
   * Populate form from AI-extracted data (Magic Fill)
   * Only updates fields that have values, preserving existing data for others
   */
  const magicFill = useCallback((data: MagicFillData) => {
    setValues(prev => ({
      ...prev,
      ...(data.customerName && { customerName: data.customerName }),
      ...(data.customerPhone && { customerPhone: data.customerPhone }),
      ...(data.pickupAddress && { pickupAddress: data.pickupAddress }),
      ...(data.pickupCoordinates && { pickupCoordinates: data.pickupCoordinates }),
      ...(data.deliveryAddress && { deliveryAddress: data.deliveryAddress }),
      ...(data.deliveryCoordinates && { deliveryCoordinates: data.deliveryCoordinates }),
      ...(data.packageWeight && { packageWeight: data.packageWeight }),
      ...(data.packageDimensions && {
        packageDimensions: {
          length: data.packageDimensions.length || prev.packageDimensions.length,
          width: data.packageDimensions.width || prev.packageDimensions.width,
          height: data.packageDimensions.height || prev.packageDimensions.height,
        },
      }),
      ...(data.packageDescription && { packageDescription: data.packageDescription }),
      ...(data.packageCategory && { packageCategory: data.packageCategory }),
      ...(data.packageValue !== undefined && { packageValue: data.packageValue }),
      ...(data.selectedPriority && { selectedPriority: data.selectedPriority }),
      ...(data.specialInstructions && { specialInstructions: data.specialInstructions }),
      ...(data.notes && { notes: data.notes }),
    }));
  }, []);

  return {
    values,
    errors,
    magicFill,
    setCustomerName: useCallback((value: string) => {
      setValues(prev => ({ ...prev, customerName: value }));
    }, []),
    setCustomerPhone: useCallback((value: string) => {
      setValues(prev => ({ ...prev, customerPhone: value }));
    }, []),
    setPickupAddress: useCallback((value: string) => {
      setValues(prev => ({ ...prev, pickupAddress: value }));
    }, []),
    setPickupCoordinates: useCallback((value: string) => {
      setValues(prev => ({ ...prev, pickupCoordinates: value }));
    }, []),
    setPickupTimeStart: useCallback((value: string) => {
      setValues(prev => ({ ...prev, pickupTimeStart: value }));
    }, []),
    setPickupTimeEnd: useCallback((value: string) => {
      setValues(prev => ({ ...prev, pickupTimeEnd: value }));
    }, []),
    setDeliveryAddress: useCallback((value: string) => {
      setValues(prev => ({ ...prev, deliveryAddress: value }));
    }, []),
    setDeliveryCoordinates: useCallback((value: string) => {
      setValues(prev => ({ ...prev, deliveryCoordinates: value }));
    }, []),
    setDeliveryTimeStart: useCallback((value: string) => {
      setValues(prev => ({ ...prev, deliveryTimeStart: value }));
    }, []),
    setDeliveryTimeEnd: useCallback((value: string) => {
      setValues(prev => ({ ...prev, deliveryTimeEnd: value }));
    }, []),
    setPackageWeight: useCallback((value: string) => {
      setValues(prev => ({ ...prev, packageWeight: value }));
    }, []),
    setPackageDimensions: useCallback((dimensions: { length: string; width: string; height: string }) => {
      setValues(prev => ({ ...prev, packageDimensions: dimensions }));
    }, []),
    setPackageDescription: useCallback((value: string) => {
      setValues(prev => ({ ...prev, packageDescription: value }));
    }, []),
    setPackageCategory: useCallback((value: string) => {
      setValues(prev => ({ ...prev, packageCategory: value }));
    }, []),
    setPackageValue: useCallback((value: string) => {
      setValues(prev => ({ ...prev, packageValue: value }));
    }, []),
    setRequiresSignature: useCallback((value: boolean) => {
      setValues(prev => ({ ...prev, requiresSignature: value }));
    }, []),
    setIsFragile: useCallback((value: boolean) => {
      setValues(prev => ({ ...prev, isFragile: value }));
    }, []),
    setSelectedPriority: useCallback((value: 'normal' | 'high' | 'urgent') => {
      setValues(prev => ({ ...prev, selectedPriority: value }));
    }, []),
    setSpecialInstructions: useCallback((value: string) => {
      setValues(prev => ({ ...prev, specialInstructions: value }));
    }, []),
    setNotes: useCallback((value: string) => {
      setValues(prev => ({ ...prev, notes: value }));
    }, []),
    validateForm,
    validateField,
    clearErrors,
    resetForm,
  };
};

export default useShipmentForm;
