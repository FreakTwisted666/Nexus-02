import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { AlertCircle } from 'lucide-react-native';

import type { PriorityLevel } from './types';

const PRIORITY_OPTIONS: Array<{ value: PriorityLevel; label: string; color: string }> = [
  { value: 'normal', label: 'Normal', color: '#10B981' },
  { value: 'high', label: 'High', color: '#F59E0B' },
  { value: 'urgent', label: 'Urgent', color: '#EF4444' },
];

type Props = {
  selectedPriority: PriorityLevel;
  setSelectedPriority: (value: PriorityLevel) => void;
};

export function ShipmentPrioritySection({ selectedPriority, setSelectedPriority }: Props) {
  return (
    <View className="mb-6">
      <View className="flex-row items-center mb-3">
        <View className="bg-danger/10 p-2 rounded-lg mr-2">
          <AlertCircle size={18} color="#EF4444" strokeWidth={2.5} />
        </View>
        <Text className="text-slate-900 text-lg font-bold">Priority Level</Text>
      </View>

      <View className="bg-white rounded-2xl border border-slate-200 p-4">
        <View className="flex-row space-x-3">
          {PRIORITY_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option.value}
              className={`flex-1 p-3 rounded-xl border-2 ${
                selectedPriority === option.value
                  ? `border-[${option.color}] bg-[${option.color}]/10`
                  : 'border-slate-200 bg-slate-50'
              }`}
              onPress={() => setSelectedPriority(option.value)}
              style={
                selectedPriority === option.value
                  ? { borderColor: option.color, backgroundColor: `${option.color}10` }
                  : {}
              }
            >
              <View className="flex-row items-center justify-center">
                <View
                  className="w-4 h-4 rounded-full border-2 items-center justify-center"
                  style={{ borderColor: option.color }}
                >
                  {selectedPriority === option.value && (
                    <View className="w-2 h-2 rounded-full" style={{ backgroundColor: option.color }} />
                  )}
                </View>
                <Text
                  className="ml-2 text-sm font-semibold"
                  style={{ color: selectedPriority === option.value ? option.color : '#64748B' }}
                >
                  {option.label}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

