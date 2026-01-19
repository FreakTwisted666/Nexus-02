/**
 * NEXUS Structured Logger
 *
 * A lightweight, zero-dependency structured logging utility for Node.js environments.
 * Used by Convex backend and AI flows (Genkit).
 *
 * Features:
 * - Structured log format (JSON for production, readable for dev)
 * - Log levels: ERROR, WARN, INFO, DEBUG, TRACE
 * - Correlation IDs for request tracing
 * - Module/Context tags for filtering
 * - ISO timestamps
 * - Error objects with stack traces
 * - Environment-aware formatting
 *
 * @module convex/lib/logger
 */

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
 * ANSI color codes for terminal output (dev mode)
 */
const COLORS: Record<LogLevel, string> = {
  [LogLevel.ERROR]: '\x1b[31m', // Red
  [LogLevel.WARN]: '\x1b[33m',  // Yellow
  [LogLevel.INFO]: '\x1b[36m',  // Cyan
  [LogLevel.DEBUG]: '\x1b[90m', // Gray
  [LogLevel.TRACE]: '\x1b[37m', // White
};

const RESET = '\x1b[0m';

/**
 * Metadata that can be attached to log entries
 */
export type LogMetadata = Record<string, unknown>;

/**
 * Structured log entry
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

  /** Additional metadata */
  meta?: LogMetadata;

  /** Error details if present */
  error?: {
    name: string;
    message: string;
    stack?: string;
    code?: string;
  };
}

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
}

/**
 * Logger class for structured logging
 */
export class Logger {
  private level: LogLevel;
  private context: string;
  private correlationId?: string;
  private json: boolean;

  constructor(options: LoggerOptions = {}) {
    this.level = options.level ?? this.getDefaultLevel();
    this.context = options.context ?? 'default';
    this.correlationId = options.correlationId;
    this.json = options.json ?? this.isProduction();
  }

  /**
   * Determines the default log level based on environment
   */
  private getDefaultLevel(): LogLevel {
    if (typeof process !== 'undefined' && process.env) {
      const env = process.env.NODE_ENV ?? process.env.CONVEX_ENV ?? '';
      if (env === 'production') {
        return LogLevel.INFO;
      }
      if (env === 'test') {
        return LogLevel.WARN;
      }
    }
    return LogLevel.DEBUG;
  }

  /**
   * Checks if current environment is production
   */
  private isProduction(): boolean {
    if (typeof process !== 'undefined' && process.env) {
      const env = process.env.NODE_ENV ?? process.env.CONVEX_ENV ?? '';
      return env === 'production';
    }
    return false;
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
        code: (error as { code?: string }).code,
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
      ...(this.context && { context: this.context }),
      ...(this.correlationId && { correlationId: this.correlationId }),
      ...(meta && Object.keys(meta).length > 0 && { meta: this.sanitizeMeta(meta) }),
      ...(error && { error: this.formatError(error) }),
    };

    if (this.json) {
      // JSON output for production
      console.log(JSON.stringify(entry));
    } else {
      // Pretty output for development
      this.prettyPrint(entry);
    }
  }

  /**
   * Pretty prints a log entry to console with colors
   */
  private prettyPrint(entry: LogEntry): void {
    const color = COLORS[LOG_LEVEL_NAMES[entry.level] as keyof typeof COLORS] ?? RESET;
    const level = entry.level.padEnd(5);
    const context = entry.context ? `[${entry.context}] ` : '';
    const correlation = entry.correlationId ? `(${entry.correlationId}) ` : '';
    const timestamp = this.formatTimestamp(entry.timestamp);

    // Print main log line
    console.log(
      `${color}${level}${RESET} ${timestamp} ${context}${correlation}${entry.message}`
    );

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
 * import { createLogger } from './lib/logger';
 *
 * const logger = createLogger({ context: 'autoDispatch' });
 * logger.info('Flow started', { companyId: 'comp_123' });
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

export default Logger;
