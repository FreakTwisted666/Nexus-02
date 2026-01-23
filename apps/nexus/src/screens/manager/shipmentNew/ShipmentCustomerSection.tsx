/**
 * NEXUS Fleet Management Platform
 *
 * Component: ShipmentCustomerSection
 *
 * Form section for customer information.
 * Displays fields for customer name and phone number.
 *
 * @module apps/nexus/src/screens/manager/shipmentNew/ShipmentCustomerSection
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { User, Phone } from 'lucide-react-native';
import { TextField } from './Fields';
import type { ShipmentFormErrors } from './types';

export interface ShipmentCustomerSectionProps {
  /** Current customer name value */
  customerName: string;

  /** Current customer phone value */
  customerPhone: string;

  /** Current validation errors */
  errors: ShipmentFormErrors;

  /** Set customer name */
  setCustomerName: (value: string) => void;

  /** Set customer phone */
  setCustomerPhone: (value: string) => void;
}

/**
 * ShipmentCustomerSection Component
 *
 * Form section for customer information.
 *
 * @example
 * ```tsx
 * <ShipmentCustomerSection
 *   customerName={values.customerName}
 *   customerPhone={values.customerPhone}
 *   errors={errors}
 *   setCustomerName={form.setCustomerName}
 *   setCustomerPhone={form.setCustomerPhone}
 * />
 * ```
 */
export const ShipmentCustomerSection: React.FC<ShipmentCustomerSectionProps> = React.memo(({
  customerName,
  customerPhone,
  errors,
  setCustomerName,
  setCustomerPhone,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.sectionContainer}>
        <TextField
          label="Customer Name"
          value={customerName}
          onChangeText={setCustomerName}
          error={errors.customerName}
          placeholder="e.g., Juan Dela Cruz"
          icon={User}
          testID="customer-name-input"
          autoCapitalize="words"
        />

        <TextField
          label="Customer Phone"
          value={customerPhone}
          onChangeText={setCustomerPhone}
          error={errors.customerPhone}
          placeholder="e.g., +63 912 345 6789"
          icon={Phone}
          testID="customer-phone-input"
          keyboardType="phone-pad"
          autoCapitalize="none"
        />
      </View>
    </View>
  );
});

ShipmentCustomerSection.displayName = 'ShipmentCustomerSection';

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },

  sectionContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
  },
});

export default ShipmentCustomerSection;
