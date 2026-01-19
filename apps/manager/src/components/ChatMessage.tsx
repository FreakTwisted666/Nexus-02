/**
 * NEXUS Fleet Management Platform
 *
 * Component: ChatMessage
 *
 * Displays individual chat messages in the AI Command Center with:
 * - User messages (right-aligned, blue background)
 * - AI responses (left-aligned, gray background)
 * - Streaming typewriter effect for AI responses
 * - Tool invocation indicators
 * - Error message display
 *
 * Used in AICommandScreen for the conversational interface.
 */

import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Bot, User, AlertCircle, CheckCircle, Loader2 } from 'lucide-react-native';

// ============================================================================
// Types
// ============================================================================

export type MessageRole = 'user' | 'assistant' | 'system';

export interface ToolCall {
  name: string;
  args: Record<string, unknown>;
  status: 'pending' | 'success' | 'error';
  result?: string;
  error?: string;
}

export interface ChatMessage {
  _id: string;
  role: MessageRole;
  content: string;
  timestamp: number;
  isStreaming?: boolean;
  toolCalls?: ToolCall[];
  error?: string;
}

interface ChatMessageProps {
  message: ChatMessage;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Format timestamp to relative time (e.g., "2m ago")
 */
function formatTime(timestamp: number): string {
  const minutes = Math.floor((Date.now() - timestamp) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

// ============================================================================
// Components
// ============================================================================

/**
 * ToolCallIndicator - Shows tool invocation status
 * Performance: Memoized to prevent unnecessary re-renders during streaming
 */
const ToolCallIndicator: React.FC<{ tool: ToolCall }> = React.memo(({ tool }) => {
  const getStatusIcon = React.useMemo(() => {
    switch (tool.status) {
      case 'pending':
        return <Loader2 size={12} color="#0EA5E9" />;
      case 'success':
        return <CheckCircle size={12} color="#10B981" />;
      case 'error':
        return <AlertCircle size={12} color="#EF4444" />;
    }
  }, [tool.status]);

  const getStatusColor = React.useMemo(() => {
    switch (tool.status) {
      case 'pending':
        return 'text-primary';
      case 'success':
        return 'text-secondary';
      case 'error':
        return 'text-danger';
    }
  }, [tool.status]);

  return (
    <View style={styles.toolCallContainer}>
      <View style={styles.toolCallHeader}>
        {getStatusIcon()}
        <Text style={[styles.toolCallText, styles.toolCallName]}>{tool.name}</Text>
      </View>
      {tool.status === 'pending' && <Text style={styles.toolCallText}>Executing...</Text>}
      {tool.status === 'success' && tool.result && (
        <Text style={styles.toolCallResult}>{tool.result}</Text>
      )}
      {tool.status === 'error' && tool.error && (
        <Text style={styles.toolCallError}>{tool.error}</Text>
      )}
    </View>
  );
});

ToolCallIndicator.displayName = 'ToolCallIndicator';

/**
 * ChatMessage Component
 * Performance: Memoized to prevent unnecessary re-renders during message updates
 */
export const ChatMessageComponent: React.FC<ChatMessageProps> = React.memo(({ message }) => {
  const [displayedContent, setDisplayedContent] = useState('');
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';

  useEffect(() => {
    // Fade in animation
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  useEffect(() => {
    if (message.isStreaming && message.role === 'assistant') {
      // Typewriter effect for streaming messages
      let index = 0;
      const interval = setInterval(() => {
        if (index <= message.content.length) {
          setDisplayedContent(message.content.slice(0, index));
          index++;
        } else {
          clearInterval(interval);
        }
      }, 15); // 15ms per character for smooth streaming

      return () => clearInterval(interval);
    } else {
      setDisplayedContent(message.content);
    }
  }, [message.content, message.isStreaming, message.role]);

  if (isSystem) {
    // System messages (centered, gray)
    return (
      <Animated.View style={[styles.systemContainer, { opacity: fadeAnim }]}>
        <Text style={styles.systemText}>{message.content}</Text>
        <Text style={styles.systemTime}>{formatTime(message.timestamp)}</Text>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[
        styles.messageContainer,
        isUser ? styles.userContainer : styles.assistantContainer,
        { opacity: fadeAnim },
      ]}
    >
      {/* Avatar */}
      <View
        style={[
          styles.avatar,
          isUser ? styles.userAvatar : styles.assistantAvatar,
        ]}
      >
        {isUser ? (
          <User size={16} color="white" strokeWidth={2.5} />
        ) : (
          <Bot size={16} color="white" strokeWidth={2.5} />
        )}
      </View>

      {/* Message Content */}
      <View
        style={[
          styles.messageContent,
          isUser ? styles.userContent : styles.assistantContent,
        ]}
      >
        {/* Text content */}
        <Text
          style={[
            styles.messageText,
            isUser ? styles.userText : styles.assistantText,
          ]}
        >
          {displayedContent}
          {message.isStreaming && message.role === 'assistant' && (
            <Text style={styles.cursor}>|</Text>
          )}
        </Text>

        {/* Tool calls */}
        {message.toolCalls && message.toolCalls.length > 0 && (
          <View style={styles.toolCallsList}>
            {message.toolCalls.map((tool, index) => (
              <ToolCallIndicator key={index} tool={tool} />
            ))}
          </View>
        )}

        {/* Error message */}
        {message.error && (
          <View style={styles.errorContainer}>
            <AlertCircle size={14} color="#EF4444" />
            <Text style={styles.errorText}>{message.error}</Text>
          </View>
        )}

        {/* Timestamp */}
        <Text
          style={[
            styles.timestamp,
            isUser ? styles.userTimestamp : styles.assistantTimestamp,
          ]}
        >
          {formatTime(message.timestamp)}
        </Text>
      </View>
    </Animated.View>
  );
});

ChatMessageComponent.displayName = 'ChatMessageComponent';

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  // User message container (right-aligned)
  userContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 16,
    marginHorizontal: 16,
  },

  // Assistant message container (left-aligned)
  assistantContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginBottom: 16,
    marginHorizontal: 16,
  },

  // Avatar styles
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 8,
  },

  userAvatar: {
    backgroundColor: '#0EA5E9', // primary blue
  },

  assistantAvatar: {
    backgroundColor: '#6B7280', // gray
  },

  // Message content wrapper
  messageContent: {
    maxWidth: '75%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },

  userContent: {
    backgroundColor: '#0EA5E9', // primary blue
    borderBottomRightRadius: 4,
  },

  assistantContent: {
    backgroundColor: '#F1F5F9', // slate-100
    borderBottomLeftRadius: 4,
  },

  // Message text
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },

  userText: {
    color: 'white',
    fontWeight: '500',
  },

  assistantText: {
    color: '#1E293B', // slate-800
  },

  // Cursor for streaming effect
  cursor: {
    opacity: 0.5,
  },

  // Tool call indicator
  toolCallsList: {
    marginTop: 8,
    gap: 6,
  },

  toolCallContainer: {
    backgroundColor: 'rgba(14, 165, 233, 0.1)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },

  toolCallHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },

  toolCallText: {
    fontSize: 12,
  },

  toolCallName: {
    color: '#0EA5E9',
    fontWeight: '600',
    marginLeft: 6,
  },

  toolCallResult: {
    color: '#10B981',
    fontSize: 11,
    marginLeft: 20,
  },

  toolCallError: {
    color: '#EF4444',
    fontSize: 11,
    marginLeft: 20,
  },

  // Error display
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(239, 68, 68, 0.2)',
  },

  errorText: {
    color: '#EF4444',
    fontSize: 12,
    marginLeft: 6,
    flex: 1,
  },

  // Timestamp
  timestamp: {
    fontSize: 11,
    marginTop: 6,
  },

  userTimestamp: {
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'right',
  },

  assistantTimestamp: {
    color: '#94A3B8', // slate-400
  },

  // System message (centered)
  systemContainer: {
    alignItems: 'center',
    marginVertical: 8,
    marginHorizontal: 16,
  },

  systemText: {
    fontSize: 12,
    color: '#64748B', // slate-500
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    textAlign: 'center',
  },

  systemTime: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 4,
  },
});

export default ChatMessageComponent;
