/**
 * NEXUS Driver App - POD Photo Section Component
 *
 * Photo capture and preview section for proof of delivery.
 * Shows captured photo with options to retake or remove.
 *
 * @module src/screens/driver/pod/PODPhotoSection
 */

import React from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import { Camera, RotateCcw, Trash2, Package } from 'lucide-react-native';

// Props interface
interface PODPhotoSectionProps {
  capturedPhoto: string | null;
  onOpenCamera: () => void;
  onRetake: () => void;
  onRemove: () => void;
  helperText?: string;
}

/**
 * POD Photo Section Component
 *
 * @param props - Component props
 * @returns JSX component
 */
export function PODPhotoSection({
  capturedPhoto,
  onOpenCamera,
  onRetake,
  onRemove,
  helperText = 'Required - Must be within delivery zone',
}: PODPhotoSectionProps) {
  /**
   * Render empty state (no photo captured)
   */
  const renderEmptyState = () => (
    <TouchableOpacity
      className="bg-white p-6 rounded-3xl shadow-sm border-2 border-dashed border-slate-300 items-center justify-center"
      style={{ minHeight: 180 }}
      onPress={onOpenCamera}
      testID="photo-capture-button"
    >
      <View className="bg-primary/10 p-4 rounded-full mb-3">
        <Camera size={32} color="#0EA5E9" />
      </View>
      <Text className="text-slate-900 font-bold text-lg mb-1">Capture Delivery Photo</Text>
      <Text className="text-slate-500 text-sm text-center">{helperText}</Text>
    </TouchableOpacity>
  );

  /**
   * Render captured photo state
   */
  const renderCapturedState = () => (
    <View className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100">
      <View className="relative rounded-2xl overflow-hidden mb-4">
        <Image
          source={{ uri: capturedPhoto! }}
          className="w-full h-48"
          testID="captured-photo"
        />
        <View className="absolute top-2 right-2 bg-secondary/90 px-3 py-1 rounded-full">
          <Text className="text-white text-xs font-bold">Captured</Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View className="flex-row space-x-3">
        <TouchableOpacity
          className="flex-1 flex-row items-center justify-center py-3 px-4 bg-warning/10 rounded-xl border border-warning/20"
          onPress={onRetake}
          testID="retake-photo-button"
        >
          <RotateCcw size={18} color="#F59E0B" />
          <Text className="text-warning font-semibold ml-2">Retake</Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="flex-1 flex-row items-center justify-center py-3 px-4 bg-danger/10 rounded-xl border border-danger/20"
          onPress={onRemove}
          testID="remove-photo-button"
        >
          <Trash2 size={18} color="#EF4444" />
          <Text className="text-danger font-semibold ml-2">Remove</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View className="mb-6" testID="pod-photo-section">
      {/* Section Header */}
      <View className="flex-row items-center mb-3">
        <Package size={20} color="#0EA5E9" />
        <Text className="text-slate-900 text-lg font-bold ml-2">Delivery Photo</Text>
        <Text className="text-danger ml-auto font-bold">*</Text>
      </View>

      {capturedPhoto ? renderCapturedState() : renderEmptyState()}
    </View>
  );
}
