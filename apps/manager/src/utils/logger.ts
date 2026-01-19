/**
 * NEXUS Mobile Logger
 *
 * A lightweight structured logging utility for React Native (Expo) apps.
 * Works in both Manager and Driver apps.
 *
 * Features:
 * - Structured log format (JSON for production, readable for dev)
 * - Log levels: ERROR, WARN, INFO, DEBUG, TRACE
 * - Correlation IDs for request tracing
 * - Module/Context tags for filtering
 * - ISO timestamps
 * - Error objects with stack traces
 * - AsyncStorage persistence for log history
 * - Environment-aware (dev=pretty, prod=JSON)
 *
 * @module utils/logger
 */

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Log storage keys
const LOG_STORAGE_KEY = '@nexus:logs';
const MAX_LOG_ENTRIES = 500;

/**
 * Log level enum - ordered by severity
 */
export enum LogLevel {
  ERROR = 0,
  WARN = 1,
  INFO = 2,
  DEBUG = 3,
  TRACE = 4,
}

/**
 * Log level names mapping
 */
const LOG_LEVEL_NAMES: Record<LogLevel, string> = {
  [LogLevel.ERROR]: 'ERROR',
  [LogLevel.WARN]: 'WARN',
  [LogLevel.INFO]: 'INFO',
  [LogLevel.DEBUG]: 'DEBUG',
  [LogLevel.TRACE]: 'TRACE',
};

/**
 * Log entry structure
 */
export interface LogEntry {
  /** ISO timestamp */
  timestamp: string;

  /** Log level */
  level: string;

  /** Log message */
  message: string;

  /** Module/context tag */
  context?: string;

  /** Correlation ID for tracing */
  correlationId?: string;

  /** Platform (ios/android) */
  platform: string;

  /** Additional metadata */
  meta?: Record<string, unknown>;

  /** Error details if present */
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
}

/**
 * Stored log entry (with timestamp key for querying)
 */
interface StoredLogEntry extends LogEntry {
  id: string;
}

/**
 * Metadata that can be attached to log entries
 */
export type LogMetadata = Record<string, unknown>;

/**
 * Logger configuration options
 */
export interface LoggerOptions {
  /** Minimum log level to output */
  level?: LogLevel;

  /** Default context/module name */
  context?: string;

  /** Correlation ID for request tracing */
  correlationId?: string;

  /** Force JSON output (defaults to true in production) */
  json?: boolean;

  /** Enable AsyncStorage persistence */
  persist?: boolean;
}

/**
 * AsyncStorage log queue for batch writing
 */
let logQueue: LogEntry[] = [];
let isWriting = false;

/**
 * Process log queue and write to AsyncStorage
 */
async function processLogQueue(): Promise<void> {
  if (isWriting || logQueue.length === 0) {
    return;
  }

  isWriting = true;
  const entriesToWrite = [...logQueue];
  logQueue = [];

  try {
    // Get existing logs
    const existingJson = await AsyncStorage.getItem(LOG_STORAGE_KEY);
    let existingLogs: StoredLogEntry[] = existingJson
      ? JSON.parse(existingJson)
      : [];

    // Add new entries
    const newEntries: StoredLogEntry[] = entriesToWrite.map(entry => ({
      ...entry,
      id: `${Date.now()}_${Math.random().toString(36).substring(2, 15)}`,
    }));

    // Combine and limit to max entries
    const combinedLogs = [...existingLogs, ...newEntries];
    const trimmedLogs = combinedLogs.slice(-MAX_LOG_ENTRIES);

    await AsyncStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(trimmedLogs));
  } catch (error) {
    // Silent fail - AsyncStorage errors shouldn't break the app
    console.warn('[Logger] Failed to persist logs:', error);
  } finally {
    isWriting = false;

    // Process any logs that came in while writing
    if (logQueue.length > 0) {
      await processLogQueue();
    }
  }
}

/**
 * Trigger log queue processing (debounced)
 */
let queueTimeout: NodeJS.Timeout | null = null;
function scheduleLogWrite(): void {
  if (queueTimeout) {
    clearTimeout(queueTimeout);
  }
  queueTimeout = setTimeout(() => {
    processLogWrite();
    queueTimeout = null;
  }, 1000); // Write batch every second
}

/**
 * Logger class for structured logging in React Native
 */
export class Logger {
  private level: LogLevel;
  private context: string;
  private correlationId?: string;
  private json: boolean;
  private persist: boolean;

  constructor(options: LoggerOptions = {}) {
    this.level = options.level ?? this.getDefaultLevel();
    this.context = options.context ?? 'default';
    this.correlationId = options.correlationId;
    this.json = options.json ?? this.isProduction();
    this.persist = options.persist ?? false;
  }

  /**
   * Determines the default log level based on environment
   */
  private getDefaultLevel(): LogLevel {
    // In __DEV__ mode (React Native's dev mode flag), use DEBUG
    // In production, use INFO
    return typeof __DEV__ !== 'undefined' && __DEV__ ? LogLevel.DEBUG : LogLevel.INFO;
  }

  /**
   * Checks if current environment is production
   */
  private isProduction(): boolean {
    return typeof __DEV__ === 'undefined' || !__DEV__;
  }

  /**
   * Checks if a log level should be output
   */
  private shouldLog(level: LogLevel): boolean {
    return level <= this.level;
  }

  /**
   * Formats an error object for logging
   */
  private formatError(error: unknown): LogEntry['error'] {
    if (error instanceof Error) {
      return {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
    }
    if (typeof error === 'string') {
      return {
        name: 'Error',
        message: error,
      };
    }
    return {
      name: 'Unknown',
      message: String(error),
    };
  }

  /**
   * Outputs a log entry
   */
  private log(level: LogLevel, message: string, meta?: LogMetadata, error?: unknown): void {
    if (!this.shouldLog(level)) {
      return;
    }

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: LOG_LEVEL_NAMES[level],
      message,
      platform: Platform.OS,
      ...(this.context && { context: this.context }),
      ...(this.correlationId && { correlationId: this.correlationId }),
      ...(meta && Object.keys(meta).length > 0 && { meta: this.sanitizeMeta(meta) }),
      ...(error && { error: this.formatError(error) }),
    };

    // Output to console
    if (this.json) {
      // JSON output for production
      console.log(JSON.stringify(entry));
    } else {
      // Pretty output for development
      this.prettyPrint(entry);
    }

    // Persist to AsyncStorage if enabled
    if (this.persist) {
      logQueue.push(entry);
      scheduleLogWrite();
    }
  }

  /**
   * Pretty prints a log entry to console with colors (where supported)
   */
  private prettyPrint(entry: LogEntry): void {
    const level = entry.level.padEnd(5);
    const context = entry.context ? `[${entry.context}] ` : '';
    const correlation = entry.correlationId ? `(${entry.correlationId}) ` : '';
    const timestamp = this.formatTimestamp(entry.timestamp);

    // Print main log line
    console.log(`${timestamp} ${level} ${context}${correlation}${entry.message}`);

    // Print metadata
    if (entry.meta) {
      for (const [key, value] of Object.entries(entry.meta)) {
        const formattedValue = this.formatValue(value);
        console.log(`    ${key}: ${formattedValue}`);
      }
    }

    // Print error details
    if (entry.error) {
      console.log(`    ${entry.error.name}: ${entry.error.message}`);
      if (entry.error.stack) {
        const stackLines = entry.error.stack.split('\n').slice(1, 4);
        for (const line of stackLines) {
          console.log(`    ${line.trim()}`);
        }
      }
    }
  }

  /**
   * Formats timestamp for pretty printing
   */
  private formatTimestamp(iso: string): string {
    const date = new Date(iso);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  }

  /**
   * Formats a value for pretty printing
   */
  private formatValue(value: unknown): string {
    if (value === null) {
      return 'null';
    }
    if (value === undefined) {
      return 'undefined';
    }
    if (typeof value === 'string') {
      return value;
    }
    if (typeof value === 'object') {
      try {
        return JSON.stringify(value, null, 2);
      } catch {
        return '[Object]';
      }
    }
    return String(value);
  }

  /**
   * Sanitizes metadata to prevent circular references
   */
  private sanitizeMeta(meta: LogMetadata): LogMetadata {
    const seen = new WeakSet();
    const sanitize = (obj: unknown): unknown => {
      if (obj === null || typeof obj !== 'object') {
        return obj;
      }
      if (seen.has(obj as object)) {
        return '[Circular]';
      }
      seen.add(obj as object);
      if (Array.isArray(obj)) {
        return obj.map(sanitize);
      }
      const result: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(obj)) {
        result[key] = sanitize(value);
      }
      return result;
    };
    return sanitize(meta) as LogMetadata;
  }

  /**
   * Creates a child logger with inherited context
   */
  child(context: string): Logger {
    const child = new Logger({
      level: this.level,
      context: this.context ? `${this.context}:${context}` : context,
      correlationId: this.correlationId,
      json: this.json,
      persist: this.persist,
    });
    return child;
  }

  /**
   * Sets the correlation ID for tracing
   */
  setCorrelationId(id: string): void {
    this.correlationId = id;
  }

  /**
   * Clears the correlation ID
   */
  clearCorrelationId(): void {
    this.correlationId = undefined;
  }

  /**
   * Sets the minimum log level
   */
  setLevel(level: LogLevel): void {
    this.level = level;
  }

  /**
   * Logs an error message
   */
  error(message: string, meta?: LogMetadata, error?: unknown): void {
    this.log(LogLevel.ERROR, message, meta, error);
  }

  /**
   * Logs a warning message
   */
  warn(message: string, meta?: LogMetadata): void {
    this.log(LogLevel.WARN, message, meta);
  }

  /**
   * Logs an info message
   */
  info(message: string, meta?: LogMetadata): void {
    this.log(LogLevel.INFO, message, meta);
  }

  /**
   * Logs a debug message
   */
  debug(message: string, meta?: LogMetadata): void {
    this.log(LogLevel.DEBUG, message, meta);
  }

  /**
   * Logs a trace message
   */
  trace(message: string, meta?: LogMetadata): void {
    this.log(LogLevel.TRACE, message, meta);
  }
}

/**
 * Creates a new logger instance
 *
 * @param options - Logger configuration options
 * @returns Logger instance
 *
 * @example
 * ```typescript
 * import { createLogger } from '../utils/logger';
 *
 * const logger = createLogger({ context: 'useAIWorkflow' });
 * logger.info('Workflow started', { workflowName: 'autoDispatch' });
 * ```
 */
export function createLogger(options?: LoggerOptions): Logger {
  return new Logger(options);
}

/**
 * Default logger instance
 */
export const logger = createLogger();

/**
 * Convenience functions for direct logging
 */
export const log = {
  error: (message: string, meta?: LogMetadata, error?: unknown) => logger.error(message, meta, error),
  warn: (message: string, meta?: LogMetadata) => logger.warn(message, meta),
  info: (message: string, meta?: LogMetadata) => logger.info(message, meta),
  debug: (message: string, meta?: LogMetadata) => logger.debug(message, meta),
  trace: (message: string, meta?: LogMetadata) => logger.trace(message, meta),
};

/**
 * Retrieves stored logs from AsyncStorage
 *
 * @param options - Query options
 * @returns Array of log entries
 *
 * @example
 * ```typescript
 * const recentLogs = await getLogs({ limit: 50, level: 'ERROR' });
 * ```
 */
export async function getLogs(options?: {
  limit?: number;
  level?: string;
  context?: string;
}): Promise<StoredLogEntry[]> {
  try {
    const json = await AsyncStorage.getItem(LOG_STORAGE_KEY);
    if (!json) {
      return [];
    }

    let logs: StoredLogEntry[] = JSON.parse(json);

    // Filter by level if specified
    if (options?.level) {
      logs = logs.filter(log => log.level === options.level);
    }

    // Filter by context if specified
    if (options?.context) {
      logs = logs.filter(log => log.context?.includes(options.context));
    }

    // Limit results
    if (options?.limit) {
      logs = logs.slice(-options.limit);
    }

    return logs;
  } catch (error) {
    console.warn('[Logger] Failed to retrieve logs:', error);
    return [];
  }
}

/**
 * Clears all stored logs from AsyncStorage
 */
export async function clearLogs(): Promise<void> {
  try {
    await AsyncStorage.removeItem(LOG_STORAGE_KEY);
  } catch (error) {
    console.warn('[Logger] Failed to clear logs:', error);
  }
}

export default Logger;
