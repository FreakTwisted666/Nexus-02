import React from 'react';
import { Text, TextInput, View } from 'react-native';
import { AlertCircle } from 'lucide-react-native';

type TextFieldProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  error?: string;
  keyboardType?: 'default' | 'numeric' | 'phone-pad' | 'decimal-pad';
  icon?: React.ElementType;
  multiline?: boolean;
};

export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  keyboardType = 'default',
  icon,
  multiline = false,
}: TextFieldProps) {
  return (
    <View className="mb-4">
      <Text className="text-slate-700 text-sm font-semibold mb-2">{label}</Text>
      <View
        className={`flex-row items-center bg-slate-50 px-4 py-3 rounded-xl border-2 ${
          error ? 'border-danger' : 'border-slate-200'
        }`}
      >
        {icon && (
          <View className="mr-3">
            {React.createElement(icon, { size: 18, color: '#64748B' })}
          </View>
        )}
        <TextInput
          className="flex-1 text-slate-900"
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#94A3B8"
          keyboardType={keyboardType}
          multiline={multiline}
          numberOfLines={multiline ? 3 : 1}
        />
      </View>
      {error && (
        <View className="flex-row items-center mt-1">
          <AlertCircle size={14} color="#EF4444" strokeWidth={2} />
          <Text className="text-danger text-xs ml-1">{error}</Text>
        </View>
      )}
    </View>
  );
}

type DimensionFieldProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  error?: string;
};

export function DimensionField({
  label,
  value,
  onChangeText,
  placeholder,
  error,
}: DimensionFieldProps) {
  return (
    <View className="flex-1">
      <Text className="text-slate-700 text-xs font-semibold mb-2">{label}</Text>
      <View
        className={`bg-slate-50 px-3 py-3 rounded-xl border-2 ${
          error ? 'border-danger' : 'border-slate-200'
        }`}
      >
        <TextInput
          className="text-slate-900 text-center"
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#94A3B8"
          keyboardType="decimal-pad"
        />
      </View>
      {error && (
        <View className="flex-row items-center mt-1">
          <AlertCircle size={12} color="#EF4444" strokeWidth={2} />
          <Text className="text-danger text-xs ml-1">{error}</Text>
        </View>
      )}
    </View>
  );
}

