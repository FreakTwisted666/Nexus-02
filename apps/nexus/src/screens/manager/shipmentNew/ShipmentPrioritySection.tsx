/**
 * NEXUS Fleet Management Platform
 *
 * Component: ShipmentPrioritySection
 *
 * Form section for selecting shipment priority.
 * Displays three priority options: Normal, High, and Urgent.
 *
 * @module apps/nexus/src/screens/manager/shipmentNew/ShipmentPrioritySection
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Flag } from 'lucide-react-native';
import { PRIORITY_OPTIONS } from './types';

export type ShipmentPriority = 'normal' | 'high' | 'urgent';

export interface ShipmentPrioritySectionProps {
  /** Currently selected priority */
  selectedPriority: ShipmentPriority;

  /** Set selected priority */
  setSelectedPriority: (value: ShipmentPriority) => void;
}

/**
 * ShipmentPrioritySection Component
 *
 * Form section for selecting shipment priority.
 *
 * @example
 * ```tsx
 * <ShipmentPrioritySection
 *   selectedPriority={values.selectedPriority}
 *   setSelectedPriority={form.setSelectedPriority}
 * />
 * ```
 */
export const ShipmentPrioritySection: React.FC<ShipmentPrioritySectionProps> = React.memo(({
  selectedPriority,
  setSelectedPriority,
}) => {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Flag size={18} color="#F59E0B" strokeWidth={2.5} />
        <Text style={styles.title}>Priority Level</Text>
      </View>

      {/* Priority Options */}
      <View style={styles.optionsContainer}>
        {PRIORITY_OPTIONS.map((option) => {
          const isSelected = selectedPriority === option.value;
          return (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.optionButton,
                { borderColor: option.color },
                isSelected && { backgroundColor: option.color + '15' },
              ]}
              onPress={() => setSelectedPriority(option.value)}
              testID={`priority-${option.value}`}
              activeOpacity={0.7}
            >
              <View style={[
                styles.radioCircle,
                { borderColor: option.color },
                isSelected && { backgroundColor: option.color },
              ]}>
                {isSelected && <View style={styles.radioDot} />}
              </View>

              <View style={styles.optionTextContainer}>
                <Text style={[
                  styles.optionLabel,
                  isSelected && { color: option.color },
                ]}>
                  {option.label}
                </Text>
                <Text style={styles.optionDescription}>
                  {option.value === 'normal' && 'Standard delivery timeline'}
                  {option.value === 'high' && 'Expedited handling'}
                  {option.value === 'urgent' && 'Immediate dispatch priority'}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
});

ShipmentPrioritySection.displayName = 'ShipmentPrioritySection';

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

  optionsContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 8,
  },

  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 2,
    padding: 14,
    gap: 14,
    backgroundColor: '#FFFFFF',
  },

  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },

  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
  },

  optionTextContainer: {
    flex: 1,
  },

  optionLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#475569',
  },

  optionDescription: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
});

export default ShipmentPrioritySection;
