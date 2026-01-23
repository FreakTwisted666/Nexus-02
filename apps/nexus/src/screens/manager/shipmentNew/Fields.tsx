/**
 * NEXUS Fleet Management Platform
 *
 * Component: TextField
 *
 * Reusable text input component for the shipment form.
 * Provides consistent styling with NativeWind and supports
 * labels, error messages, icons, and multiline input.
 *
 * @module apps/nexus/src/screens/manager/shipmentNew/Fields
 */

import React from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TextInputProps,
} from 'react-native';
import { LucideIcon } from 'lucide-react-native';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  /**
   * Field label
   */
  label?: string;

  /**
   * Current value
   */
  value: string;

  /**
   * Value change handler
   */
  onChangeText: (text: string) => void;

  /**
   * Error message to display
   */
  error?: string;

  /**
   * Placeholder text
   */
  placeholder?: string;

  /**
   * Optional icon component
   */
  icon?: LucideIcon;

  /**
   * Enable multiline input
   */
  multiline?: boolean;

  /**
   * Number of lines for multiline
   */
  numberOfLines?: number;

  /**
   * Keyboard type
   */
  keyboardType?: TextInputProps['keyboardType'];

  /**
   * Test ID for testing
   */
  testID?: string;
}

/**
 * TextField Component
 *
 * Consistent text input with label, error message, and optional icon.
 *
 * @example
 * ```tsx
 * <TextField
 *   label="Customer Name"
 *   value={customerName}
 *   onChangeText={setCustomerName}
 *   error={errors.customerName}
 *   placeholder="Enter customer name"
 *   icon={User}
 * />
 * ```
 */
export const TextField: React.FC<TextFieldProps> = React.memo(
  ({
    label,
    value,
    onChangeText,
    error,
    placeholder,
    icon: Icon,
    multiline = false,
    numberOfLines = 1,
    keyboardType = 'default',
    testID,
    ...textInputProps
  }) => {
    return (
      <View style={styles.container}>
        {label && (
          <Text style={styles.label}>
            {label}
          </Text>
        )}

        <View style={[styles.inputContainer, error && styles.inputContainerError]}>
          {Icon && (
            <View style={styles.iconContainer}>
              <Icon size={18} color="#64748B" strokeWidth={2} />
            </View>
          )}

          <TextInput
            testID={testID}
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor="#94A3B8"
            multiline={multiline}
            numberOfLines={numberOfLines}
            keyboardType={keyboardType}
            style={[
              styles.input,
              Icon && styles.inputWithIcon,
              multiline && styles.inputMultiline,
              error && styles.inputError,
            ]}
            {...textInputProps}
          />
        </View>

        {error && (
          <Text style={styles.errorText} testID={`${testID}-error`}>
            {error}
          </Text>
        )}
      </View>
    );
  }
);

TextField.displayName = 'TextField';

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },

  inputContainer: {
    flexDirection: 'row',
    alignItems: multiline ? 'flex-start' : 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 46,
  },

  inputContainerError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },

  iconContainer: {
    marginRight: 10,
    marginTop: 12,
  },

  input: {
    flex: 1,
    fontSize: 15,
    color: '#1E293B',
    paddingVertical: 10,
  },

  inputWithIcon: {
    flex: 1,
  },

  inputMultiline: {
    minHeight: 80,
    textAlignVertical: 'top',
    paddingTop: 10,
  },

  inputError: {
    color: '#991B1B',
  },

  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 4,
    marginLeft: 4,
  },
});

export default TextField;
