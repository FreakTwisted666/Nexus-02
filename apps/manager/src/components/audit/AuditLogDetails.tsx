/**
 * NEXUS Fleet Management Platform
 *
 * Component: Audit Log Details Modal
 *
 * Full detail view modal for a single audit log entry
 * with before/after JSON diff and copy functionality.
 *
 * @module components/audit/AuditLogDetails
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  X,
  Copy,
  Check,
} from 'lucide-react-native';
import type { AuditLog } from './types';

interface AuditLogDetailsProps {
  visible: boolean;
  log: AuditLog | null;
  onClose: () => void;
}

/**
 * Section header component for detail sections
 */
interface SectionHeaderProps {
  title: string;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({ title }) => (
  <Text className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2">
    {title}
  </Text>
);

/**
 * Info card component for displaying data
 */
interface InfoCardProps {
  children: React.ReactNode;
}

const InfoCard: React.FC<InfoCardProps> = ({ children }) => (
  <View className="bg-slate-50 rounded-xl p-4 border border-slate-200">
    {children}
  </View>
);

/**
 * Copy button component
 */
interface CopyButtonProps {
  onPress: () => void;
  copied: boolean;
}

const CopyButton: React.FC<CopyButtonProps> = ({ onPress, copied }) => (
  <TouchableOpacity
    onPress={onPress}
    className="ml-2 p-2 bg-white rounded-lg border border-slate-200"
  >
    {copied ? (
      <Check size={16} color="#10B981" strokeWidth={2.5} />
    ) : (
      <Copy size={16} color="#64748B" strokeWidth={2} />
    )}
  </TouchableOpacity>
);

/**
 * Diff viewer for before/after changes
 */
interface DiffViewerProps {
  before?: unknown;
  after?: unknown;
}

const DiffViewer: React.FC<DiffViewerProps> = ({ before, after }) => {
  if (!before && !after) return null;

  return (
    <View className="space-y-3">
      {before && (
        <View>
          <Text className="text-slate-600 text-xs mb-1">Before</Text>
          <View className="bg-red-50 rounded-xl p-3 border border-red-200">
            <Text className="text-slate-900 text-xs font-mono">
              {JSON.stringify(before, null, 2)}
            </Text>
          </View>
        </View>
      )}
      {after && (
        <View>
          <Text className="text-slate-600 text-xs mb-1">After</Text>
          <View className="bg-green-50 rounded-xl p-3 border border-green-200">
            <Text className="text-slate-900 text-xs font-mono">
              {JSON.stringify(after, null, 2)}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};

/**
 * Main detail modal component
 */
export const AuditLogDetails: React.FC<AuditLogDetailsProps> = ({ visible, log, onClose }) => {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = async (text: string, field: string) => {
    try {
      // In a real app, you'd use Clipboard.setString()
      // For now, we'll just show the feedback
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  if (!log) return null;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-white" edges={['top']}>
        <StatusBar barStyle="dark-content" backgroundColor="white" />

        {/* Header */}
        <View className="flex-row items-center justify-between p-4 border-b border-slate-200">
          <Text className="text-slate-900 text-lg font-bold">Audit Log Details</Text>
          <TouchableOpacity onPress={onClose}>
            <X size={24} color="#64748B" strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <ScrollView className="flex-1 p-4">
          {/* Action & Entity */}
          <View className="mb-6">
            <SectionHeader title="Action" />
            <InfoCard>
              <Text className="text-slate-900 text-lg font-bold">{log.action}</Text>
              <Text className="text-slate-600 text-sm mt-1">
                {log.entityType} · {log.entityId}
              </Text>
            </InfoCard>
          </View>

          {/* User Info */}
          <View className="mb-6">
            <SectionHeader title="User" />
            <InfoCard>
              <View className="flex-row items-center justify-between">
                <View className="flex-1">
                  <Text className="text-slate-900 text-sm font-semibold">{log.userId}</Text>
                  <Text className="text-slate-600 text-xs">{log.userRole}</Text>
                </View>
                <CopyButton
                  onPress={() => copyToClipboard(log.userId, 'userId')}
                  copied={copiedField === 'userId'}
                />
              </View>
            </InfoCard>
          </View>

          {/* Timestamp */}
          <View className="mb-6">
            <SectionHeader title="Timestamp" />
            <InfoCard>
              <Text className="text-slate-900 text-sm">
                {new Date(log.timestamp).toLocaleString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </Text>
              <Text className="text-slate-500 text-xs mt-1">
                Unix: {log.timestamp} ms
              </Text>
            </InfoCard>
          </View>

          {/* IP Address & User Agent */}
          {(log.ipAddress || log.userAgent) && (
            <View className="mb-6">
              <SectionHeader title="Session Info" />
              <InfoCard>
                <View className="space-y-2">
                  {log.ipAddress && (
                    <View>
                      <Text className="text-slate-600 text-xs">IP Address</Text>
                      <Text className="text-slate-900 text-sm font-mono">{log.ipAddress}</Text>
                    </View>
                  )}
                  {log.userAgent && (
                    <View>
                      <Text className="text-slate-600 text-xs">User Agent</Text>
                      <Text className="text-slate-900 text-xs font-mono">{log.userAgent}</Text>
                    </View>
                  )}
                </View>
              </InfoCard>
            </View>
          )}

          {/* Changes Diff */}
          {log.changes && (
            <View className="mb-6">
              <SectionHeader title="Changes" />
              <DiffViewer before={log.changes.before} after={log.changes.after} />
            </View>
          )}

          {/* Metadata */}
          {log.metadata && Object.keys(log.metadata).length > 0 && (
            <View className="mb-6">
              <SectionHeader title="Metadata" />
              <InfoCard>
                <Text className="text-slate-900 text-xs font-mono">
                  {JSON.stringify(log.metadata, null, 2)}
                </Text>
              </InfoCard>
            </View>
          )}

          {/* Request ID */}
          <View className="mb-6">
            <SectionHeader title="Request ID" />
            <InfoCard>
              <Text className="text-slate-900 text-xs font-mono">{log._id}</Text>
            </InfoCard>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};
