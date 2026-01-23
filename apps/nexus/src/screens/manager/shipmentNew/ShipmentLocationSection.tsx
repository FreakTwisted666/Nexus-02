/**
 * NEXUS Fleet Management Platform
 *
 * Component: ShipmentLocationSection
 *
 * Reusable form section for location details.
 * Used for both pickup and delivery locations with customizable styling.
 *
 * @module apps/nexus/src/screens/manager/shipmentNew/ShipmentLocationSection
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MapPin, Clock } from 'lucide-react-native';
import { TextField } from './Fields';
import type { ShipmentFormErrors } from './types';

export interface ShipmentLocationSectionProps {
  /** Section title */
  title: string;

  /** Icon color for the header */
  iconColor: string;

  /** Additional container class for styling */
  containerClassName?: string;

  /** Address field label */
  addressLabel: string;

  /** Address field value */
  addressValue: string;

  /** Set address value */
  setAddressValue: (value: string) => void;

  /** Address error */
  addressError?: string;

  /** Coordinates field label */
  coordsLabel?: string;

  /** Coordinates field value */
  coordsValue: string;

  /** Set coordinates value */
  setCoordsValue: (value: string) => void;

  /** Coordinates error */
  coordsError?: string;

  /** Coordinates placeholder */
  coordsPlaceholder: string;

  /** Time start label */
  timeStartLabel: string;

  /** Time start value */
  timeStartValue: string;

  /** Time start error */
  timeStartError?: string;

  /** Time start field identifier */
  timeStartField: string;

  /** Time end label */
  timeEndLabel: string;

  /** Time end value */
  timeEndValue: string;

  /** Time end error */
  timeEndError?: string;

  /** Time end field identifier */
  timeEndField: string;

  /** Current errors object */
  errors: ShipmentFormErrors;

  /** Open date time picker */
  openDateTimePicker: (field: string) => void;
}

/**
 * ShipmentLocationSection Component
 *
 * Reusable section for pickup or delivery location details.
 *
 * @example
 * ```tsx
 * <ShipmentLocationSection
 *   title="Pickup Details"
 *   iconColor="#10B981"
 *   addressLabel="Pickup Address"
 *   addressValue={values.pickupAddress}
 *   setAddressValue={form.setPickupAddress}
 *   coordsValue={values.pickupCoordinates}
 *   setCoordsValue={form.setPickupCoordinates}
 *   coordsPlaceholder="e.g., 14.5995, 120.9842"
 *   timeStartField="pickupStart"
 *   timeEndField="pickupEnd"
 *   errors={errors}
 *   openDateTimePicker={openDateTimePicker}
 *   // ... other props
 * />
 * ```
 */
export const ShipmentLocationSection: React.FC<ShipmentLocationSectionProps> = React.memo(({
  title,
  iconColor,
  addressLabel,
  addressValue,
  setAddressValue,
  addressError,
  coordsValue,
  setCoordsValue,
  coordsError,
  coordsPlaceholder,
  timeStartLabel,
  timeStartValue,
  timeStartError,
  timeStartField,
  timeEndLabel,
  timeEndValue,
  timeEndError,
  timeEndField,
  errors,
  openDateTimePicker,
}) => {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <MapPin size={18} color={iconColor} strokeWidth={2.5} />
        <Text style={styles.title}>{title}</Text>
      </View>

      {/* Form Fields */}
      <View style={styles.sectionContainer}>
        <TextField
          label={addressLabel}
          value={addressValue}
          onChangeText={setAddressValue}
          error={addressError}
          placeholder="Enter street address, city, province"
          icon={MapPin}
          testID={`${title.toLowerCase().replace(' ', '-')}-address`}
          multiline
        />

        <TextField
          label="Coordinates (Lat, Lng)"
          value={coordsValue}
          onChangeText={setCoordsValue}
          error={coordsError}
          placeholder={coordsPlaceholder}
          icon={MapPin}
          testID={`${title.toLowerCase().replace(' ', '-')}-coordinates`}
          keyboardType="decimal-pad"
        />

        {/* Time Fields */}
        <View style={styles.timeRow}>
          <View style={styles.timeField}>
            <Text style={styles.timeLabel}>{timeStartLabel}</Text>
            <TouchableOpacity
              style={[
                styles.timeInput,
                timeStartError && styles.timeInputError,
              ]}
              onPress={() => openDateTimePicker(timeStartField)}
              testID={`${title.toLowerCase().replace(' ', '-')}-start-time`}
              activeOpacity={0.7}
            >
              <Clock size={16} color={timeStartValue ? '#0EA5E9' : '#94A3B8'} strokeWidth={2} />
              <Text
                style={[
                  styles.timeValue,
                  !timeStartValue && styles.timePlaceholder,
                ]}
                numberOfLines={1}
              >
                {timeStartValue || 'Select time'}
              </Text>
            </TouchableOpacity>
            {timeStartError && (
              <Text style={styles.fieldError}>{timeStartError}</Text>
            )}
          </View>

          <View style={styles.timeField}>
            <Text style={styles.timeLabel}>{timeEndLabel}</Text>
            <TouchableOpacity
              style={[
                styles.timeInput,
                timeEndError && styles.timeInputError,
              ]}
              onPress={() => openDateTimePicker(timeEndField)}
              testID={`${title.toLowerCase().replace(' ', '-')}-end-time`}
              activeOpacity={0.7}
            >
              <Clock size={16} color={timeEndValue ? '#0EA5E9' : '#94A3B8'} strokeWidth={2} />
              <Text
                style={[
                  styles.timeValue,
                  !timeEndValue && styles.timePlaceholder,
                ]}
                numberOfLines={1}
              >
                {timeEndValue || 'Select time'}
              </Text>
            </TouchableOpacity>
            {timeEndError && (
              <Text style={styles.fieldError}>{timeEndError}</Text>
            )}
          </View>
        </View>
      </View>
    </View>
  );
});

ShipmentLocationSection.displayName = 'ShipmentLocationSection';

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },

  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },

  sectionContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
  },

  timeRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },

  timeField: {
    flex: 1,
  },

  timeLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },

  timeInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 46,
    gap: 10,
  },

  timeInputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },

  timeValue: {
    flex: 1,
    fontSize: 14,
    color: '#1E293B',
  },

  timePlaceholder: {
    color: '#94A3B8',
  },

  fieldError: {
    fontSize: 11,
    color: '#EF4444',
    marginTop: 3,
    marginLeft: 4,
  },
});

export default ShipmentLocationSection;
