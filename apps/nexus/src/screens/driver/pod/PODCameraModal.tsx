/**
 * NEXUS Driver App - POD Camera Modal Component
 *
 * Camera modal for capturing delivery proof photos.
 * Includes camera controls, geofence status indicator, and permission handling.
 *
 * @module src/screens/driver/pod/PODCameraModal
 */

import React, { useRef } from 'react';
import { View, Text, TouchableOpacity, Modal, ActivityIndicator } from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { Camera, FlipHorizontal, X } from 'lucide-react-native';

// Props interface
interface PODCameraModalProps {
  visible: boolean;
  onClose: () => void;
  facing: CameraType;
  onFlip: () => void;
  onCapture: () => void;
  canCapture: boolean;
  withinGeofence: boolean;
  cameraPermissionGranted: boolean;
  onRequestPermission: () => void;
  cameraRef: React.RefObject<any>;
}

/**
 * POD Camera Modal Component
 *
 * @param props - Component props
 * @returns JSX component
 */
export function PODCameraModal({
  visible,
  onClose,
  facing,
  onFlip,
  onCapture,
  canCapture,
  withinGeofence,
  cameraPermissionGranted,
  onRequestPermission,
  cameraRef,
}: PODCameraModalProps) {
  /**
   * Render permission request UI
   */
  const renderPermissionRequest = () => (
    <View className="flex-1 bg-slate-900 justify-center items-center px-8">
      <Camera size={64} color="#0EA5E9" />
      <Text className="text-white text-xl font-bold mt-6 mb-3">Camera Access Required</Text>
      <Text className="text-slate-400 text-center text-sm mb-8">
        Camera permission is required to capture delivery proof photos
      </Text>
      <TouchableOpacity
        className="bg-primary px-8 py-4 rounded-2xl"
        onPress={onRequestPermission}
      >
        <Text className="text-white font-bold">Grant Permission</Text>
      </TouchableOpacity>
    </View>
  );

  /**
   * Render camera UI
   */
  const renderCamera = () => (
    <View className="flex-1 bg-black">
      <CameraView
        ref={cameraRef as any}
        facing={facing}
        className="flex-1"
      >
        {/* Geofence Status Overlay */}
        <View className={`absolute top-16 left-4 right-4 p-3 rounded-2xl ${
          withinGeofence
            ? 'bg-secondary/80'
            : 'bg-warning/80'
        }`}>
          <Text className={`text-sm font-bold text-center ${
            withinGeofence ? 'text-white' : 'text-slate-900'
          }`}>
            {withinGeofence ? '✓ Within Delivery Zone' : '⚠ Outside Delivery Zone'}
          </Text>
        </View>

        {/* Camera Controls */}
        <View className="absolute bottom-0 left-0 right-0 flex-row items-center justify-between px-6 pb-12 pt-6 bg-gradient-to-t from-black/80 to-transparent">
          {/* Close Button */}
          <TouchableOpacity
            className="w-12 h-12 rounded-full bg-slate-800/80 items-center justify-center"
            onPress={onClose}
          >
            <X size={24} color="white" />
          </TouchableOpacity>

          {/* Capture Button */}
          <TouchableOpacity
            className={`w-20 h-20 rounded-full border-4 ${
              canCapture
                ? 'border-white bg-white/20'
                : 'border-slate-600 bg-slate-800/50'
            } items-center justify-center`}
            onPress={onCapture}
            disabled={!canCapture}
          >
            {canCapture ? (
              <View className="w-16 h-16 rounded-full bg-white" />
            ) : (
              <ActivityIndicator size="small" color="white" />
            )}
          </TouchableOpacity>

          {/* Flip Button */}
          <TouchableOpacity
            className="w-12 h-12 rounded-full bg-slate-800/80 items-center justify-center"
            onPress={onFlip}
          >
            <FlipHorizontal size={24} color="white" />
          </TouchableOpacity>
        </View>

        {/* Focus Frame Overlay */}
        <View className="absolute inset-0 items-center justify-center pointer-events-none">
          <View className="w-64 h-64 border-2 border-white/50 rounded-3xl" />
        </View>
      </CameraView>
    </View>
  );

  return (
    <Modal
      visible={visible}
      onRequestClose={onClose}
      animationType="slide"
      statusBarTranslucent
    >
      {!cameraPermissionGranted ? renderPermissionRequest() : renderCamera()}
    </Modal>
  );
}
