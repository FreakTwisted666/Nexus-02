import React from 'react';
import { Text, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';

import type { TurnInstruction } from './types';

type Props = {
  visible: boolean;
  instructions: TurnInstruction[];
  formatDistance: (meters: number) => string;
};

export function TurnByTurnCard({ visible, instructions, formatDistance }: Props) {
  if (!visible || instructions.length === 0) {
    return null;
  }

  return (
    <View className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 mb-6">
      <Text className="text-slate-900 text-lg font-bold mb-4">Turn-by-Turn Directions</Text>
      {instructions.map((instruction, index) => (
        <View key={index} className="flex-row items-center mb-3">
          <View className="bg-primary/10 w-10 h-10 rounded-full items-center justify-center">
            <ArrowRight size={20} color="#0EA5E9" />
          </View>
          <View className="ml-3 flex-1">
            <Text className="text-slate-900 font-medium">{instruction.text}</Text>
            <Text className="text-slate-500 text-sm">{formatDistance(instruction.distance)}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

