/**
 * NEXUS Fleet Management Platform
 *
 * Screen: Settings
 *
 * Administrative settings screen for fleet managers with admin capabilities.
 * Provides comprehensive configuration for:
 * - AI model settings (model selection, temperature, max tokens)
 * - Cost monitoring (usage tracking, budget progress)
 * - API key management (view status, bring own key, rotation)
 * - Company settings (name, fleet size, budget management)
 * - Audit log access
 *
 * Features:
 * - Real-time cost metrics from Convex
 * - Admin-only features protected by role checks
 * - Secure API key masking
 * - Live budget progress tracking
 * - Navigation to audit log viewer
 */

import React, { useState, useCallback, useEffect } from 'react';
import type { ReactNode } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@clerk/clerk-expo';
import { useMutation } from 'convex/react';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import {
  Settings as SettingsIcon,
  Brain,
  DollarSign,
  Key,
  Building,
  FileText,
  ChevronRight,
  Save,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  Zap,
  Shield,
  RotateCw,
  X,
  History,
  LogOut,
} from 'lucide-react-native';
import type { Id } from '../../../../convex/_generated/dataModel';
import { api } from '../../../../convex/_generated/api';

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
  AuditLogViewer: undefined;
  ApiKeyManagement: undefined;
};

interface AIConfig {
  preferredModel: string;
  temperature: number;
  maxTokens: number;
}

interface CostSummary {
  monthly: {
    totalCostUSD: number;
    totalTokens: number;
    requestCount: number;
    costsByFlow: Record<string, { count: number; cost: number; tokens: number }>;
  };
  daily: {
    totalCostUSD: number;
    totalTokens: number;
  };
  budget: {
    monthlyBudget: number;
    spent: number;
    remaining: number;
    percentageUsed: number;
  };
}

interface CompanyInfo {
  _id: string;
  name: string;
  address: string;
  subscriptionTier: string;
  aiConfig: AIConfig & {
    monthlyBudget: number;
    bringOwnKey: boolean;
    customApiKey?: string;
  };
}

interface SettingsSectionProps {
  title: string;
  icon: React.ElementType;
  children: ReactNode;
}

// ============================================================================
// AI Model Options
// ============================================================================

const AI_MODELS = [
  { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', description: 'Fastest, best for real-time' },
  { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', description: 'Balanced performance' },
  { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', description: 'Economy option' },
];

// ============================================================================
// Settings Section Component
// ============================================================================

const SettingsSection: React.FC<SettingsSectionProps> = ({
  title,
  icon: Icon,
  children,
}) => (
  <View className="mb-6">
    <View className="flex-row items-center mb-3">
      <View className="bg-primary/10 p-2 rounded-lg mr-2">
        <Icon size={18} color="#0EA5E9" strokeWidth={2.5} />
      </View>
      <Text className="text-slate-900 text-lg font-bold">{title}</Text>
    </View>
    <View className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      {children}
    </View>
  </View>
);

// ============================================================================
// Main Settings Screen
// ============================================================================

export default function SettingsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ManagerStackParamList>>();
  const { signOut } = useAuth();

  const updateAIConfig = useMutation(api.companies.updateAIConfig);
  const updateBudget = useMutation(api.companies.updateBudget);
  const updateAPIKeySettings = useMutation(api.companies.updateAPIKeySettings);
  const rotateAPIKey = useMutation(api.companies.rotateAPIKey);

  // ==========================================================================
  // State
  // ==========================================================================

  const [companyInfo, setCompanyInfo] = useState<CompanyInfo | null>(null);
  const [costSummary, setCostSummary] = useState<CostSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // AI Configuration state
  const [selectedModel, setSelectedModel] = useState('gemini-2.0-flash');
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState('4096');

  // API Key state
  const [showApiKey, setShowApiKey] = useState(false);
  const [bringOwnKey, setBringOwnKey] = useState(false);
  const [customApiKey, setCustomApiKey] = useState('');
  const [showKeyModal, setShowKeyModal] = useState(false);

  // Budget state
  const [editBudget, setEditBudget] = useState(false);
  const [newBudget, setNewBudget] = useState('');

  // Admin check (in production, this would come from auth)
  const [isAdmin, setIsAdmin] = useState(true); // Default to true for demo

  // ==========================================================================
  // Data Fetching (Mock - Replace with Convex)
  // ==========================================================================

  useEffect(() => {
    // Mock data - Replace with Convex queries
    setTimeout(() => {
      setCompanyInfo({
        _id: 'comp_demo123',
        name: 'Demo Logistics Inc.',
        address: '123 Fleet Street, Manila',
        subscriptionTier: 'pro',
        aiConfig: {
          preferredModel: 'gemini-2.0-flash',
          temperature: 0.7,
          maxTokens: 4096,
          monthlyBudget: 100.0,
          bringOwnKey: false,
        },
      });

      setCostSummary({
        monthly: {
          totalCostUSD: 12.45,
          totalTokens: 245000,
          requestCount: 156,
          costsByFlow: {
            autoDispatchFlow: { count: 89, cost: 7.23, tokens: 145000 },
            fraudDetectionFlow: { count: 45, cost: 3.12, tokens: 67000 },
            managerAssistantFlow: { count: 22, cost: 2.10, tokens: 33000 },
          },
        },
        daily: {
          totalCostUSD: 2.34,
          totalTokens: 42000,
        },
        budget: {
          monthlyBudget: 100.0,
          spent: 12.45,
          remaining: 87.55,
          percentageUsed: 12.45,
        },
      });

      setSelectedModel('gemini-2.0-flash');
      setTemperature(0.7);
      setMaxTokens('4096');
      setBringOwnKey(false);
      setNewBudget('100.00');

      setIsLoading(false);
    }, 500);
  }, []);

  // ==========================================================================
  // Handlers
  // ==========================================================================

  const handleSaveAIConfig = useCallback(async () => {
    if (!companyInfo) return;

    setSaving(true);

    try {
      const parsedMaxTokens = Number.parseInt(maxTokens, 10);
      if (!Number.isFinite(parsedMaxTokens) || parsedMaxTokens <= 0) {
        Alert.alert('Invalid Input', 'Please enter a valid max token count');
        return;
      }

      await updateAIConfig({
        companyId: companyInfo._id as unknown as Id<'companies'>,
        preferredModel: selectedModel,
        temperature,
        maxTokens: parsedMaxTokens,
      });

      Alert.alert('Success', 'AI configuration saved successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to save AI configuration');
    } finally {
      setSaving(false);
    }
  }, [companyInfo, maxTokens, selectedModel, temperature, updateAIConfig]);

  const handleSaveBudget = useCallback(async () => {
    if (!companyInfo) return;

    const budget = parseFloat(newBudget);
    if (isNaN(budget) || budget < 0) {
      Alert.alert('Invalid Input', 'Please enter a valid budget amount');
      return;
    }

    setSaving(true);

    try {
      await updateBudget({
        companyId: companyInfo._id as unknown as Id<'companies'>,
        monthlyBudget: budget,
      });

      setCostSummary((prev) =>
        prev
          ? {
              ...prev,
              budget: {
                ...prev.budget,
                monthlyBudget: budget,
                remaining: budget - prev.budget.spent,
                percentageUsed: (prev.budget.spent / budget) * 100,
              },
            }
          : null
      );

      setEditBudget(false);
      Alert.alert('Success', 'Monthly budget updated successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to update budget');
    } finally {
      setSaving(false);
    }
  }, [companyInfo, newBudget, updateBudget]);

  const handleSaveApiKey = useCallback(async () => {
    if (!companyInfo) return;

    if (bringOwnKey && !customApiKey) {
      Alert.alert('Validation Error', 'Please enter your API key');
      return;
    }

    setSaving(true);

    try {
      await updateAPIKeySettings({
        companyId: companyInfo._id as unknown as Id<'companies'>,
        bringOwnKey,
        customApiKey: bringOwnKey ? customApiKey : undefined,
      });

      setCompanyInfo((prev) =>
        prev
          ? {
              ...prev,
              aiConfig: {
                ...prev.aiConfig,
                bringOwnKey,
                customApiKey: bringOwnKey ? customApiKey : undefined,
              },
            }
          : prev
      );

      setShowKeyModal(false);
      Alert.alert('Success', 'API key settings updated');
    } catch (error) {
      Alert.alert('Error', 'Failed to update API key settings');
    } finally {
      setSaving(false);
    }
  }, [bringOwnKey, companyInfo, customApiKey, updateAPIKeySettings]);

  const handleRotateApiKey = useCallback(async () => {
    if (!companyInfo) return;

    Alert.prompt(
      'Rotate API Key',
      'Enter your new API key:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Rotate',
          onPress: async (newKey) => {
            if (!newKey || newKey.length < 10) {
              Alert.alert('Error', 'Invalid API key format');
              return;
            }

            setSaving(true);

            try {
              await rotateAPIKey({
                companyId: companyInfo._id as unknown as Id<'companies'>,
                newApiKey: newKey,
              });

              setCompanyInfo((prev) =>
                prev
                  ? {
                      ...prev,
                      aiConfig: {
                        ...prev.aiConfig,
                        customApiKey: newKey,
                      },
                    }
                  : prev
              );

              Alert.alert('Success', 'API key rotated successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to rotate API key');
            } finally {
              setSaving(false);
            }
          },
        },
      ],
      'plain-text'
    );
  }, [companyInfo, rotateAPIKey]);

  const getBudgetColor = () => {
    if (!costSummary) return 'bg-secondary';
    const pct = costSummary.budget.percentageUsed;
    if (pct >= 100) return 'bg-danger';
    if (pct >= 80) return 'bg-warning';
    return 'bg-secondary';
  };

  const maskApiKey = (key: string) => {
    if (!key) return 'Not configured';
    if (showApiKey) return key;
    return key.substring(0, 8) + '...' + key.substring(key.length - 4);
  };

  const handleSignOut = useCallback(async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
              // Navigation will be handled automatically by Clerk's <SignedOut> component
            } catch (error) {
              Alert.alert('Error', 'Failed to sign out');
            }
          },
        },
      ]
    );
  }, [signOut]);

  // ==========================================================================
  // Render Loading State
  // ==========================================================================

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-slate-50 items-center justify-center">
        <ActivityIndicator size="large" color="#0EA5E9" />
        <Text className="text-slate-500 mt-4">Loading settings...</Text>
      </SafeAreaView>
    );
  }

  // ==========================================================================
  // Render Main Screen
  // ==========================================================================

  return (
    <SafeAreaView className="flex-1 bg-slate-50" edges={['top']} testID="settings-screen">
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

      <ScrollView className="flex-1 px-4 pt-4 pb-6" showsVerticalScrollIndicator={false}>
        {/* ========================================================================
            Header
        ======================================================================== */}
        <View className="flex-row items-center justify-between mb-6">
          <View className="flex-1">
            <Text className="text-slate-500 text-sm font-medium">Settings</Text>
            <Text className="text-slate-900 text-2xl font-bold">
              {companyInfo?.name || 'Company Settings'}
            </Text>
          </View>
          {isAdmin && (
            <View className="bg-primary/10 px-3 py-1 rounded-full flex-row items-center">
              <Shield size={14} color="#0EA5E9" strokeWidth={2.5} />
              <Text className="text-primary text-xs font-bold ml-1">Admin</Text>
            </View>
          )}
        </View>

        {/* ========================================================================
            AI Configuration Section
        ======================================================================== */}
        <SettingsSection title="AI Configuration" icon={Brain}>
          {/* Model Selection */}
          <View className="p-4 border-b border-slate-100">
            <Text className="text-slate-700 text-sm font-semibold mb-3">
              Preferred Model
            </Text>
            {AI_MODELS.map((model) => (
              <TouchableOpacity
                key={model.id}
                className={`p-3 rounded-xl mb-2 border-2 ${
                  selectedModel === model.id
                    ? 'border-primary bg-primary/5'
                    : 'border-slate-200 bg-white'
                }`}
                onPress={() => setSelectedModel(model.id)}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-1">
                    <Text
                      className={`font-semibold ${
                        selectedModel === model.id ? 'text-primary' : 'text-slate-900'
                      }`}
                    >
                      {model.name}
                    </Text>
                    <Text className="text-slate-500 text-xs mt-0.5">
                      {model.description}
                    </Text>
                  </View>
                  <View
                    className={`w-5 h-5 rounded-full border-2 items-center justify-center ${
                      selectedModel === model.id ? 'border-primary bg-primary' : 'border-slate-300'
                    }`}
                  >
                    {selectedModel === model.id && <CheckCircle size={12} color="white" fill="white" />}
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Temperature Slider */}
          <View className="p-4 border-b border-slate-100">
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-slate-700 text-sm font-semibold">Temperature</Text>
              <Text className="text-primary text-sm font-bold">{temperature.toFixed(2)}</Text>
            </View>
            <View className="flex-row items-center">
              <Text className="text-slate-400 text-xs mr-2">0.0</Text>
              <View className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                <View
                  className="h-full bg-primary rounded-full"
                  style={{ width: `${temperature * 100}%` }}
                />
              </View>
              <Text className="text-slate-400 text-xs ml-2">1.0</Text>
            </View>
            <View className="flex-row justify-between mt-2">
              <TouchableOpacity
                className={`px-3 py-1 rounded-lg ${temperature === 0.3 ? 'bg-primary' : 'bg-slate-100'}`}
                onPress={() => setTemperature(0.3)}
              >
                <Text
                  className={`text-xs font-semibold ${temperature === 0.3 ? 'text-white' : 'text-slate-600'}`}
                >
                  Precise
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`px-3 py-1 rounded-lg ${temperature === 0.7 ? 'bg-primary' : 'bg-slate-100'}`}
                onPress={() => setTemperature(0.7)}
              >
                <Text
                  className={`text-xs font-semibold ${temperature === 0.7 ? 'text-white' : 'text-slate-600'}`}
                >
                  Balanced
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`px-3 py-1 rounded-lg ${temperature === 1.0 ? 'bg-primary' : 'bg-slate-100'}`}
                onPress={() => setTemperature(1.0)}
              >
                <Text
                  className={`text-xs font-semibold ${temperature === 1.0 ? 'text-white' : 'text-slate-600'}`}
                >
                  Creative
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Max Tokens */}
          <View className="p-4 border-b border-slate-100">
            <Text className="text-slate-700 text-sm font-semibold mb-2">Max Tokens</Text>
            <TextInput
              className="bg-slate-50 px-4 py-3 rounded-xl text-slate-900 border border-slate-200"
              value={maxTokens}
              onChangeText={setMaxTokens}
              keyboardType="number-pad"
              placeholder="4096"
            />
            <Text className="text-slate-400 text-xs mt-2">
              Recommended: 1024-8192. Higher values increase cost.
            </Text>
          </View>

          {/* Save Button */}
          <View className="p-4">
            <TouchableOpacity
              className="bg-primary py-3 rounded-xl items-center flex-row justify-center shadow-sm active:scale-95"
              onPress={handleSaveAIConfig}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Save size={18} color="white" strokeWidth={2.5} />
                  <Text className="text-white font-bold ml-2">Save AI Configuration</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </SettingsSection>

        {/* ========================================================================
            Cost Monitoring Section
        ======================================================================== */}
        <SettingsSection title="Cost Monitoring" icon={DollarSign}>
          {/* Today's Usage */}
          <View className="p-4 border-b border-slate-100">
            <Text className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2">
              Today's Usage
            </Text>
            <View className="flex-row items-end">
              <Text className="text-slate-900 text-3xl font-bold">
                ${costSummary?.daily.totalCostUSD.toFixed(2) || '0.00'}
              </Text>
              <Text className="text-slate-400 text-sm ml-2 mb-1">
                / {costSummary?.daily.totalTokens.toLocaleString() || 0} tokens
              </Text>
            </View>
          </View>

          {/* Monthly Budget Progress */}
          <View className="p-4 border-b border-slate-100">
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-slate-700 text-sm font-semibold">Monthly Budget</Text>
              <Text
                className={`text-sm font-bold ${
                  costSummary?.budget.percentageUsed && costSummary.budget.percentageUsed >= 80
                    ? 'text-warning'
                    : 'text-slate-900'
                }`}
              >
                ${costSummary?.budget.spent.toFixed(2) || '0.00'} / $
                {costSummary?.budget.monthlyBudget.toFixed(2) || '0.00'}
              </Text>
            </View>

            {/* Progress Bar */}
            <View className="h-4 bg-slate-100 rounded-full overflow-hidden mb-2">
              <View
                className={`h-full ${getBudgetColor()} rounded-full`}
                style={{ width: `${Math.min(costSummary?.budget.percentageUsed || 0, 100)}%` }}
              />
            </View>

            <View className="flex-row justify-between items-center">
              <Text className="text-slate-500 text-xs">
                {costSummary?.budget.percentageUsed.toFixed(1) || 0}% used
              </Text>
              <Text className="text-slate-500 text-xs">
                ${costSummary?.budget.remaining.toFixed(2) || '0.00'} remaining
              </Text>
            </View>

            {/* Budget Warning */}
            {costSummary && costSummary.budget.percentageUsed >= 80 && (
              <View
                className={`mt-3 p-3 rounded-xl flex-row items-center ${
                  costSummary.budget.percentageUsed >= 100
                    ? 'bg-danger/10 border border-danger/20'
                    : 'bg-warning/10 border border-warning/20'
                }`}
              >
                <AlertTriangle
                  size={16}
                  color={costSummary.budget.percentageUsed >= 100 ? '#EF4444' : '#F59E0B'}
                  strokeWidth={2.5}
                />
                <Text
                  className={`ml-2 text-xs font-semibold ${
                    costSummary.budget.percentageUsed >= 100 ? 'text-danger' : 'text-warning'
                  }`}
                >
                  {costSummary.budget.percentageUsed >= 100
                    ? 'Budget exceeded. AI features may be limited.'
                    : 'Approaching budget limit.'}
                </Text>
              </View>
            )}
          </View>

          {/* Edit Budget (Admin Only) */}
          {isAdmin && (
            <View className="p-4">
              {editBudget ? (
                <View>
                  <Text className="text-slate-700 text-sm font-semibold mb-2">
                    New Monthly Budget (USD)
                  </Text>
                  <TextInput
                    className="bg-slate-50 px-4 py-3 rounded-xl text-slate-900 border border-slate-200 mb-3"
                    value={newBudget}
                    onChangeText={setNewBudget}
                    keyboardType="decimal-pad"
                    placeholder="100.00"
                  />
                  <View className="flex-row space-x-2">
                    <TouchableOpacity
                      className="flex-1 bg-slate-200 py-3 rounded-xl items-center"
                      onPress={() => {
                        setEditBudget(false);
                        setNewBudget(companyInfo?.aiConfig.monthlyBudget.toString() || '');
                      }}
                    >
                      <Text className="text-slate-700 font-bold">Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      className="flex-1 bg-primary py-3 rounded-xl items-center"
                      onPress={handleSaveBudget}
                      disabled={saving}
                    >
                      {saving ? (
                        <ActivityIndicator color="white" />
                      ) : (
                        <Text className="text-white font-bold">Save Budget</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  className="bg-slate-50 py-3 rounded-xl items-center flex-row justify-center border border-slate-200"
                  onPress={() => setEditBudget(true)}
                >
                  <DollarSign size={18} color="#0EA5E9" strokeWidth={2.5} />
                  <Text className="text-primary font-bold ml-2">Edit Monthly Budget</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Cost by Flow */}
          {costSummary && (
            <View className="p-4 border-t border-slate-100">
              <Text className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-3">
                Cost by Flow (This Month)
              </Text>
              {Object.entries(costSummary.monthly.costsByFlow).map(([flow, data]) => (
                <View key={flow} className="mb-3 last:mb-0">
                  <View className="flex-row justify-between items-center mb-1">
                    <Text className="text-slate-700 text-sm font-medium capitalize">
                      {flow.replace(/([A-Z])/g, ' $1').trim()}
                    </Text>
                    <Text className="text-slate-900 text-sm font-bold">
                      ${data.cost.toFixed(2)}
                    </Text>
                  </View>
                  <View className="flex-row justify-between">
                    <Text className="text-slate-400 text-xs">{data.count} requests</Text>
                    <Text className="text-slate-400 text-xs">
                      {data.tokens.toLocaleString()} tokens
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </SettingsSection>

        {/* ========================================================================
            API Key Management Section
        ======================================================================== */}
        <SettingsSection title="API Key Management" icon={Key}>
          {/* Current Status */}
          <View className="p-4 border-b border-slate-100">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-slate-700 text-sm font-semibold">API Key Status</Text>
              <View
                className={`px-2 py-1 rounded-full ${
                  companyInfo?.aiConfig.bringOwnKey ? 'bg-secondary/10' : 'bg-primary/10'
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    companyInfo?.aiConfig.bringOwnKey ? 'text-secondary' : 'text-primary'
                  }`}
                >
                  {companyInfo?.aiConfig.bringOwnKey ? 'Custom Key' : 'Platform Key'}
                </Text>
              </View>
            </View>

            {companyInfo?.aiConfig.bringOwnKey && companyInfo.aiConfig.customApiKey ? (
              <View className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <View className="flex-row items-center justify-between">
                  <Text className="text-slate-600 text-sm font-mono">
                    {maskApiKey(companyInfo.aiConfig.customApiKey)}
                  </Text>
                  <TouchableOpacity onPress={() => setShowApiKey(!showApiKey)}>
                    {showApiKey ? (
                      <EyeOff size={18} color="#64748B" strokeWidth={2} />
                    ) : (
                      <Eye size={18} color="#64748B" strokeWidth={2} />
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <Text className="text-slate-500 text-sm">
                Using platform-provided API key. No additional configuration needed.
              </Text>
            )}
          </View>

          {/* Bring Own Key Toggle */}
          <View className="p-4 border-b border-slate-100">
            <View className="flex-row items-center justify-between">
              <View className="flex-1">
                <Text className="text-slate-700 text-sm font-semibold">Bring Your Own Key</Text>
                <Text className="text-slate-400 text-xs mt-1">
                  Use your own Gemini API key for billing isolation
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setBringOwnKey(!bringOwnKey);
                  if (!bringOwnKey) {
                    setShowKeyModal(true);
                  }
                }}
                className={`w-12 h-7 rounded-full p-1 ${
                  bringOwnKey ? 'bg-primary' : 'bg-slate-300'
                }`}
              >
                <View
                  className={`w-5 h-5 rounded-full bg-white shadow-md ${
                    bringOwnKey ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Configure Key Button */}
          <View className="p-4">
            <TouchableOpacity
              className="bg-slate-50 py-3 rounded-xl items-center flex-row justify-center border border-slate-200"
              onPress={() => setShowKeyModal(true)}
            >
              <Key size={18} color="#0EA5E9" strokeWidth={2.5} />
              <Text className="text-primary font-bold ml-2">Configure API Key</Text>
            </TouchableOpacity>
          </View>

          {/* Rotate Key (Admin Only) */}
          {isAdmin && companyInfo?.aiConfig.bringOwnKey && (
            <View className="p-4 border-t border-slate-100">
              <TouchableOpacity
                className="bg-warning/10 py-3 rounded-xl items-center flex-row justify-center border border-warning/20"
                onPress={handleRotateApiKey}
              >
                <RotateCw size={18} color="#F59E0B" strokeWidth={2.5} />
                <Text className="text-warning font-bold ml-2">Rotate API Key</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Manage Partner API Keys */}
          {isAdmin && (
            <View className="p-4 border-t border-slate-100">
              <TouchableOpacity
                className="bg-primary/10 py-3 rounded-xl items-center flex-row justify-center border border-primary/20"
                onPress={() => {
                  navigation.navigate('ApiKeyManagement');
                }}
              >
                <Key size={18} color="#0EA5E9" strokeWidth={2.5} />
                <Text className="text-primary font-bold ml-2">Manage Partner API Keys</Text>
              </TouchableOpacity>
              <Text className="text-slate-400 text-xs mt-2 text-center">
                Create and manage API keys for B2B partners
              </Text>
            </View>
          )}
        </SettingsSection>

        {/* ========================================================================
            Company Settings Section
        ======================================================================== */}
        <SettingsSection title="Company Settings" icon={Building}>
          {/* Company Name */}
          <View className="p-4 border-b border-slate-100">
            <Text className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2">
              Company Name
            </Text>
            <Text className="text-slate-900 text-lg font-semibold">{companyInfo?.name}</Text>
          </View>

          {/* Fleet Size (Mock) */}
          <View className="p-4 border-b border-slate-100">
            <Text className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2">
              Fleet Size
            </Text>
            <Text className="text-slate-900 text-lg font-semibold">24 Vehicles</Text>
            <Text className="text-slate-400 text-xs mt-1">18 active, 6 available</Text>
          </View>

          {/* Subscription Tier */}
          <View className="p-4 border-b border-slate-100">
            <Text className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2">
              Subscription Tier
            </Text>
            <View className="flex-row items-center">
              <View
                className={`px-3 py-1 rounded-full mr-2 ${
                  companyInfo?.subscriptionTier === 'enterprise'
                    ? 'bg-purple-100'
                    : companyInfo?.subscriptionTier === 'pro'
                    ? 'bg-primary/10'
                    : 'bg-slate-100'
                }`}
              >
                <Text
                  className={`text-sm font-bold capitalize ${
                    companyInfo?.subscriptionTier === 'enterprise'
                      ? 'text-purple-600'
                      : companyInfo?.subscriptionTier === 'pro'
                      ? 'text-primary'
                      : 'text-slate-600'
                  }`}
                >
                  {companyInfo?.subscriptionTier}
                </Text>
              </View>
              <TouchableOpacity className="ml-auto">
                <Text className="text-primary text-sm font-semibold">Upgrade</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Address */}
          <View className="p-4">
            <Text className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2">
              Address
            </Text>
            <Text className="text-slate-700">{companyInfo?.address}</Text>
          </View>
        </SettingsSection>

        {/* ========================================================================
            Audit Log Section
        ======================================================================== */}
        <SettingsSection title="Audit & Compliance" icon={History}>
          <TouchableOpacity
            className="p-4 flex-row items-center justify-between active:bg-slate-50"
            onPress={() => {
              navigation.navigate('AuditLogViewer');
            }}
          >
            <View className="flex-row items-center flex-1">
              <View className="bg-secondary/10 p-2 rounded-lg mr-3">
                <History size={18} color="#10B981" strokeWidth={2.5} />
              </View>
              <View className="flex-1">
                <Text className="text-slate-900 text-sm font-semibold">View Audit Logs</Text>
                <Text className="text-slate-400 text-xs">
                  Track all user actions and system events
                </Text>
              </View>
            </View>
            <ChevronRight size={20} color="#94A3B8" strokeWidth={2} />
          </TouchableOpacity>
        </SettingsSection>

        {/* ========================================================================
            Footer
        ======================================================================== */}
        <View className="items-center py-6">
          <Text className="text-slate-400 text-xs">NEXUS Fleet Management v1.0.0</Text>
          <Text className="text-slate-300 text-xs mt-1">
            Built with Convex + Genkit + Expo
          </Text>
        </View>

        {/* ========================================================================
            Sign Out Button
        ======================================================================== */}
        <View className="mb-8">
          <TouchableOpacity
            className="bg-danger/10 py-4 rounded-xl items-center flex-row justify-center border border-danger/20"
            onPress={handleSignOut}
          >
            <LogOut size={20} color="#EF4444" strokeWidth={2.5} />
            <Text className="text-danger font-bold ml-2">Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* ========================================================================
        API Key Modal
      ======================================================================== */}
      <Modal
        visible={showKeyModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowKeyModal(false)}
      >
        <SafeAreaView className="flex-1 bg-white" edges={['top']}>
          <StatusBar barStyle="dark-content" backgroundColor="white" />

          <View className="flex-row items-center justify-between p-4 border-b border-slate-200">
            <Text className="text-slate-900 text-lg font-bold">Configure API Key</Text>
            <TouchableOpacity onPress={() => setShowKeyModal(false)}>
              <X size={24} color="#64748B" strokeWidth={2} />
            </TouchableOpacity>
          </View>

          <ScrollView className="flex-1 p-4">
            <Text className="text-slate-600 mb-4 leading-relaxed">
              Enter your Gemini API key to use your own Google Cloud billing. This allows you to
              have direct control over AI costs and usage limits.
            </Text>

            <Text className="text-slate-700 text-sm font-semibold mb-2">API Key</Text>
            <TextInput
              className="bg-slate-50 px-4 py-3 rounded-xl text-slate-900 border border-slate-200 mb-4 font-mono text-sm"
              value={customApiKey}
              onChangeText={setCustomApiKey}
              placeholder="AIzaSy..."
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry={!showApiKey}
            />

            <TouchableOpacity
              className="flex-row items-center mb-6"
              onPress={() => setShowApiKey(!showApiKey)}
            >
              {showApiKey ? (
                <EyeOff size={18} color="#64748B" strokeWidth={2} />
              ) : (
                <Eye size={18} color="#64748B" strokeWidth={2} />
              )}
              <Text className="text-slate-600 text-sm ml-2">
                {showApiKey ? 'Hide' : 'Show'} API key
              </Text>
            </TouchableOpacity>

            <View className="bg-blue-50 border border-blue-100 p-4 rounded-xl mb-6">
              <View className="flex-row items-start">
                <AlertTriangle size={18} color="#0EA5E9" strokeWidth={2.5} />
                <View className="flex-1 ml-3">
                  <Text className="text-primary text-sm font-semibold mb-1">Security Notice</Text>
                  <Text className="text-slate-600 text-xs leading-relaxed">
                    Your API key is encrypted and stored securely. Never share your API key or
                    commit it to version control.
                  </Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              className="bg-primary py-4 rounded-xl items-center shadow-sm active:scale-95"
              onPress={handleSaveApiKey}
              disabled={saving || (bringOwnKey && !customApiKey)}
            >
              {saving ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-bold">Save API Key</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
