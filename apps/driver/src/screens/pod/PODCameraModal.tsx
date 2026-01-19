import React from 'react';
import { Text, TouchableOpacity, View, Modal } from 'react-native';
import { CameraView, CameraType } from 'expo-camera';
import { RotateCcw, Upload, WifiOff, X } from 'lucide-react-native';

type Props = {
  visible: boolean;
  onClose: () => void;
  facing: CameraType;
  onFlip: () => void;
  onCapture: () => void;
  canCapture: boolean;
  withinGeofence: boolean;
  cameraPermissionGranted: boolean | null | undefined;
  onRequestPermission: () => void;
  cameraRef: React.RefObject<any>;
};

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
}: Props) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black">
        {cameraPermissionGranted ? (
          <>
            <CameraView ref={cameraRef} className="flex-1" facing={facing} />
            <View className="absolute top-12 left-4 right-4 flex-row justify-between items-center">
              <TouchableOpacity onPress={onClose} className="bg-black/50 p-3 rounded-full">
                <X size={24} color="white" />
              </TouchableOpacity>
              <TouchableOpacity onPress={onFlip} className="bg-black/50 p-3 rounded-full">
                <RotateCcw size={24} color="white" />
              </TouchableOpacity>
            </View>
            <View className="absolute bottom-8 left-4 right-4 items-center">
              {!withinGeofence && (
                <View className="bg-warning/20 px-4 py-2 rounded-full mb-4 flex-row items-center">
                  <WifiOff size={16} color="#F59E0B" />
                  <Text className="text-warning font-medium ml-2">
                    Move within delivery zone to submit
                  </Text>
                </View>
              )}
              <TouchableOpacity
                disabled={!canCapture}
                className={`w-20 h-20 rounded-full items-center justify-center ${
                  canCapture ? 'bg-white' : 'bg-slate-500'
                }`}
                onPress={onCapture}
              >
                <Upload size={28} color={canCapture ? '#0f172a' : '#e2e8f0'} />
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <View className="flex-1 items-center justify-center px-6">
            <Text className="text-white text-lg font-bold mb-3">Camera access required</Text>
            <Text className="text-slate-300 text-center mb-6">
              Camera permission is required to capture delivery photos
            </Text>
            <TouchableOpacity className="bg-primary px-5 py-3 rounded-xl" onPress={onRequestPermission}>
              <Text className="text-white font-bold">Grant Permission</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Modal>
  );
}
