import { useCallback, useMemo, useState } from 'react';

import type { Coordinates, FormErrors, PackageDimensions, PriorityLevel } from './types';

const PH_PHONE_REGEX = /^\+639\d{9}$/;

export function validatePhoneNumber(phone: string): boolean {
  return PH_PHONE_REGEX.test(phone.trim());
}

export function formatPhoneNumber(phone: string): string {
  const trimmed = phone.trim();
  if (trimmed.startsWith('9') && trimmed.length === 10) {
    return `+63${trimmed}`;
  }
  if (trimmed.startsWith('09') && trimmed.length === 11) {
    return `+63${trimmed.slice(1)}`;
  }
  if (trimmed.startsWith('63') && trimmed.length === 12) {
    return `+${trimmed}`;
  }
  return trimmed;
}

export function parseCoordinates(input: string): Coordinates | null {
  const parts = input
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length !== 2) {
    return null;
  }

  const lat = Number(parts[0]);
  const lng = Number(parts[1]);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }

  // Philippine coordinate bounds (broad)
  if (lat < 4 || lat > 22 || lng < 116 || lng > 128) {
    return null;
  }

  return { lat, lng };
}

export function useShipmentForm() {
  const [selectedPriority, setSelectedPriority] = useState<PriorityLevel>('normal');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  const [pickupAddress, setPickupAddress] = useState('');
  const [pickupCoordinates, setPickupCoordinates] = useState('');
  const [pickupTimeStart, setPickupTimeStart] = useState('');
  const [pickupTimeEnd, setPickupTimeEnd] = useState('');

  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryCoordinates, setDeliveryCoordinates] = useState('');
  const [deliveryTimeStart, setDeliveryTimeStart] = useState('');
  const [deliveryTimeEnd, setDeliveryTimeEnd] = useState('');

  const [packageWeight, setPackageWeight] = useState('');
  const [packageDimensions, setPackageDimensions] = useState<PackageDimensions>({
    length: '',
    width: '',
    height: '',
  });
  const [packageDescription, setPackageDescription] = useState('');
  const [packageCategory, setPackageCategory] = useState('');
  const [packageValue, setPackageValue] = useState('');
  const [requiresSignature, setRequiresSignature] = useState(true);
  const [isFragile, setIsFragile] = useState(false);

  const [specialInstructions, setSpecialInstructions] = useState('');
  const [notes, setNotes] = useState('');

  const [errors, setErrors] = useState<FormErrors>({});

  const clearError = useCallback((field: keyof FormErrors) => {
    setErrors((prev) => {
      if (!(field in prev)) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const validateForm = useCallback((): boolean => {
    const newErrors: FormErrors = {};
    let isValid = true;

    if (!customerName.trim()) {
      newErrors.customerName = 'Customer name is required';
      isValid = false;
    }

    if (!customerPhone.trim()) {
      newErrors.customerPhone = 'Phone number is required';
      isValid = false;
    } else if (!validatePhoneNumber(formatPhoneNumber(customerPhone))) {
      newErrors.customerPhone = 'Invalid Philippine phone number (e.g., +639123456789)';
      isValid = false;
    }

    if (!pickupAddress.trim()) {
      newErrors.pickupAddress = 'Pickup address is required';
      isValid = false;
    }

    if (!pickupCoordinates.trim()) {
      newErrors.pickupCoordinates = 'Pickup coordinates are required';
      isValid = false;
    } else if (!parseCoordinates(pickupCoordinates)) {
      newErrors.pickupCoordinates = 'Invalid coordinates format (e.g., 14.5995, 120.9842)';
      isValid = false;
    }

    if (!deliveryAddress.trim()) {
      newErrors.deliveryAddress = 'Delivery address is required';
      isValid = false;
    }

    if (!deliveryCoordinates.trim()) {
      newErrors.deliveryCoordinates = 'Delivery coordinates are required';
      isValid = false;
    } else if (!parseCoordinates(deliveryCoordinates)) {
      newErrors.deliveryCoordinates = 'Invalid coordinates format (e.g., 14.6760, 121.0437)';
      isValid = false;
    }

    if (!pickupTimeStart.trim()) {
      newErrors.pickupTimeStart = 'Pickup start time is required';
      isValid = false;
    }
    if (!pickupTimeEnd.trim()) {
      newErrors.pickupTimeEnd = 'Pickup end time is required';
      isValid = false;
    }
    if (!deliveryTimeStart.trim()) {
      newErrors.deliveryTimeStart = 'Delivery start time is required';
      isValid = false;
    }
    if (!deliveryTimeEnd.trim()) {
      newErrors.deliveryTimeEnd = 'Delivery end time is required';
      isValid = false;
    }

    if (!packageWeight.trim()) {
      newErrors.packageWeight = 'Package weight is required';
      isValid = false;
    } else if (Number(packageWeight) <= 0) {
      newErrors.packageWeight = 'Weight must be greater than 0';
      isValid = false;
    }

    if (!packageDimensions.length.trim()) {
      newErrors.packageLength = 'Length is required';
      isValid = false;
    } else if (Number(packageDimensions.length) <= 0) {
      newErrors.packageLength = 'Length must be greater than 0';
      isValid = false;
    }

    if (!packageDimensions.width.trim()) {
      newErrors.packageWidth = 'Width is required';
      isValid = false;
    } else if (Number(packageDimensions.width) <= 0) {
      newErrors.packageWidth = 'Width must be greater than 0';
      isValid = false;
    }

    if (!packageDimensions.height.trim()) {
      newErrors.packageHeight = 'Height is required';
      isValid = false;
    } else if (Number(packageDimensions.height) <= 0) {
      newErrors.packageHeight = 'Height must be greater than 0';
      isValid = false;
    }

    if (!packageDescription.trim()) {
      newErrors.packageDescription = 'Package description is required';
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  }, [
    customerName,
    customerPhone,
    deliveryAddress,
    deliveryCoordinates,
    deliveryTimeEnd,
    deliveryTimeStart,
    packageDescription,
    packageDimensions.height,
    packageDimensions.length,
    packageDimensions.width,
    packageWeight,
    pickupAddress,
    pickupCoordinates,
    pickupTimeEnd,
    pickupTimeStart,
  ]);

  const values = useMemo(
    () => ({
      selectedPriority,
      customerName,
      customerPhone,
      pickupAddress,
      pickupCoordinates,
      pickupTimeStart,
      pickupTimeEnd,
      deliveryAddress,
      deliveryCoordinates,
      deliveryTimeStart,
      deliveryTimeEnd,
      packageWeight,
      packageDimensions,
      packageDescription,
      packageCategory,
      packageValue,
      requiresSignature,
      isFragile,
      specialInstructions,
      notes,
    }),
    [
      selectedPriority,
      customerName,
      customerPhone,
      pickupAddress,
      pickupCoordinates,
      pickupTimeStart,
      pickupTimeEnd,
      deliveryAddress,
      deliveryCoordinates,
      deliveryTimeStart,
      deliveryTimeEnd,
      packageWeight,
      packageDimensions,
      packageDescription,
      packageCategory,
      packageValue,
      requiresSignature,
      isFragile,
      specialInstructions,
      notes,
    ]
  );

  return {
    values,
    errors,
    clearError,
    validateForm,
    setSelectedPriority,
    setCustomerName,
    setCustomerPhone,
    setPickupAddress,
    setPickupCoordinates,
    setPickupTimeStart,
    setPickupTimeEnd,
    setDeliveryAddress,
    setDeliveryCoordinates,
    setDeliveryTimeStart,
    setDeliveryTimeEnd,
    setPackageWeight,
    setPackageDimensions,
    setPackageDescription,
    setPackageCategory,
    setPackageValue,
    setRequiresSignature,
    setIsFragile,
    setSpecialInstructions,
    setNotes,
  };
}
