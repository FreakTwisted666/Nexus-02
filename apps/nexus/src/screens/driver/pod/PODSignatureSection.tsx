/**
 * NEXUS Driver App - POD Signature Section Component
 *
 * Signature capture section using the shared SignaturePad component.
 * Includes validation and visual feedback for signature presence.
 *
 * @module src/screens/driver/pod/PODSignatureSection
 */

import React, { useState, useRef } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { PenTool, Eraser } from 'lucide-react-native';
import { SignaturePad } from '../../../components/SignaturePad';

// Props interface
interface PODSignatureSectionProps {
  onSignatureChange: (hasSignature: boolean) => void;
  onSignatureData: (data: string) => void;
  penColor?: string;
  penWidth?: number;
  height?: number;
  required?: boolean;
}

/**
 * POD Signature Section Component
 *
 * @param props - Component props
 * @returns JSX component
 */
export function PODSignatureSection({
  onSignatureChange,
  onSignatureData,
  penColor = '#000000',
  penWidth = 3,
  height = 160,
  required = true,
}: PODSignatureSectionProps) {
  const [hasSignature, setHasSignature] = useState<boolean>(false);
  const signatureRef = useRef<any>(null);

  /**
   * Handle signature change
   */
  const handleSignatureChange = (signature: string) => {
    const hasSig = Boolean(signature && signature.trim().length > 0);
    setHasSignature(hasSig);
    onSignatureChange(hasSig);
    if (hasSig) {
      onSignatureData(signature);
    }
  };

  /**
   * Clear signature
   */
  const handleClear = () => {
    signatureRef.current?.clear();
    setHasSignature(false);
    onSignatureChange(false);
  };

  return (
    <View className="mb-6" testID="pod-signature-section">
      {/* Section Header */}
      <View className="flex-row items-center mb-3">
        <PenTool size={20} color="#0EA5E9" />
        <Text className="text-slate-900 text-lg font-bold ml-2">Recipient Signature</Text>
        {required && <Text className="text-danger ml-auto font-bold">*</Text>}
      </View>

      {/* Signature Card */}
      <View className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100">
        {/* Signature Pad */}
        <View
          className="bg-slate-50 rounded-2xl overflow-hidden border-2 border-dashed border-slate-300"
          style={{ height }}
        >
          <SignaturePad
            ref={signatureRef}
            onSignatureChange={handleSignatureChange}
            penColor={penColor}
            penWidth={penWidth}
            backgroundColor="#f8fafc"
            placeholderText="Sign here"
            testID="signature-pad"
          />
        </View>

        {/* Action Bar */}
        <View className="flex-row items-center justify-between mt-3">
          {/* Status Indicator */}
          <View className="flex-row items-center">
            <View
              className={`w-3 h-3 rounded-full mr-2 ${
                hasSignature ? 'bg-secondary' : 'bg-slate-300'
              }`}
              testID="signature-status-indicator"
            />
            <Text className={`text-sm ${hasSignature ? 'text-secondary font-medium' : 'text-slate-500'}`}>
              {hasSignature ? 'Signature captured' : 'Waiting for signature...'}
            </Text>
          </View>

          {/* Clear Button */}
          {hasSignature && (
            <TouchableOpacity
              className="flex-row items-center px-3 py-2 bg-slate-100 rounded-xl"
              onPress={handleClear}
              testID="clear-signature-button"
            >
              <Eraser size={16} color="#64748b" />
              <Text className="text-slate-600 text-sm font-medium ml-1">Clear</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Helper Text */}
        {!hasSignature && (
          <Text className="text-slate-500 text-xs mt-2 text-center">
            Ask the recipient to sign above using their finger
          </Text>
        )}
      </View>
    </View>
  );
}
