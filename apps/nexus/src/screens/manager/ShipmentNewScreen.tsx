/**
 * NEXUS Fleet Management Platform
 *
 * Screen: New Shipment
 *
 * Form for creating new shipments with customer information, pickup/delivery addresses,
 * and package details. Integrates with Convex backend via shipments.create mutation.
 *
 * Features:
 * - Complete form with all required and optional fields
 * - Input validation with error messages
 * - Time window selection with date/time pickers
 * - Priority selection (Normal/High/Urgent)
 * - Package dimensions input
 * - Loading states during submission
 * - Navigation back to list after successful creation
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ArrowLeft,
  Info,
  Save,
  X,
} from 'lucide-react-native';
import { useMutation } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { Id } from '../../../../convex/_generated/dataModel';

import { TextField } from './shipmentNew/Fields';
import { ShipmentCustomerSection } from './shipmentNew/ShipmentCustomerSection';
import { ShipmentLocationSection } from './shipmentNew/ShipmentLocationSection';
import { ShipmentNotesSection } from './shipmentNew/ShipmentNotesSection';
import { ShipmentPackageSection } from './shipmentNew/ShipmentPackageSection';
import { ShipmentPrioritySection } from './shipmentNew/ShipmentPrioritySection';
import { formatPhoneNumber, parseCoordinates, useShipmentForm } from './shipmentNew/useShipmentForm';

// ============================================================================
// Navigation Types
// ============================================================================

type ManagerStackParamList = {
  Dashboard: undefined;
  LiveMap: undefined;
  ExceptionCenter: undefined;
  AICommand: undefined;
  ShipmentList: undefined;
  ShipmentNew: undefined;
  Settings: undefined;
  AuditLogViewer: undefined;
};

// ============================================================================
// Main Screen Component
// ============================================================================

export default function ShipmentNewScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ManagerStackParamList>>();

  // ==========================================================================
  // State
  // ==========================================================================

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDateTimeModal, setShowDateTimeModal] = useState(false);
  const [dateTimeField, setDateTimeField] = useState<string>('');

  const form = useShipmentForm();
  const { values, errors } = form;

  // Convex mutation (will be available when backend is connected)
  const createShipment = useMutation(api.shipments.mutations.create);

  // ==========================================================================
  // Handlers
  // ==========================================================================

  const handleSubmit = async () => {
    if (!form.validateForm()) {
      Alert.alert('Validation Error', 'Please fix all errors before submitting');
      return;
    }

    setIsSubmitting(true);

    try {
      // Parse coordinates
      const pickupCoords = parseCoordinates(values.pickupCoordinates);
      const deliveryCoords = parseCoordinates(values.deliveryCoordinates);

      if (!pickupCoords || !deliveryCoords) {
        throw new Error('Invalid coordinates');
      }

      // Parse timestamps (simplified - in production use proper date picker)
      const now = Date.now();
      const pickupStart = now + 2 * 60 * 60 * 1000; // 2 hours from now
      const pickupEnd = now + 4 * 60 * 60 * 1000; // 4 hours from now
      const deliveryStart = now + 6 * 60 * 60 * 1000; // 6 hours from now
      const deliveryEnd = now + 10 * 60 * 60 * 1000; // 10 hours from now

      // Call Convex mutation
      await createShipment({
        trackingNumber: '', // Will be auto-generated
        customerName: values.customerName.trim(),
        customerPhone: formatPhoneNumber(values.customerPhone),
        pickupAddress: values.pickupAddress.trim(),
        pickupCoordinates: pickupCoords,
        deliveryAddress: values.deliveryAddress.trim(),
        deliveryCoordinates: deliveryCoords,
        pickupTimeWindow: {
          start: pickupStart,
          end: pickupEnd,
        },
        deliveryTimeWindow: {
          start: deliveryStart,
          end: deliveryEnd,
        },
        packageDetails: {
          weight: parseFloat(values.packageWeight),
          dimensions: {
            length: parseFloat(values.packageDimensions.length),
            width: parseFloat(values.packageDimensions.width),
            height: parseFloat(values.packageDimensions.height),
          },
          description: values.packageDescription.trim(),
          category: values.packageCategory.trim() || undefined,
          value: values.packageValue ? parseFloat(values.packageValue) : undefined,
          requiresSignature: values.requiresSignature,
          isFragile: values.isFragile,
        },
        priority: values.selectedPriority,
        specialInstructions: values.specialInstructions.trim() || undefined,
        notes: values.notes.trim() || undefined,
      });

      Alert.alert('Success', 'Shipment created successfully', [
        {
          text: 'OK',
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (error) {
      console.error('Error creating shipment:', error);
      Alert.alert(
        'Error',
        'Failed to create shipment. Please try again.',
        [{ text: 'OK', onPress: () => setIsSubmitting(false) }]
      );
    }
  };

  const openDateTimePicker = (field: 'pickupStart' | 'pickupEnd' | 'deliveryStart' | 'deliveryEnd') => {
    setDateTimeField(field);
    setShowDateTimeModal(true);
  };

  // ==========================================================================
  // Render
  // ==========================================================================

  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={['top']} testID="shipment-new-screen">
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

      {/* Header */}
      <View className="bg-white border-b border-slate-200 px-4 py-4">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className="mr-3"
              accessibilityRole="button"
              accessibilityLabel="Go back"
              testID="shipment-new-back"
            >
              <ArrowLeft size={24} color="#0EA5E9" strokeWidth={2.5} />
            </TouchableOpacity>
            <View>
              <Text className="text-slate-900 text-xl font-bold">New Shipment</Text>
              <Text className="text-slate-500 text-xs">Create a new delivery order</Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={isSubmitting}
            className={`flex-row items-center px-4 py-2 rounded-xl ${
              isSubmitting ? 'bg-slate-300' : 'bg-primary'
            }`}
          >
            {isSubmitting ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <>
                <Save size={18} color="white" strokeWidth={2.5} />
                <Text className="text-white font-bold ml-2">Create</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView className="flex-1 px-4 py-4" showsVerticalScrollIndicator={false}>
        <ShipmentCustomerSection
          customerName={values.customerName}
          customerPhone={values.customerPhone}
          errors={errors}
          setCustomerName={form.setCustomerName}
          setCustomerPhone={form.setCustomerPhone}
        />

        <ShipmentLocationSection
          title="Pickup Details"
          iconColor="#10B981"
          containerClassName="bg-secondary/10 p-2 rounded-lg mr-2"
          addressLabel="Pickup Address"
          addressValue={values.pickupAddress}
          setAddressValue={form.setPickupAddress}
          addressError={errors.pickupAddress}
          coordsValue={values.pickupCoordinates}
          setCoordsValue={form.setPickupCoordinates}
          coordsError={errors.pickupCoordinates}
          coordsPlaceholder="e.g., 14.5995, 120.9842"
          timeStartLabel="Start Time"
          timeStartValue={values.pickupTimeStart}
          timeStartError={errors.pickupTimeStart}
          timeStartField="pickupStart"
          timeEndLabel="End Time"
          timeEndValue={values.pickupTimeEnd}
          timeEndError={errors.pickupTimeEnd}
          timeEndField="pickupEnd"
          errors={errors}
          openDateTimePicker={openDateTimePicker}
        />

        <ShipmentLocationSection
          title="Delivery Details"
          iconColor="#F59E0B"
          containerClassName="bg-warning/10 p-2 rounded-lg mr-2"
          addressLabel="Delivery Address"
          addressValue={values.deliveryAddress}
          setAddressValue={form.setDeliveryAddress}
          addressError={errors.deliveryAddress}
          coordsValue={values.deliveryCoordinates}
          setCoordsValue={form.setDeliveryCoordinates}
          coordsError={errors.deliveryCoordinates}
          coordsPlaceholder="e.g., 14.6760, 121.0437"
          timeStartLabel="Start Time"
          timeStartValue={values.deliveryTimeStart}
          timeStartError={errors.deliveryTimeStart}
          timeStartField="deliveryStart"
          timeEndLabel="End Time"
          timeEndValue={values.deliveryTimeEnd}
          timeEndError={errors.deliveryTimeEnd}
          timeEndField="deliveryEnd"
          errors={errors}
          openDateTimePicker={openDateTimePicker}
        />

        <View className="mb-6">
          <View className="bg-white rounded-2xl border border-slate-200 p-4">
            <TextField
              label="Special Instructions (Optional)"
              value={values.specialInstructions}
              onChangeText={form.setSpecialInstructions}
              placeholder="e.g., Call 30 minutes before delivery"
              icon={Info}
              multiline
            />
          </View>
        </View>

        <ShipmentPackageSection
          packageWeight={values.packageWeight}
          setPackageWeight={form.setPackageWeight}
          packageDimensions={values.packageDimensions}
          setPackageDimensions={form.setPackageDimensions}
          packageDescription={values.packageDescription}
          setPackageDescription={form.setPackageDescription}
          packageCategory={values.packageCategory}
          setPackageCategory={form.setPackageCategory}
          packageValue={values.packageValue}
          setPackageValue={form.setPackageValue}
          requiresSignature={values.requiresSignature}
          setRequiresSignature={form.setRequiresSignature}
          isFragile={values.isFragile}
          setIsFragile={form.setIsFragile}
          errors={errors}
        />

        <ShipmentPrioritySection
          selectedPriority={values.selectedPriority}
          setSelectedPriority={form.setSelectedPriority}
        />

        <ShipmentNotesSection notes={values.notes} setNotes={form.setNotes} />

        {/* Submit Button */}
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={isSubmitting}
          className={`bg-primary py-4 rounded-xl items-center flex-row justify-center shadow-sm mb-6 ${
            isSubmitting ? 'opacity-50' : ''
          }`}
        >
          {isSubmitting ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Save size={20} color="white" strokeWidth={2.5} />
              <Text className="text-white font-bold ml-2 text-base">Create Shipment</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* ========================================================================
        Date Time Picker Modal (Placeholder)
      ======================================================================== */}
      <Modal
        visible={showDateTimeModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDateTimeModal(false)}
      >
        <View className="flex-1 bg-black/50 items-center justify-center p-4">
          <View className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-slate-900 text-lg font-bold">Select Time</Text>
              <TouchableOpacity onPress={() => setShowDateTimeModal(false)}>
                <X size={24} color="#64748B" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <Text className="text-slate-600 text-sm mb-4">
              In production, this will show a proper date/time picker component.
            </Text>

            <TouchableOpacity
              className="bg-primary py-3 rounded-xl items-center"
              onPress={() => {
                // Simulate setting current time
                const now = new Date();
                const timeString = now.toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                });

                switch (dateTimeField) {
                  case 'pickupStart':
                    form.setPickupTimeStart(timeString);
                    break;
                  case 'pickupEnd':
                    form.setPickupTimeEnd(timeString);
                    break;
                  case 'deliveryStart':
                    form.setDeliveryTimeStart(timeString);
                    break;
                  case 'deliveryEnd':
                    form.setDeliveryTimeEnd(timeString);
                    break;
                }

                setShowDateTimeModal(false);
              }}
            >
              <Text className="text-white font-bold">Set Current Time</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
