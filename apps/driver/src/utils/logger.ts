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
  /** Default context tag */
  context?: string;

  /** Default correlation ID */
  correlationId?: string;

  /** Minimum log level to output */
  level?: LogLevel;

  /** Whether to store logs in AsyncStorage */
  persist?: boolean;
}

/**
 * Logger class for structured logging in React Native
 */
export class Logger {
  private context?: string;
  private correlationId?: string;
  private level: LogLevel;
  private persist: boolean;

  constructor(options?: LoggerOptions) {
    this.context = options?.context;
    this.correlationId = options?.correlationId;
    this.level = options?.level ?? (process.env.NODE_ENV === 'production' ? LogLevel.INFO : LogLevel.DEBUG);
    this.persist = options?.persist ?? true;
  }

  /**
   * Creates a child logger with additional context
   */
  child(options: LoggerOptions): Logger {
    return new Logger({
      context: options.context ?? this.context,
      correlationId: options.correlationId ?? this.correlationId,
      level: options.level ?? this.level,
      persist: options.persist ?? this.persist,
    });
  }

  /**
   * Sets correlation ID for tracing
   */
  setCorrelationId(correlationId: string): void {
    this.correlationId = correlationId;
  }

  /**
   * Sets log level
   */
  setLevel(level: LogLevel): void {
    this.level = level;
  }

  /**
   * Main log function
   */
  private async log(level: LogLevel, message: string, meta?: LogMetadata, error?: unknown): Promise<void> {
    if (level > this.level) {
      return;
    }

    const timestamp = new Date().toISOString();
    const platform = Platform.OS;

    const entry: LogEntry = {
      timestamp,
      level: LOG_LEVEL_NAMES[level],
      message,
      context: this.context,
      correlationId: this.correlationId,
      platform,
      meta,
      ...(error ? { error: this.formatError(error) } : {}),
    };

    // Output to console (dev-friendly vs prod JSON)
    if (process.env.NODE_ENV === 'production') {
      // eslint-disable-next-line no-console
      console.log(JSON.stringify(entry));
    } else {
      const prefix = `[${entry.level}]${entry.context ? ` [${entry.context}]` : ''}`;
      // eslint-disable-next-line no-console
      console.log(prefix, entry.message, entry.meta ?? '');
      if (entry.error) {
        // eslint-disable-next-line no-console
        console.log(entry.error);
      }
    }

    if (this.persist) {
      await this.persistLog(entry);
    }
  }

  /**
   * Formats an error object for structured logging
   */
  private formatError(error: unknown): LogEntry['error'] {
    if (error instanceof Error) {
      return {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
    }

    return {
      name: 'UnknownError',
      message: String(error),
    };
  }

  /**
   * Persists log entry to AsyncStorage
   */
  private async persistLog(entry: LogEntry): Promise<void> {
    try {
      const id = `${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
      const storedEntry: StoredLogEntry = { ...entry, id };

      const json = await AsyncStorage.getItem(LOG_STORAGE_KEY);
      const existing: StoredLogEntry[] = json ? JSON.parse(json) : [];

      const updated = [...existing, storedEntry].slice(-MAX_LOG_ENTRIES);
      await AsyncStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(updated));
    } catch (persistError) {
      // eslint-disable-next-line no-console
      console.warn('[Logger] Failed to persist log entry:', persistError);
    }
  }

  error(message: string, meta?: LogMetadata, error?: unknown): void {
    void this.log(LogLevel.ERROR, message, meta, error);
  }

  warn(message: string, meta?: LogMetadata): void {
    void this.log(LogLevel.WARN, message, meta);
  }

  info(message: string, meta?: LogMetadata): void {
    void this.log(LogLevel.INFO, message, meta);
  }

  debug(message: string, meta?: LogMetadata): void {
    void this.log(LogLevel.DEBUG, message, meta);
  }

  trace(message: string, meta?: LogMetadata): void {
    void this.log(LogLevel.TRACE, message, meta);
  }
}

/**
 * Creates a new logger instance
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
 */
export async function getLogs(options?: { limit?: number; level?: string; context?: string }): Promise<StoredLogEntry[]> {
  try {
    const json = await AsyncStorage.getItem(LOG_STORAGE_KEY);
    if (!json) return [];

    let logs: StoredLogEntry[] = JSON.parse(json);

    if (options?.level) {
      logs = logs.filter(log => log.level === options.level);
    }

    if (options?.context) {
      logs = logs.filter(log => log.context?.includes(options.context));
    }

    if (options?.limit) {
      logs = logs.slice(-options.limit);
    }

    return logs;
  } catch (error) {
    // eslint-disable-next-line no-console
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
    // eslint-disable-next-line no-console
    console.warn('[Logger] Failed to clear logs:', error);
  }
}

export default Logger;

