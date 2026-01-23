/**
 * NEXUS Driver App - Route Turn-by-Turn Card Component
 *
 * Displays turn-by-turn navigation instructions during active route.
 * Shows current instruction with distance and upcoming turns.
 *
 * @module src/screens/driver/route/TurnByTurnCard
 */

import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { Navigation, ArrowUpRight, ArrowRight, ArrowLeft, ArrowUturnLeft } from 'lucide-react-native';
import type { TurnInstruction } from './types';

// Props interface
interface TurnByTurnCardProps {
  visible: boolean;
  instructions: TurnInstruction[];
  formatDistance: (meters: number) => string;
}

/**
 * Get turn icon component based on turn type
 */
const getTurnIcon = (type: TurnInstruction['type']) => {
  switch (type) {
    case 'left':
      return <ArrowLeft size={24} color="#0EA5E9" />;
    case 'right':
      return <ArrowRight size={24} color="#0EA5E9" />;
    case 'slight_left':
    case 'slight_right':
      return <ArrowUpRight size={24} color="#64748b" />;
    case 'u_turn':
      return <ArrowUturnLeft size={24} color="#F59E0B" />;
    case 'roundabout':
    case 'merge':
      return <Navigation size={24} color="#64748b" />;
    default:
      return <ArrowUpRight size={24} color="#0EA5E9" />;
  }
};

/**
 * Get turn type label
 */
const getTurnTypeLabel = (type: TurnInstruction['type']): string => {
  switch (type) {
    case 'left':
      return 'Turn left';
    case 'right':
      return 'Turn right';
    case 'slight_left':
      return 'Bear left';
    case 'slight_right':
      return 'Bear right';
    case 'u_turn':
      return 'U-turn';
    case 'roundabout':
      return 'Roundabout';
    case 'merge':
      return 'Merge';
    case 'straight':
    default:
      return 'Continue straight';
  }
};

/**
 * Turn-by-Turn Card Component
 *
 * @param props - Component props
 * @returns JSX component
 */
export function TurnByTurnCard({
  visible,
  instructions,
  formatDistance,
}: TurnByTurnCardProps) {
  if (!visible || instructions.length === 0) return null;

  const [currentInstruction, ...upcomingInstructions] = instructions;

  return (
    <View
      className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 mb-6"
      testID="turn-by-turn-card"
    >
      {/* Header */}
      <View className="flex-row items-center mb-4">
        <Navigation size={20} color="#0EA5E9" />
        <Text className="text-slate-900 text-lg font-bold ml-2">Directions</Text>
      </View>

      {/* Current Instruction - Large */}
      <View className="bg-primary/5 p-5 rounded-2xl border border-primary/10 mb-4">
        <View className="flex-row items-start">
          <View className="p-3 bg-primary/10 rounded-xl mr-4">
            {getTurnIcon(currentInstruction.type)}
          </View>
          <View className="flex-1">
            <Text className="text-slate-900 text-xl font-bold mb-1">
              {getTurnTypeLabel(currentInstruction.type)}
            </Text>
            {currentInstruction.streetName && (
              <Text className="text-slate-600 text-sm mb-2">onto {currentInstruction.streetName}</Text>
            )}
            <View className="flex-row items-center">
              <Text className="text-primary text-lg font-bold">
                {formatDistance(currentInstruction.distance)}
              </Text>
              {currentInstruction.duration && (
                <Text className="text-slate-500 text-sm ml-2">
                  ({Math.ceil(currentInstruction.duration / 60)} min)
                </Text>
              )}
            </View>
          </View>
        </View>
      </View>

      {/* Upcoming Instructions */}
      {upcomingInstructions.length > 0 && (
        <View>
          <Text className="text-slate-500 text-xs font-bold uppercase mb-2">Upcoming</Text>
          <ScrollView className="max-h-32" showsVerticalScrollIndicator={false}>
            {upcomingInstructions.slice(0, 3).map((instruction, index) => (
              <View
                key={index}
                className="flex-row items-center py-2 border-b border-slate-100 last:border-b-0"
              >
                <View className="w-8 h-8 rounded-full bg-slate-100 items-center justify-center mr-3">
                  {getTurnIcon(instruction.type)}
                </View>
                <View className="flex-1">
                  <Text className="text-slate-700 text-sm">
                    {getTurnTypeLabel(instruction.type)}
                  </Text>
                  {instruction.streetName && (
                    <Text className="text-slate-500 text-xs">{instruction.streetName}</Text>
                  )}
                </View>
                <Text className="text-slate-500 text-sm">
                  {formatDistance(instruction.distance)}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}
