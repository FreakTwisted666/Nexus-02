import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { AlertCircle, CheckCircle, DollarSign, FileText, Package, Weight } from 'lucide-react-native';

import type { FormErrors, PackageDimensions } from './types';
import { DimensionField, TextField } from './Fields';

type Props = {
  packageWeight: string;
  setPackageWeight: (text: string) => void;
  packageDimensions: PackageDimensions;
  setPackageDimensions: React.Dispatch<React.SetStateAction<PackageDimensions>>;
  packageDescription: string;
  setPackageDescription: (text: string) => void;
  packageCategory: string;
  setPackageCategory: (text: string) => void;
  packageValue: string;
  setPackageValue: (text: string) => void;
  requiresSignature: boolean;
  setRequiresSignature: (value: boolean) => void;
  isFragile: boolean;
  setIsFragile: (value: boolean) => void;
  errors: FormErrors;
};

export function ShipmentPackageSection({
  packageWeight,
  setPackageWeight,
  packageDimensions,
  setPackageDimensions,
  packageDescription,
  setPackageDescription,
  packageCategory,
  setPackageCategory,
  packageValue,
  setPackageValue,
  requiresSignature,
  setRequiresSignature,
  isFragile,
  setIsFragile,
  errors,
}: Props) {
  return (
    <View className="mb-6">
      <View className="flex-row items-center mb-3">
        <View className="bg-primary/10 p-2 rounded-lg mr-2">
          <Package size={18} color="#0EA5E9" strokeWidth={2.5} />
        </View>
        <Text className="text-slate-900 text-lg font-bold">Package Details</Text>
      </View>

      <View className="bg-white rounded-2xl border border-slate-200 p-4">
        <TextField
          label="Weight (kg)"
          value={packageWeight}
          onChangeText={setPackageWeight}
          placeholder="0.0"
          error={errors.packageWeight}
          keyboardType="decimal-pad"
          icon={Weight}
        />

        <Text className="text-slate-700 text-sm font-semibold mb-2">Dimensions (cm)</Text>
        <View className="flex-row space-x-3 mb-2">
          <DimensionField
            label="Length"
            value={packageDimensions.length}
            onChangeText={(text) => setPackageDimensions((prev) => ({ ...prev, length: text }))}
            placeholder="0"
            error={errors.packageLength}
          />
          <DimensionField
            label="Width"
            value={packageDimensions.width}
            onChangeText={(text) => setPackageDimensions((prev) => ({ ...prev, width: text }))}
            placeholder="0"
            error={errors.packageWidth}
          />
          <DimensionField
            label="Height"
            value={packageDimensions.height}
            onChangeText={(text) => setPackageDimensions((prev) => ({ ...prev, height: text }))}
            placeholder="0"
            error={errors.packageHeight}
          />
        </View>

        <TextField
          label="Description"
          value={packageDescription}
          onChangeText={setPackageDescription}
          placeholder="Brief package description"
          error={errors.packageDescription}
          icon={FileText}
        />

        <TextField
          label="Category (Optional)"
          value={packageCategory}
          onChangeText={setPackageCategory}
          placeholder="e.g., Electronics, Documents"
        />

        <TextField
          label="Declared Value (PHP) (Optional)"
          value={packageValue}
          onChangeText={setPackageValue}
          placeholder="0.00"
          keyboardType="decimal-pad"
          icon={DollarSign}
        />

        <View className="flex-row space-x-3 mt-2">
          <TouchableOpacity
            className={`flex-1 p-3 rounded-xl border-2 ${
              requiresSignature ? 'border-primary bg-primary/5' : 'border-slate-200 bg-slate-50'
            }`}
            onPress={() => setRequiresSignature(!requiresSignature)}
          >
            <View className="flex-row items-center justify-center">
              <CheckCircle
                size={18}
                color={requiresSignature ? '#0EA5E9' : '#94A3B8'}
                strokeWidth={2.5}
                fill={requiresSignature ? '#0EA5E9' : 'none'}
              />
              <Text
                className={`ml-2 text-sm font-semibold ${
                  requiresSignature ? 'text-primary' : 'text-slate-600'
                }`}
              >
                Signature Required
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 p-3 rounded-xl border-2 ${
              isFragile ? 'border-warning bg-warning/5' : 'border-slate-200 bg-slate-50'
            }`}
            onPress={() => setIsFragile(!isFragile)}
          >
            <View className="flex-row items-center justify-center">
              <AlertCircle
                size={18}
                color={isFragile ? '#F59E0B' : '#94A3B8'}
                strokeWidth={2.5}
                fill={isFragile ? '#F59E0B' : 'none'}
              />
              <Text
                className={`ml-2 text-sm font-semibold ${
                  isFragile ? 'text-warning' : 'text-slate-600'
                }`}
              >
                Fragile
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

