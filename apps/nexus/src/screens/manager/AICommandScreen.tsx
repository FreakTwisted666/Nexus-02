/**
 * NEXUS Fleet Management Platform
 *
 * Screen: AI Command Center
 *
 * Conversational AI interface for fleet managers with:
 * - Streaming chat with AI assistant
 * - Quick action buttons for common workflows
 * - Tool invocation display
 * - Message persistence via AsyncStorage
 * - Multi-turn conversation support
 *
 * Features:
 * - Real-time streaming responses (typewriter effect)
 * - Quick actions: Auto-assign, Show delays, Maintenance, Fraud summary
 * - Conversation history persistence
 * - Error handling and retry logic
 * - Auto-scroll to latest message
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  FlatList,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  StatusBar,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAction } from 'convex/react';
import {
  Send,
  Sparkles,
  ArrowUp,
  Clock,
  AlertTriangle,
  Wrench,
  Trash2,
  MoreVertical,
  Zap,
} from 'lucide-react-native';
import { ChatMessageComponent, ChatMessage } from '../components/ChatMessage';
import type { Id } from '../../../../convex/_generated/dataModel';
import { api } from '../../../../convex/_generated/api';
import { useCompany } from '../hooks/useCompany';

// ============================================================================
// Constants
// ============================================================================

const STORAGE_KEY = '@nexus_ai_chat_history';
const MAX_HISTORY_LENGTH = 50;

// ============================================================================
// Types
// ============================================================================

interface QuickAction {
  id: string;
  label: string;
  icon: React.ElementType;
  prompt: string;
  color: string;
}

// ============================================================================
// Quick Actions Configuration
// ============================================================================

const QUICK_ACTIONS: QuickAction[] = [
  {
    id: 'auto-assign',
    label: 'Auto-assign shipments',
    icon: Zap,
    prompt: 'Please run auto-dispatch for all pending shipments. Show me the top 3 recommendations with reasoning.',
    color: '#0EA5E9', // primary
  },
  {
    id: 'show-delayed',
    label: 'Show delayed drivers',
    icon: Clock,
    prompt: 'Which drivers are currently delayed? Show me their names, how far behind they are, and the reasons.',
    color: '#F59E0B', // warning
  },
  {
    id: 'maintenance',
    label: 'Predictive maintenance',
    icon: Wrench,
    prompt: 'Run predictive maintenance analysis on all vehicles. Show me any vehicles that need service soon.',
    color: '#10B981', // secondary
  },
  {
    id: 'fraud-summary',
    label: 'Fraud summary',
    icon: AlertTriangle,
    prompt: 'Give me a summary of all fraud alerts from the last 24 hours. Group by severity and show investigation status.',
    color: '#EF4444', // danger
  },
];

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Load chat history from AsyncStorage
 */
async function loadChatHistory(): Promise<ChatMessage[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEY);
    if (data) {
      const history = JSON.parse(data) as ChatMessage[];
      return history.slice(-MAX_HISTORY_LENGTH); // Keep only recent messages
    }
    return [];
  } catch (error) {
    console.error('[AICommandScreen] Failed to load chat history:', error);
    return [];
  }
}

/**
 * Save chat history to AsyncStorage
 */
async function saveChatHistory(messages: ChatMessage[]): Promise<void> {
  try {
    const toSave = messages.slice(-MAX_HISTORY_LENGTH);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch (error) {
    console.error('[AICommandScreen] Failed to save chat history:', error);
  }
}

/**
 * Generate unique ID for messages
 */
function generateId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// ============================================================================
// Main Screen Component
// ============================================================================

export default function AICommandScreen() {
  // Message state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentStreamingId, setCurrentStreamingId] = useState<string | null>(null);

  const runManagerAssistant = useAction(api.ai.runManagerAssistant);
  const { companyId } = useCompany();

  // Refs
  const flatListRef = useRef<FlatList<ChatMessage>>(null);
  const inputRef = useRef<TextInput>(null);

  // Load chat history on mount
  useEffect(() => {
    loadChatHistory().then((history) => {
      if (history.length > 0) {
        setMessages(history);
      } else {
        // Add welcome message for new users
        const welcomeMessage: ChatMessage = {
          _id: generateId(),
          role: 'assistant',
          content:
            'Welcome to the NEXUS AI Command Center! I can help you with:\n\n• Auto-assigning shipments to drivers\n• Monitoring delayed deliveries\n• Predictive maintenance alerts\n• Fraud detection summaries\n\nHow can I assist you today?',
          timestamp: Date.now(),
        };
        setMessages([welcomeMessage]);
      }
    });
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messages.length > 0 && !isStreaming) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages, isStreaming]);

  // Save messages whenever they change
  useEffect(() => {
    if (messages.length > 0) {
      saveChatHistory(messages);
    }
  }, [messages]);

  /**
   * Send message to AI assistant
   */
  const sendMessage = useCallback(
    async (content: string, isQuickAction: boolean = false) => {
      if (!content.trim() || isStreaming) return;

      // Create user message
      const userMessage: ChatMessage = {
        _id: generateId(),
        role: 'user',
        content: content.trim(),
        timestamp: Date.now(),
      };

      // Add to messages
      setMessages((prev) => [...prev, userMessage]);
      setInputText('');
      setIsStreaming(true);

      // Create placeholder for AI response
      const aiMessageId = generateId();
      const aiMessage: ChatMessage = {
        _id: aiMessageId,
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
        isStreaming: true,
      };
      setMessages((prev) => [...prev, aiMessage]);
      setCurrentStreamingId(aiMessageId);

      try {
        const conversationHistory = messages.slice(-10).map((msg) => ({
          role: msg.role,
          content: msg.content,
          timestamp: msg.timestamp,
        }));

        const result = await runManagerAssistant({
          companyId,
          message: content.trim(),
          conversationHistory,
          quickAction: isQuickAction ? 'custom' : undefined,
        });

        setMessages((prev) =>
          prev.map((msg) =>
            msg._id === aiMessageId
              ? {
                  ...msg,
                  content: result.response,
                  isStreaming: false,
                }
              : msg
          )
        );
      } catch (error) {
        console.error('[AICommandScreen] Error sending message:', error);

        // Update message with error
        setMessages((prev) =>
          prev.map((msg) =>
            msg._id === aiMessageId
              ? {
                  ...msg,
                  content: 'I apologize, but I encountered an error processing your request. Please try again.',
                  isStreaming: false,
                  error: error instanceof Error ? error.message : 'Unknown error',
                }
              : msg
          )
        );
      } finally {
        setIsStreaming(false);
        setCurrentStreamingId(null);
      }
    },
    [companyId, isStreaming, messages, runManagerAssistant]
  );

  /**
   * Handle quick action button press
   */
  const handleQuickAction = useCallback(
    (action: QuickAction) => {
      sendMessage(action.prompt, true);
    },
    [sendMessage]
  );

  /**
   * Clear chat history
   */
  const handleClearChat = useCallback(() => {
    Alert.alert(
      'Clear Chat History',
      'Are you sure you want to delete all conversation history?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.removeItem(STORAGE_KEY);
              const welcomeMessage: ChatMessage = {
                _id: generateId(),
                role: 'assistant',
                content: 'Chat history cleared. How can I help you today?',
                timestamp: Date.now(),
              };
              setMessages([welcomeMessage]);
            } catch (error) {
              console.error('[AICommandScreen] Failed to clear chat:', error);
            }
          },
        },
      ]
    );
  }, []);

  /**
   * Render quick action button
   */
  const renderQuickAction = (action: QuickAction) => {
    const Icon = action.icon;
    return (
      <TouchableOpacity
        key={action.id}
        style={[styles.quickActionButton, { borderColor: action.color }]}
        onPress={() => handleQuickAction(action)}
        disabled={isStreaming}
      >
        <View style={[styles.quickActionIcon, { backgroundColor: `${action.color}20` }]}>
          <Icon size={16} color={action.color} strokeWidth={2.5} />
        </View>
        <Text style={[styles.quickActionLabel, { color: action.color }]}>
          {action.label}
        </Text>
      </TouchableOpacity>
    );
  };

  /**
   * Render message item
   */
  const renderItem = useCallback(
    ({ item }: { item: ChatMessage }) => {
      return <ChatMessageComponent message={item} />;
    },
    []
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']} testID="ai-command-screen">
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

      {/* ========================================================================
          Header
      ======================================================================== */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIconContainer}>
            <Sparkles size={24} color="#0EA5E9" strokeWidth={2.5} />
          </View>
          <View>
            <Text style={styles.headerTitle}>AI Command Center</Text>
            <Text style={styles.headerSubtitle}>
              {isStreaming ? 'Assistant is thinking...' : 'Ask me anything'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.clearButton}
          onPress={handleClearChat}
          disabled={isStreaming}
        >
          <Trash2 size={20} color="#64748B" strokeWidth={2} />
        </TouchableOpacity>
      </View>

      {/* ========================================================================
          Quick Actions (scrollable horizontal list)
      ======================================================================== */}
      <View style={styles.quickActionsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickActionsScroll}
          directionalLockEnabled
        >
          {QUICK_ACTIONS.map(renderQuickAction)}
        </ScrollView>
      </View>

      {/* ========================================================================
          Chat Messages
      ======================================================================== */}
      <View style={styles.messagesContainer}>
        {messages.length === 0 ? (
          <View style={styles.emptyState}>
            <Sparkles size={48} color="#CBD5E1" strokeWidth={2} />
            <Text style={styles.emptyStateTitle}>Start a conversation</Text>
            <Text style={styles.emptyStateText}>
              Ask me about dispatch, delays, maintenance, or fraud alerts
            </Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderItem}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.messagesList}
            showsVerticalScrollIndicator={true}
            inverted={false} // Messages flow top to bottom
            onScrollToIndexFailed={(info) => {
              // Handle scroll to index failure
              setTimeout(() => {
                flatListRef.current?.scrollToEnd({ animated: true });
              }, 100);
            }}
          />
        )}
      </View>

      {/* ========================================================================
          Input Area
      ======================================================================== */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <TextInput
              ref={inputRef}
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Ask about dispatch, delays, maintenance..."
              placeholderTextColor="#94A3B8"
              multiline
              maxLength={500}
              editable={!isStreaming}
              onSubmitEditing={() => {
                if (inputText.trim()) {
                  sendMessage(inputText);
                }
              }}
              blurOnSubmit={false}
            />

            <TouchableOpacity
              style={[
                styles.sendButton,
                (!inputText.trim() || isStreaming) && styles.sendButtonDisabled,
              ]}
              onPress={() => sendMessage(inputText)}
              disabled={!inputText.trim() || isStreaming}
            >
              {isStreaming ? (
                <ArrowUp size={20} color="#94A3B8" strokeWidth={2.5} />
              ) : (
                <Send size={20} color="white" strokeWidth={2.5} />
              )}
            </TouchableOpacity>
          </View>

          {/* Character count */}
          {inputText.length > 0 && (
            <Text style={styles.characterCount}>
              {inputText.length}/500
            </Text>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC', // slate-50
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0', // slate-200
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  headerIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0EA5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A', // slate-900
  },

  headerSubtitle: {
    fontSize: 12,
    color: '#64748B', // slate-500
    marginTop: 2,
  },

  clearButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },

  // Quick Actions
  quickActionsContainer: {
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },

  quickActionsScroll: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },

  quickActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'white',
    borderWidth: 1.5,
    gap: 6,
  },

  quickActionIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },

  quickActionLabel: {
    fontSize: 13,
    fontWeight: '600',
  },

  // Messages Area
  messagesContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  messagesList: {
    paddingVertical: 16,
    flexGrow: 1,
  },

  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },

  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 16,
  },

  emptyStateText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },

  // Input Area
  inputContainer: {
    backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },

  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#F1F5F9',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },

  input: {
    flex: 1,
    fontSize: 15,
    color: '#0F172A',
    maxHeight: 100,
    paddingTop: 8,
    paddingBottom: 8,
  },

  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0EA5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },

  sendButtonDisabled: {
    backgroundColor: '#CBD5E1',
  },

  characterCount: {
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'right',
    marginTop: 6,
    marginRight: 4,
  },
});
