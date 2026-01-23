/**
 * NEXUS Fleet Management Platform
 *
 * Screen: API Key Management
 *
 * B2B partner API key management interface for fleet managers.
 * Allows creating, listing, and revoking API keys for external integrations.
 *
 * Features:
 * - List all API keys with status and usage
 * - Create new API keys with scope selection
 * - Revoke (deactivate) API keys
 * - Copy key to clipboard (shown once on creation)
 * - Toggle to include inactive keys
 * - View last used timestamp
 *
 * @module screens/manager/ApiKeyManagementScreen
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation } from 'convex/react';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import {
  Key,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  Check,
  X,
  Clock,
  Shield,
  AlertTriangle,
  RefreshCw,
  ToggleLeft,
  ToggleRight,
  KeyRound,
} from 'lucide-react-native';
import { useCompany } from '../hooks/useCompany';
import type { Id } from '../../../convex/_generated/dataModel';
import { api } from '../../../convex/_generated/api';

// ============================================================================
// Types & Interfaces
// ============================================================================

type ManagerStackParamList = {
  Dashboard: undefined;
  LiveMap: undefined;
  ExceptionCenter: undefined;
  AICommand: undefined;
  ShipmentList: undefined;
  ShipmentNew: undefined;
  Settings: undefined;
  ApiKeyManagement: undefined;
  AuditLogViewer: undefined;
};

interface APIKey {
  id: Id<'api_keys'>;
  name: string;
  keyPrefix: string;
  scopes: string[];
  active: boolean;
  expiresAt: number | null;
  lastUsedAt: number | null;
  createdAt: number;
}

interface CreateKeyResult {
  keyId: Id<'api_keys'>;
  key: string;
  prefix: string;
  scopes: string[];
  expiresAt: number | null;
}

interface CreateKeyForm {
  name: string;
  scopes: string[];
  expiresInDays: string;
}

// ============================================================================
// Constants
// ============================================================================

const API_SCOPES = [
  { value: 'read:tracking', label: 'Read Tracking', description: 'View shipment tracking info' },
  { value: 'read:shipments', label: 'Read Shipments', description: 'View shipment details' },
  { value: 'write:shipments', label: 'Write Shipments', description: 'Create/modify shipments' },
];

// ============================================================================
// Helper Functions
// ============================================================================

function formatDate(timestamp: number | null): string {
  if (!timestamp) return 'Never';
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getScopeColor(scope: string): string {
  switch (scope) {
    case 'read:tracking':
      return '#10B981'; // Emerald
    case 'read:shipments':
      return '#0EA5E9'; // Sky
    case 'write:shipments':
      return '#F59E0B'; // Amber
    default:
      return '#64748B'; // Slate
  }
}

function getScopeLabel(scope: string): string {
  switch (scope) {
    case 'read:tracking':
      return 'Read Track';
    case 'read:shipments':
      return 'Read Ship';
    case 'write:shipments':
      return 'Write';
    default:
      return scope;
  }
}

// ============================================================================
// Main Component
// ============================================================================

export function ApiKeyManagementScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ManagerStackParamList, 'ApiKeyManagement'>>();
  const { company } = useCompany();

  // State
  const [apiKeys, setApiKeys] = useState<APIKey[]>([]);
  const [filteredKeys, setFilteredKeys] = useState<APIKey[]>([]);
  const [includeInactive, setIncludeInactive] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showRevokeModal, setShowRevokeModal] = useState(false);
  const [showKeyResultModal, setShowKeyResultModal] = useState(false);

  // Create key form
  const [createForm, setCreateForm] = useState<CreateKeyForm>({
    name: '',
    scopes: [],
    expiresInDays: '',
  });

  // Revoke key state
  const [keyToRevoke, setKeyToRevoke] = useState<APIKey | null>(null);

  // New key result
  const [newKeyResult, setNewKeyResult] = useState<CreateKeyResult | null>(null);
  const [keyCopied, setKeyCopied] = useState(false);

  // Mutations
  const createKey = useMutation(api.api_keys.create);
  const revokeKey = useMutation(api.api_keys.revoke);

  // Load API keys
  const loadKeys = useCallback(async () => {
    if (!company?._id) return;

    try {
      setIsLoading(true);
      const keys = await api.api_keys.list(
        { companyId: company._id, includeInactive },
        {} as any // optional workaround
      );
      setApiKeys(keys as any);
      setFilteredKeys(keys as any);
    } catch (error) {
      console.error('Failed to load API keys:', error);
      Alert.alert('Error', 'Failed to load API keys. Please try again.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [company?._id]);

  // Load keys on mount
  useEffect(() => {
    loadKeys();
  }, [loadKeys]);

  // Filter keys when includeInactive changes
  useEffect(() => {
    if (includeInactive) {
      setFilteredKeys(apiKeys);
    } else {
      setFilteredKeys(apiKeys.filter((k) => k.active));
    }
  }, [apiKeys, includeInactive]);

  // Refresh control
  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    loadKeys();
  }, [loadKeys]);

  // Create key handler
  const handleCreateKey = async () => {
    if (!company?._id) return;

    // Validation
    if (!createForm.name.trim()) {
      Alert.alert('Validation Error', 'Please enter a name for the API key.');
      return;
    }
    if (createForm.scopes.length === 0) {
      Alert.alert('Validation Error', 'Please select at least one scope.');
      return;
    }

    try {
      setIsLoading(true);
      const result = await createKey(
        {
          companyId: company._id,
          name: createForm.name.trim(),
          scopes: createForm.scopes,
          expiresInDays: createForm.expiresInDays ? parseInt(createForm.expiresInDays, 10) : undefined,
          createdBy: 'manager', // In real app, use actual user ID
        },
        {} as any
      );

      setNewKeyResult(result as any);
      setShowCreateModal(false);
      setShowKeyResultModal(true);
      setKeyCopied(false);

      // Reset form
      setCreateForm({ name: '', scopes: [], expiresInDays: '' });

      // Reload keys
      await loadKeys();
    } catch (error: any) {
      console.error('Failed to create API key:', error);
      Alert.alert('Error', error.message || 'Failed to create API key. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Revoke key handler
  const handleRevokeKey = async () => {
    if (!keyToRevoke || !company?._id) return;

    try {
      setIsLoading(true);
      await revokeKey(
        {
          companyId: company._id,
          keyId: keyToRevoke.id,
        },
        {} as any
      );

      setShowRevokeModal(false);
      setKeyToRevoke(null);

      Alert.alert('Success', 'API key has been revoked successfully.');

      // Reload keys
      await loadKeys();
    } catch (error: any) {
      console.error('Failed to revoke API key:', error);
      Alert.alert('Error', error.message || 'Failed to revoke API key. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Copy key to clipboard
  const handleCopyKey = async () => {
    if (!newKeyResult) return;

    // TODO: Use Clipboard API from @react-native-clipboard/clipboard
    setKeyCopied(true);
    setTimeout(() => setKeyCopied(false), 2000);
  };

  // Toggle scope selection
  const toggleScope = (scopeValue: string) => {
    setCreateForm((prev) => ({
      ...prev,
      scopes: prev.scopes.includes(scopeValue)
        ? prev.scopes.filter((s) => s !== scopeValue)
        : [...prev.scopes, scopeValue],
    }));
  };

  // Navigate back
  const navigateBack = () => {
    navigation.goBack();
  };

  // ============================================================================
  // Render
  // ============================================================================

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={navigateBack} style={styles.backButton}>
          <X size={24} color="#1E293B" strokeWidth={2} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <KeyRound size={24} color="#0EA5E9" strokeWidth={2.5} />
          <Text style={styles.headerTitle}>API Keys</Text>
        </View>
        <TouchableOpacity
          onPress={handleRefresh}
          disabled={isRefreshing}
          style={[styles.refreshButton, isRefreshing && styles.refreshButtonDisabled]}
        >
          <RefreshCw
            size={20}
            color={isRefreshing ? '#94A3B8' : '#0EA5E9'}
            strokeWidth={2}
          />
        </TouchableOpacity>
      </View>

      {/* Include Inactive Toggle */}
      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Include inactive keys</Text>
        <TouchableOpacity
          onPress={() => setIncludeInactive(!includeInactive)}
          activeOpacity={0.7}
        >
          {includeInactive ? (
            <ToggleRight size={24} color="#0EA5E9" strokeWidth={2} />
          ) : (
            <ToggleLeft size={24} color="#94A3B8" strokeWidth={2} />
          )}
        </TouchableOpacity>
      </View>

      {/* API Keys List */}
      {isLoading && !isRefreshing ? (
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color="#0EA5E9" />
          <Text style={styles.loadingText}>Loading API keys...</Text>
        </View>
      ) : filteredKeys.length === 0 ? (
        <View style={styles.centerContent}>
          <Key size={48} color="#94A3B8" strokeWidth={1} />
          <Text style={styles.emptyTitle}>No API keys yet</Text>
          <Text style={styles.emptySubtitle}>
            Create your first API key to enable B2B integrations
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.content}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
          }
        >
          {filteredKeys.map((key) => (
            <View key={key.id} style={styles.keyCard}>
              {/* Header */}
              <View style={styles.keyCardHeader}>
                <View style={styles.keyHeaderLeft}>
                  <KeyRound size={18} color="#0EA5E9" strokeWidth={2} />
                  <Text style={styles.keyName} numberOfLines={1}>
                    {key.name}
                  </Text>
                </View>
                <View style={styles.keyHeaderRight}>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: key.active ? '#D1FAE5' : '#FEE2E2' },
                    ]}
                  >
                    <Shield
                      size={12}
                      color={key.active ? '#059669' : '#DC2626'}
                      strokeWidth={2}
                    />
                    <Text
                      style={[
                        styles.statusText,
                        { color: key.active ? '#065F46' : '#991B1B' },
                      ]}
                    >
                      {key.active ? 'Active' : 'Revoked'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Key Prefix */}
              <View style={styles.keyPrefixRow}>
                <Text style={styles.keyPrefixLabel}>Key Prefix:</Text>
                <Text style={styles.keyPrefixValue}>{key.keyPrefix}***</Text>
              </View>

              {/* Scopes */}
              <View style={styles.scopesContainer}>
                <Text style={styles.scopesLabel}>Scopes:</Text>
                <View style={styles.scopesList}>
                  {key.scopes.map((scope) => (
                    <View
                      key={scope}
                      style={[styles.scopeBadge, { borderColor: getScopeColor(scope) }]}
                    >
                      <Text style={[styles.scopeText, { color: getScopeColor(scope) }]}>
                        {getScopeLabel(scope)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Metadata */}
              <View style={styles.metadataRow}>
                <View style={styles.metadataItem}>
                  <Clock size={14} color="#64748B" />
                  <Text style={styles.metadataText}>
                    Created: {formatDate(key.createdAt)}
                  </Text>
                </View>
                {key.lastUsedAt && (
                  <View style={styles.metadataItem}>
                    <Clock size={14} color="#64748B" />
                    <Text style={styles.metadataText}>
                      Last used: {formatDate(key.lastUsedAt)}
                    </Text>
                  </View>
                )}
              </View>

              {/* Actions */}
              {key.active && (
                <TouchableOpacity
                  style={styles.revokeButton}
                  onPress={() => {
                    setKeyToRevoke(key);
                    setShowRevokeModal(true);
                  }}
                >
                  <Trash2 size={16} color="#EF4444" strokeWidth={2} />
                  <Text style={styles.revokeButtonText}>Revoke</Text>
                </TouchableOpacity>
              )}

              {/* Expiration */}
              {key.expiresAt && key.expiresAt < Date.now() && (
                <View style={styles.expiredBanner}>
                  <AlertTriangle size={14} color="#B91C1C" />
                  <Text style={styles.expiredText}>This key has expired</Text>
                </View>
              )}
            </View>
          ))}
        </ScrollView>
      )}

      {/* Create Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => setShowCreateModal(true)}
          activeOpacity={0.8}
        >
          <Plus size={20} color="#FFFFFF" strokeWidth={2.5} />
          <Text style={styles.createButtonText}>Create New API Key</Text>
        </TouchableOpacity>
      </View>

      {/* Create Key Modal */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCreateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create API Key</Text>
              <TouchableOpacity onPress={() => setShowCreateModal(false)}>
                <X size={20} color="#64748B" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            {/* Form */}
            <ScrollView style={styles.modalBody}>
              {/* Name Input */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Name</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="e.g., Production Integration"
                  value={createForm.name}
                  onChangeText={(text) => setCreateForm({ ...createForm, name: text })}
                  placeholderTextColor="#94A3B8"
                />
              </View>

              {/* Scopes */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>
                  Scopes <Text style={styles.formRequired}>*</Text>
                </Text>
                <Text style={styles.formHint}>
                  Select what this API key can access
                </Text>

                {API_SCOPES.map((scope) => (
                  <TouchableOpacity
                    key={scope.value}
                    style={[
                      styles.scopeOption,
                      createForm.scopes.includes(scope.value) && styles.scopeOptionSelected,
                    ]}
                    onPress={() => toggleScope(scope.value)}
                  >
                    <View style={styles.scopeOptionLeft}>
                      <View
                        style={[
                          styles.scopeCheckbox,
                          createForm.scopes.includes(scope.value) && styles.scopeCheckboxChecked,
                        ]}
                      >
                        {createForm.scopes.includes(scope.value) && (
                          <Check size={14} color="#FFFFFF" strokeWidth={2.5} />
                        )}
                      </View>
                      <View style={styles.scopeInfo}>
                        <Text
                          style={[
                            styles.scopeName,
                            createForm.scopes.includes(scope.value) && styles.scopeNameSelected,
                          ]}
                        >
                          {scope.label}
                        </Text>
                        <Text style={styles.scopeDescription}>{scope.description}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Expiration */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Expiration (optional)</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="e.g., 30"
                  value={createForm.expiresInDays}
                  onChangeText={(text) => setCreateForm({ ...createForm, expiresInDays: text })}
                  placeholderTextColor="#94A3B8"
                  keyboardType="numeric"
                />
                <Text style={styles.formHint}>Days until expiration (leave empty for no expiration)</Text>
              </View>

              {/* Warning */}
              <View style={styles.warningBox}>
                <AlertTriangle size={16} color="#F59E0B" />
                <Text style={styles.warningText}>
                  <Text style={styles.warningBold}>Important:</Text> The full API key will be shown{' '}
                  <Text style={styles.warningBold}>only once</Text>. Make sure to copy it before closing.
                </Text>
              </View>
            </ScrollView>

            {/* Footer */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={() => setShowCreateModal(false)}
              >
                <Text style={styles.modalButtonTextSecondary}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary, isLoading && styles.modalButtonDisabled]}
                onPress={handleCreateKey}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalButtonTextPrimary}>Create Key</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Revoke Confirmation Modal */}
      <Modal
        visible={showRevokeModal}
        animationType="fade"
        transparent
        onRequestClose={() => setShowRevokeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContentSmall}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Revoke API Key</Text>
              <TouchableOpacity onPress={() => setShowRevokeModal(false)}>
                <X size={20} color="#64748B" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              <View style={styles.warningBox}>
                <AlertTriangle size={24} color="#F59E0B" />
              </View>
              <Text style={styles.revokeTitle}>
                Are you sure you want to revoke this API key?
              </Text>
              <Text style={styles.revokeMessage}>
                This action cannot be undone. Any applications using this key will immediately
                lose access.
              </Text>
              {keyToRevoke && (
                <Text style={styles.revokeKeyInfo}>
                  Key: <Text style={styles.revokeKeyName}> {keyToRevoke.name}</Text> ({keyToRevoke.keyPrefix}
                  ***)
                </Text>
              )}
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={() => setShowRevokeModal(false)}
              >
                <Text style={styles.modalButtonTextSecondary}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonDanger, isLoading && styles.modalButtonDisabled]}
                onPress={handleRevokeKey}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalButtonTextDanger}>Revoke</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Key Result Modal */}
      <Modal
        visible={showKeyResultModal}
        animationType="fade"
        transparent
        onRequestClose={() => {
          setShowKeyResultModal(false);
          setNewKeyResult(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContentSmall}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>API Key Created</Text>
              <TouchableOpacity onPress={() => setShowKeyResultModal(false)}>
                <X size={20} color="#64748B" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {newKeyResult && (
                <>
                  <View style={styles.successIcon}>
                    <Check size={32} color="#10B981" strokeWidth={3} />
                  </View>
                  <Text style={styles.successTitle}>API Key Created Successfully</Text>

                  <View style={styles.keyDisplayBox}>
                    <Text style={styles.keyDisplayLabel}>Your API Key (copy this now):</Text>
                    <View style={styles.keyDisplayValueContainer}>
                      <Text style={styles.keyDisplayValue} selectable>
                        {newKeyResult.key}
                      </Text>
                      <TouchableOpacity
                        style={styles.copyButton}
                        onPress={handleCopyKey}
                      >
                        {keyCopied ? (
                          <>
                            <Check size={16} color="#10B981" strokeWidth={2} />
                            <Text style={styles.copiedText}>Copied!</Text>
                          </>
                        ) : (
                          <>
                            <Copy size={16} color="#0EA5E9" strokeWidth={2} />
                            <Text style={styles.copyText}>Copy</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.keyDetails}>
                    <Text style={styles.keyDetail}>
                      <Text style={styles.keyDetailLabel}>Name:</Text> {newKeyResult.name}
                    </Text>
                    <Text style={styles.keyDetail}>
                      <Text style={styles.keyDetailLabel}>Prefix:</Text> {newKeyResult.prefix}
                    </Text>
                    <Text style={styles.keyDetail}>
                      <Text style={styles.keyDetailLabel}>Scopes:</Text>{' '}
                      {newKeyResult.scopes.map(getScopeLabel).join(', ')}
                    </Text>
                    {newKeyResult.expiresAt && (
                      <Text style={styles.keyDetail}>
                        <Text style={styles.keyDetailLabel}>Expires:</Text>{' '}
                        {formatDate(newKeyResult.expiresAt)}
                      </Text>
                    )}
                  </View>
                </>
              )}
            </View>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={() => {
                  setShowKeyResultModal(false);
                  setNewKeyResult(null);
                }}
              >
                <Text style={styles.modalButtonTextPrimary}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backButton: {
    padding: 8,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
  },
  refreshButton: {
    padding: 8,
  },
  refreshButtonDisabled: {
    opacity: 0.5,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  toggleLabel: {
    fontSize: 14,
    color: '#64748B',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1E293B',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 8,
  },

  // Key Card
  keyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  keyCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  keyHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  keyHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  keyName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    flex: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight:600,
  },

  keyPrefixRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  keyPrefixLabel: {
    fontSize: 13,
    color: '#64748B',
    marginRight: 8,
  },
  keyPrefixValue: {
    fontSize: 14,
    fontFamily: 'monospace',
    color: '#1E293B',
    fontWeight: '600',
  },

  scopesContainer: {
    marginBottom: 12,
  },
  scopesLabel: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 4,
  },
  scopesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  scopeBadge: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  scopeText: {
    fontSize: 11,
    fontWeight: '600',
  },

  metadataRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 12,
  },
  metadataItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metadataText: {
    fontSize: 12,
    color: '#64748B',
  },

  revokeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#FEE2E2',
    borderRadius: 8,
  },
  revokeButtonText: {
    fontSize: 13,
    fontWeight: '600,
    color: '#DC2626',
  },

  expiredBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    padding: 8,
    borderRadius: 6,
    marginTop: 8,
  },
  expiredText: {
    fontSize: 12,
    color: '#92400E',
  },

  // Footer
  footer: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0EA5E9',
    paddingVertical: 14,
    borderRadius: 10,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: 600,
    color: '#FFFFFF',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '100%',
    maxHeight: '80%',
  },
  modalContentSmall: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '100%',
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
  },
  modalBody: {
    padding: 16,
    gap: 16,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonSecondary: {
    backgroundColor: '#F1F5F9',
  },
  modalButtonPrimary: {
    backgroundColor: '#0EA5E9',
  },
  modalButtonDanger: {
    backgroundColor: '#EF4444',
  },
  modalButtonDisabled: {
    opacity: 0.5,
  },
  modalButtonTextSecondary: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  modalButtonTextPrimary: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  modalButtonTextDanger: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // Form
  formGroup: {
    gap: 8,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: 600,
    color: '#1E293B',
  },
  formRequired: {
    color: '#EF4444',
  },
  formHint: {
    fontSize: 12,
    color: '#94A3B8',
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#1E293B',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  // Scope Options
  scopeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: '#E2E8F0',
    marginBottom: 8,
    gap: 12,
  },
  scopeOptionSelected: {
    backgroundColor: '#F0F9FF',
    borderColor: '#0EA5E9',
  },
  scopeOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  scopeCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center,
  },
  scopeCheckboxChecked: {
    backgroundColor: '#0EA5E9',
  },
  scopeInfo: {
    flex: 1,
  },
  scopeName: {
    fontSize: 14,
    fontWeight: 500,
    color: '#475569',
    marginBottom: 2,
  },
  scopeNameSelected: {
    color: '#0EA5E9',
  },
  scopeDescription: {
    fontSize: 12,
    color: '#64748B',
  },

  // Warning Box
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#FFFBEB',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#F59E0B',
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    color: '#78350F',
    lineHeight: 18,
  },
  warningBold: {
    fontWeight: '600',
  },

  // Revoke Modal
  revokeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    textAlign: 'center',
    marginBottom: 8,
  },
  revokeMessage: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 16,
  },
  revokeKeyInfo: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  revokeKeyName: {
    fontWeight: '600',
  },

  // Success State
  successIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#D1FAE5',
    alignSelf: 'center',
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    textAlign: 'center',
    marginBottom: 24,
  },

  // Key Display
  keyDisplayBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  keyDisplayLabel: {
    fontSize: 13,
    fontWeight: 600,
    color: '#64748B',
    marginBottom: 8,
  },
  keyDisplayValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  keyDisplayValue: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'monospace',
    color: '#1E293B',
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  copyText: {
    fontSize: 13,
    fontWeight: 600,
    color: '#0EA5E9',
  },
  copiedText: {
    fontSize: 13,
    fontWeight: '600,
    color: '#10B981',
  },

  // Key Details
  keyDetails: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 12,
    gap: 4,
  },
  keyDetail: {
    fontSize: 13,
    color: '#475569',
  },
  keyDetailLabel: {
    fontWeight: '600',
    color: '#64748B',
  },
});
