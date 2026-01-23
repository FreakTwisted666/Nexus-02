/**
 * NEXUS Fleet Management Platform
 *
 * Component: ShipmentNotesSection
 *
 * Form section for additional notes.
 * Displays a textarea for entering extra information about the shipment.
 *
 * @module apps/nexus/src/screens/manager/shipmentNew/ShipmentNotesSection
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FileText } from 'lucide-react-native';
import { TextField } from './Fields';
import type { ShipmentFormErrors } from './types';

export interface ShipmentNotesSectionProps {
  /** Current notes value */
  notes: string;

  /** Set notes */
  setNotes: (value: string) => void;

  /** Current validation errors */
  errors?: ShipmentFormErrors;
}

/**
 * ShipmentNotesSection Component
 *
 * Form section for additional notes about the shipment.
 *
 * @example
 * ```tsx
 * <ShipmentNotesSection
 *   notes={values.notes}
 *   setNotes={form.setNotes}
 * />
 * ```
 */
export const ShipmentNotesSection: React.FC<ShipmentNotesSectionProps> = React.memo(({
  notes,
  setNotes,
  errors,
}) => {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <FileText size={18} color="#6366F1" strokeWidth={2.5} />
        <Text style={styles.title}>Additional Notes</Text>
      </View>

      {/* Notes Field */}
      <View style={styles.sectionContainer}>
        <TextField
          label="Internal Notes (Optional)"
          value={notes}
          onChangeText={setNotes}
          error={errors?.notes}
          placeholder="Add any additional notes or special handling instructions..."
          icon={FileText}
          testID="notes-input"
          multiline
          numberOfLines={4}
        />
        <Text style={styles.hint}>
          These notes are for internal use and will not be visible to the customer.
        </Text>
      </View>
    </View>
  );
});

ShipmentNotesSection.displayName = 'ShipmentNotesSection';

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

  hint: {
    fontSize: 12,
    color: '#64748B',
    fontStyle: 'italic',
    marginTop: 8,
    marginLeft: 4,
  },
});

export default ShipmentNotesSection;
