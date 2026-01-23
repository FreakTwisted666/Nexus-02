/**
 * NEXUS Fleet Management Platform
 *
 * Component: ShipmentPackageSection
 *
 * Form section for package details.
 * Displays fields for weight, dimensions, description, category, value,
 * and options for signature and fragile items.
 *
 * @module apps/nexus/src/screens/manager/shipmentNew/ShipmentPackageSection
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Package, Box, DollarSign, ShieldAlert, GlassWater } from 'lucide-react-native';
import { TextField } from './Fields';
import type { ShipmentFormErrors } from './types';
import { PACKAGE_CATEGORIES } from './types';

export interface ShipmentPackageSectionProps {
  /** Package weight value */
  packageWeight: string;

  /** Set package weight */
  setPackageWeight: (value: string) => void;

  /** Package dimensions values */
  packageDimensions: {
    length: string;
    width: string;
    height: string;
  };

  /** Set package dimensions */
  setPackageDimensions: (dimensions: { length: string; width: string; height: string }) => void;

  /** Package description */
  packageDescription: string;

  /** Set package description */
  setPackageDescription: (value: string) => void;

  /** Package category */
  packageCategory: string;

  /** Set package category */
  setPackageCategory: (value: string) => void;

  /** Package value */
  packageValue: string;

  /** Set package value */
  setPackageValue: (value: string) => void;

  /** Requires signature */
  requiresSignature: boolean;

  /** Set requires signature */
  setRequiresSignature: (value: boolean) => void;

  /** Is fragile */
  isFragile: boolean;

  /** Set is fragile */
  setIsFragile: (value: boolean) => void;

  /** Current validation errors */
  errors: ShipmentFormErrors;
}

/**
 * ShipmentPackageSection Component
 *
 * Form section for package details.
 *
 * @example
 * ```tsx
 * <ShipmentPackageSection
 *   packageWeight={values.packageWeight}
 *   setPackageWeight={form.setPackageWeight}
 *   packageDimensions={values.packageDimensions}
 *   setPackageDimensions={form.setPackageDimensions}
 *   // ... other props
 * />
 * ```
 */
export const ShipmentPackageSection: React.FC<ShipmentPackageSectionProps> = React.memo(({
  packageWeight,
  setPackageWeight,
  packageDimensions,
  setPackageDimensions,
  packageDescription,
  setPackageDescription,
  packageCategory,
  setPackageCategory,
  packageValue,
  setPackageValue,
  requiresSignature,
  setRequiresSignature,
  isFragile,
  setIsFragile,
  errors,
}) => {
  const [showCategoryDropdown, setShowCategoryDropdown] = React.useState(false);

  const updateDimension = (field: 'length' | 'width' | 'height', value: string) => {
    setPackageDimensions({
      ...packageDimensions,
      [field]: value,
    });
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Package size={18} color="#0EA5E9" strokeWidth={2.5} />
        <Text style={styles.title}>Package Details</Text>
      </View>

      <View style={styles.sectionContainer}>
        {/* Weight */}
        <TextField
          label="Weight (kg)"
          value={packageWeight}
          onChangeText={setPackageWeight}
          error={errors.packageWeight}
          placeholder="e.g., 5.2"
          icon={Box}
          testID="package-weight-input"
          keyboardType="decimal-pad"
        />

        {/* Dimensions */}
        <View style={styles.dimensionsRow}>
          <View style={styles.dimensionField}>
            <Text style={styles.dimensionLabel}>Length (cm)</Text>
            <View style={styles.dimensionInput}>
              <TextField
                value={packageDimensions.length}
                onChangeText={(value) => updateDimension('length', value)}
                error={errors.packageDimensions}
                placeholder="0"
                testID="dimension-length-input"
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          <View style={styles.dimensionField}>
            <Text style={styles.dimensionLabel}>Width (cm)</Text>
            <View style={styles.dimensionInput}>
              <TextField
                value={packageDimensions.width}
                onChangeText={(value) => updateDimension('width', value)}
                placeholder="0"
                testID="dimension-width-input"
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          <View style={styles.dimensionField}>
            <Text style={styles.dimensionLabel}>Height (cm)</Text>
            <View style={styles.dimensionInput}>
              <TextField
                value={packageDimensions.height}
                onChangeText={(value) => updateDimension('height', value)}
                placeholder="0"
                testID="dimension-height-input"
                keyboardType="decimal-pad"
              />
            </View>
          </View>
        </View>

        {/* Description */}
        <TextField
          label="Description"
          value={packageDescription}
          onChangeText={setPackageDescription}
          error={errors.packageDescription}
          placeholder="e.g., Electronics - Laptop"
          icon={Package}
          testID="package-description-input"
          multiline
        />

        {/* Category */}
        <View style={styles.fieldContainer}>
          <Text style={styles.label}>Category (Optional)</Text>
          <TouchableOpacity
            style={styles.dropdownButton}
            onPress={() => setShowCategoryDropdown(!showCategoryDropdown)}
            testID="package-category-dropdown"
            activeOpacity={0.7}
          >
            <Text style={packageCategory ? styles.dropdownValue : styles.dropdownPlaceholder}>
              {packageCategory || 'Select category'}
            </Text>
            <Text style={styles.dropdownArrow}>▼</Text>
          </TouchableOpacity>

          {showCategoryDropdown && (
            <View style={styles.dropdownList}>
              <ScrollView style={styles.dropdownScroll} nestedScrollEnabled>
                {PACKAGE_CATEGORIES.map((category) => (
                  <TouchableOpacity
                    key={category}
                    style={styles.dropdownItem}
                    onPress={() => {
                      setPackageCategory(category);
                      setShowCategoryDropdown(false);
                    }}
                    testID={`category-${category.toLowerCase().replace(' ', '-')}`}
                  >
                    <Text style={styles.dropdownItemText}>{category}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        {/* Value */}
        <TextField
          label="Declared Value (PHP) - Optional"
          value={packageValue}
          onChangeText={setPackageValue}
          placeholder="e.g., 15000"
          icon={DollarSign}
          testID="package-value-input"
          keyboardType="decimal-pad"
        />

        {/* Options */}
        <View style={styles.optionsContainer}>
          {/* Requires Signature */}
          <TouchableOpacity
            style={[
              styles.optionButton,
              requiresSignature && styles.optionButtonActive,
            ]}
            onPress={() => setRequiresSignature(!requiresSignature)}
            testID="signature-toggle"
            activeOpacity={0.7}
          >
            <ShieldAlert
              size={18}
              color={requiresSignature ? '#0EA5E9' : '#64748B'}
              strokeWidth={2}
            />
            <View style={styles.optionTextContainer}>
              <Text style={[
                styles.optionLabel,
                requiresSignature && styles.optionLabelActive,
              ]}>
                Requires Signature
              </Text>
              <Text style={styles.optionDescription}>
                Recipient must sign upon delivery
              </Text>
            </View>
            <View style={[
              styles.checkbox,
              requiresSignature && styles.checkboxActive,
            ]}>
              {requiresSignature && <Text style={styles.checkmark}>✓</Text>}
            </View>
          </TouchableOpacity>

          {/* Fragile */}
          <TouchableOpacity
            style={[
              styles.optionButton,
              isFragile && styles.optionButtonActive,
            ]}
            onPress={() => setIsFragile(!isFragile)}
            testID="fragile-toggle"
            activeOpacity={0.7}
          >
            <GlassWater
              size={18}
              color={isFragile ? '#EF4444' : '#64748B'}
              strokeWidth={2}
            />
            <View style={styles.optionTextContainer}>
              <Text style={[
                styles.optionLabel,
                isFragile && styles.optionLabelActive,
              ]}>
                Fragile Item
              </Text>
              <Text style={styles.optionDescription}>
                Handle with care
              </Text>
            </View>
            <View style={[
              styles.checkbox,
              isFragile && styles.checkboxActiveDanger,
            ]}>
              {isFragile && <Text style={styles.checkmark}>✓</Text>}
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
});

ShipmentPackageSection.displayName = 'ShipmentPackageSection';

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

  dimensionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },

  dimensionField: {
    flex: 1,
  },

  dimensionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },

  dimensionInput: {
    minHeight: 46,
  },

  fieldContainer: {
    marginBottom: 16,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },

  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 46,
  },

  dropdownValue: {
    fontSize: 15,
    color: '#1E293B',
  },

  dropdownPlaceholder: {
    fontSize: 15,
    color: '#94A3B8',
  },

  dropdownArrow: {
    fontSize: 12,
    color: '#64748B',
  },

  dropdownList: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 4,
    maxHeight: 180,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },

  dropdownScroll: {
    maxHeight: 180,
  },

  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  dropdownItemText: {
    fontSize: 14,
    color: '#334155',
  },

  optionsContainer: {
    gap: 10,
  },

  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 12,
  },

  optionButtonActive: {
    backgroundColor: '#F0F9FF',
    borderColor: '#0EA5E9',
  },

  optionTextContainer: {
    flex: 1,
  },

  optionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },

  optionLabelActive: {
    color: '#0EA5E9',
  },

  optionDescription: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },

  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },

  checkboxActive: {
    backgroundColor: '#0EA5E9',
    borderColor: '#0EA5E9',
  },

  checkboxActiveDanger: {
    backgroundColor: '#EF4444',
    borderColor: '#EF4444',
  },

  checkmark: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default ShipmentPackageSection;
