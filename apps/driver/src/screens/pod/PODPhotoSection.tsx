import React from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import { Camera, RotateCcw, Trash2 } from 'lucide-react-native';

type Props = {
  capturedPhoto: string | null;
  onOpenCamera: () => void;
  onRetake: () => void;
  onRemove: () => void;
  helperText?: string;
};

export function PODPhotoSection({
  capturedPhoto,
  onOpenCamera,
  onRetake,
  onRemove,
  helperText,
}: Props) {
  return (
    <View className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 mb-6">
      <Text className="text-slate-900 text-lg font-bold mb-4">Delivery Photo</Text>

      {!capturedPhoto ? (
        <TouchableOpacity
          className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-8 items-center justify-center"
          onPress={onOpenCamera}
        >
          <Camera size={48} color="#94a3b8" />
          <Text className="text-slate-500 font-medium mt-3">Tap to capture delivery photo</Text>
          {helperText ? (
            <Text className="text-slate-400 text-sm mt-1">{helperText}</Text>
          ) : null}
        </TouchableOpacity>
      ) : (
        <>
          <Image
            source={{ uri: capturedPhoto }}
            className="w-full h-56 rounded-2xl mb-4"
            resizeMode="cover"
          />
          <View className="flex-row space-x-3">
            <TouchableOpacity
              className="flex-1 bg-slate-100 py-3 rounded-2xl flex-row items-center justify-center"
              onPress={onRetake}
            >
              <RotateCcw size={18} color="#475569" />
              <Text className="text-slate-700 font-semibold ml-2">Retake</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 bg-danger/10 py-3 rounded-2xl flex-row items-center justify-center"
              onPress={onRemove}
            >
              <Trash2 size={18} color="#EF4444" />
              <Text className="text-danger font-semibold ml-2">Remove</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}
