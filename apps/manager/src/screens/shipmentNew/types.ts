export type PriorityLevel = 'normal' | 'high' | 'urgent';

export interface PackageDimensions {
  length: string;
  width: string;
  height: string;
}

export interface FormErrors {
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
  packageLength?: string;
  packageWidth?: string;
  packageHeight?: string;
  packageDescription?: string;
}

export type Coordinates = { lat: number; lng: number };

