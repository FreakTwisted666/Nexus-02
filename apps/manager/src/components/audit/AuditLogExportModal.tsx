/**
 * NEXUS Fleet Management Platform
 *
 * Component: Audit Log Export Modal
 *
 * Modal for selecting export format (CSV or email)
 * for audit log reports.
 *
 * @module components/audit/AuditLogExportModal
 */

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
} from 'react-native';
import {
  ChevronRight,
  Download,
  FileText,
} from 'lucide-react-native';

interface AuditLogExportModalProps {
  visible: boolean;
  onClose: () => void;
  onExport: (format: 'csv' | 'email') => void;
  isLoading: boolean;
}

interface ExportOptionProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  onPress: () => void;
  disabled: boolean;
}

const ExportOption: React.FC<ExportOptionProps> = ({ icon, title, description, onPress, disabled }) => (
  <TouchableOpacity
    className="flex-row items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200"
    onPress={onPress}
    disabled={disabled}
  >
    <View className="flex-row items-center">
      {icon}
      <View className="ml-3">
        <Text className="text-slate-900 text-sm font-semibold">{title}</Text>
        <Text className="text-slate-500 text-xs">{description}</Text>
      </View>
    </View>
    <ChevronRight size={20} color="#94A3B8" strokeWidth={2} />
  </TouchableOpacity>
);

/**
 * Main export modal component
 */
export const AuditLogExportModal: React.FC<AuditLogExportModalProps> = ({
  visible,
  onClose,
  onExport,
  isLoading,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 justify-center items-center px-4">
        <View className="bg-white rounded-2xl w-full max-w-sm">
          <View className="p-6">
            <Text className="text-slate-900 text-xl font-bold mb-2">Export Audit Logs</Text>
            <Text className="text-slate-600 text-sm mb-6">
              Choose an export format for the filtered audit logs
            </Text>

            <View className="space-y-3">
              <ExportOption
                icon={<Download size={20} color="#0EA5E9" strokeWidth={2.5} />}
                title="Export as CSV"
                description="Download spreadsheet file"
                onPress={() => onExport('csv')}
                isLoading={isLoading}
              />
              <ExportOption
                icon={<FileText size={20} color="#0EA5E9" strokeWidth={2.5} />}
                title="Email Report"
                description="Send via email"
                onPress={() => onExport('email')}
                isLoading={isLoading}
              />
            </View>
          </View>

          <TouchableOpacity
            className="p-4 border-t border-slate-200"
            onPress={onClose}
            disabled={isLoading}
          >
            <Text className="text-slate-600 text-center text-sm font-semibold">Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};
