import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Clock, MapPin } from 'lucide-react-native';

import type { FormErrors } from './types';
import { TextField } from './Fields';

type TimeFieldKey = 'pickupStart' | 'pickupEnd' | 'deliveryStart' | 'deliveryEnd';

type Props = {
  title: string;
  iconColor: string;
  containerClassName: string;

  addressLabel: string;
  addressValue: string;
  setAddressValue: (text: string) => void;
  addressError?: string;

  coordsValue: string;
  setCoordsValue: (text: string) => void;
  coordsError?: string;
  coordsPlaceholder: string;

  timeStartLabel: string;
  timeStartValue: string;
  timeStartError?: string;
  timeStartField: TimeFieldKey;

  timeEndLabel: string;
  timeEndValue: string;
  timeEndError?: string;
  timeEndField: TimeFieldKey;

  errors: FormErrors;
  openDateTimePicker: (field: TimeFieldKey) => void;
};

export function ShipmentLocationSection({
  title,
  iconColor,
  containerClassName,
  addressLabel,
  addressValue,
  setAddressValue,
  addressError,
  coordsValue,
  setCoordsValue,
  coordsError,
  coordsPlaceholder,
  timeStartLabel,
  timeStartValue,
  timeStartError,
  timeStartField,
  timeEndLabel,
  timeEndValue,
  timeEndError,
  timeEndField,
  openDateTimePicker,
}: Props) {
  return (
    <View className="mb-6">
      <View className="flex-row items-center mb-3">
        <View className={containerClassName}>
          <MapPin size={18} color={iconColor} strokeWidth={2.5} />
        </View>
        <Text className="text-slate-900 text-lg font-bold">{title}</Text>
      </View>

      <View className="bg-white rounded-2xl border border-slate-200 p-4">
        <TextField
          label={addressLabel}
          value={addressValue}
          onChangeText={setAddressValue}
          placeholder={`Enter ${addressLabel.toLowerCase()}`}
          error={addressError}
          icon={MapPin}
          multiline
        />

        <TextField
          label="Coordinates (lat, lng)"
          value={coordsValue}
          onChangeText={setCoordsValue}
          placeholder={coordsPlaceholder}
          error={coordsError}
        />

        <View className="flex-row space-x-3">
          <View className="flex-1">
            <TouchableOpacity
              onPress={() => openDateTimePicker(timeStartField)}
              className={`bg-slate-50 px-4 py-3 rounded-xl border-2 ${
                timeStartError ? 'border-danger' : 'border-slate-200'
              }`}
            >
              <View className="flex-row items-center">
                <Clock size={18} color="#64748B" strokeWidth={2} />
                <View className="ml-2 flex-1">
                  <Text className="text-slate-500 text-xs">{timeStartLabel}</Text>
                  <Text className="text-slate-900 text-sm font-semibold">
                    {timeStartValue || 'Select time'}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
            {timeStartError && (
              <Text className="text-danger text-xs mt-1">{timeStartError}</Text>
            )}
          </View>

          <View className="flex-1">
            <TouchableOpacity
              onPress={() => openDateTimePicker(timeEndField)}
              className={`bg-slate-50 px-4 py-3 rounded-xl border-2 ${
                timeEndError ? 'border-danger' : 'border-slate-200'
              }`}
            >
              <View className="flex-row items-center">
                <Clock size={18} color="#64748B" strokeWidth={2} />
                <View className="ml-2 flex-1">
                  <Text className="text-slate-500 text-xs">{timeEndLabel}</Text>
                  <Text className="text-slate-900 text-sm font-semibold">
                    {timeEndValue || 'Select time'}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
            {timeEndError && (
              <Text className="text-danger text-xs mt-1">{timeEndError}</Text>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

