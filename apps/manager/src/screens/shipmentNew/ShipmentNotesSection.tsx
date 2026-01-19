import React from 'react';
import { Text, TextInput, View } from 'react-native';
import { FileText } from 'lucide-react-native';

type Props = {
  notes: string;
  setNotes: (text: string) => void;
};

export function ShipmentNotesSection({ notes, setNotes }: Props) {
  return (
    <View className="mb-6">
      <View className="flex-row items-center mb-3">
        <View className="bg-slate-200 p-2 rounded-lg mr-2">
          <FileText size={18} color="#64748B" strokeWidth={2.5} />
        </View>
        <Text className="text-slate-900 text-lg font-bold">Internal Notes</Text>
      </View>

      <View className="bg-white rounded-2xl border border-slate-200 p-4">
        <TextInput
          className="bg-slate-50 px-4 py-3 rounded-xl text-slate-900 border border-slate-200 min-h-[80px]"
          value={notes}
          onChangeText={setNotes}
          placeholder="Add internal notes for this shipment (not visible to drivers)"
          placeholderTextColor="#94A3B8"
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
      </View>
    </View>
  );
}

