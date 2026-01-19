import React from 'react';
import { Text, View } from 'react-native';

import { SignaturePad } from '../../components/SignaturePad';

type Props = {
  onSignatureChange: (hasSignature: boolean) => void;
  penColor?: string;
  penWidth?: number;
  height?: number;
};

export function PODSignatureSection({ onSignatureChange, penColor, penWidth, height }: Props) {
  return (
    <View className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 mb-6">
      <Text className="text-slate-900 text-lg font-bold mb-4">Receiver Signature</Text>
      <SignaturePad
        onSignatureChange={onSignatureChange}
        penColor={penColor}
        penWidth={penWidth}
        height={height}
      />
    </View>
  );
}
