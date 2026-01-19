import React from 'react';
import { Text, View } from 'react-native';
import { User } from 'lucide-react-native';

import type { FormErrors } from './types';
import { TextField } from './Fields';

type Props = {
  customerName: string;
  customerPhone: string;
  errors: FormErrors;
  setCustomerName: (text: string) => void;
  setCustomerPhone: (text: string) => void;
};

export function ShipmentCustomerSection({
  customerName,
  customerPhone,
  errors,
  setCustomerName,
  setCustomerPhone,
}: Props) {
  return (
    <View className="mb-6">
      <View className="flex-row items-center mb-3">
        <View className="bg-primary/10 p-2 rounded-lg mr-2">
          <User size={18} color="#0EA5E9" strokeWidth={2.5} />
        </View>
        <Text className="text-slate-900 text-lg font-bold">Customer Information</Text>
      </View>

      <View className="bg-white rounded-2xl border border-slate-200 p-4">
        <TextField
          label="Customer Name"
          value={customerName}
          onChangeText={setCustomerName}
          placeholder="Enter customer name"
          error={errors.customerName}
          icon={User}
        />

        <TextField
          label="Phone Number"
          value={customerPhone}
          onChangeText={setCustomerPhone}
          placeholder="+639123456789"
          error={errors.customerPhone}
          keyboardType="phone-pad"
        />
      </View>
    </View>
  );
}

