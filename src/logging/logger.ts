/**
 * Structured logger for marketplace-service
 */

import { getConfig } from '../config';
import { sanitizeObject, truncateString } from './sanitizer';

export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  service: string;
  type: string;
  message: string;
  data?: unknown;
  tenant_id?: string;
  request_id?: string;
  duration?: number;
}

const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  [LogLevel.DEBUG]: 0,
  [LogLevel.INFO]: 1,
  [LogLevel.WARN]: 2,
  [LogLevel.ERROR]: 3,
};

class Logger {
  private serviceName: string;
  private minLevel: LogLevel;

  constructor() {
    this.serviceName = 'marketplace-service';
    this.minLevel = LogLevel.INFO;
  }

  initialize() {
    const config = getConfig();
    this.serviceName = config.APP_NAME;
    this.minLevel = config.LOG_LEVEL as LogLevel;
  }

  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVEL_PRIORITY[level] >= LOG_LEVEL_PRIORITY[this.minLevel];
  }

  private formatEntry(entry: LogEntry): string {
    const sanitizedData = entry.data ? sanitizeObject(entry.data) : undefined;
    const logObject = { ...entry, data: sanitizedData };
    const config = getConfig();
    if (config.NODE_ENV === 'development') {
      return this.formatPretty(logObject);
    }
    return JSON.stringify(logObject);
  }

  private formatPretty(entry: LogEntry): string {
    const levelColors: Record<LogLevel, string> = {
      [LogLevel.DEBUG]: '\x1b[36m',
      [LogLevel.INFO]: '\x1b[32m',
      [LogLevel.WARN]: '\x1b[33m',
      [LogLevel.ERROR]: '\x1b[31m',
    };
    const reset = '\x1b[0m';
    const dim = '\x1b[2m';

    const color = levelColors[entry.level];
    const level = entry.level.toUpperCase().padEnd(5);
    const duration = entry.duration ? ` ${dim}(${entry.duration}ms)${reset}` : '';
    const tenant = entry.tenant_id ? ` ${dim}[${entry.tenant_id}]${reset}` : '';
    const reqId = entry.request_id
      ? ` ${dim}req:${entry.request_id.slice(0, 8)}${reset}`
      : '';

    let output = `${dim}${entry.timestamp}${reset} ${color}${level}${reset}${tenant}${reqId} [${entry.type}] ${entry.message}${duration}`;

    if (entry.data) {
      const dataStr = JSON.stringify(sanitizeObject(entry.data), null, 2);
      output += `\n${dim}${truncateString(dataStr, 2000)}${reset}`;
    }

    return output;
  }

  private log(
    level: LogLevel,
    type: string,
    message: string,
    data?: unknown,
    meta?: Partial<LogEntry>
  ) {
    if (!this.shouldLog(level)) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      service: this.serviceName,
      type,
      message,
      data,
      ...meta,
    };

    const output = this.formatEntry(entry);

    switch (level) {
      case LogLevel.ERROR:
        console.error(output);
        break;
      case LogLevel.WARN:
        console.warn(output);
        break;
      default:
        console.log(output);
    }
  }

  debug(type: string, message: string, data?: unknown, meta?: Partial<LogEntry>) {
    this.log(LogLevel.DEBUG, type, message, data, meta);
  }

  info(type: string, message: string, data?: unknown, meta?: Partial<LogEntry>) {
    this.log(LogLevel.INFO, type, message, data, meta);
  }

  warn(type: string, message: string, data?: unknown, meta?: Partial<LogEntry>) {
    this.log(LogLevel.WARN, type, message, data, meta);
  }

  error(type: string, message: string, data?: unknown, meta?: Partial<LogEntry>) {
    this.log(LogLevel.ERROR, type, message, data, meta);
  }
}

export const logger = new Logger();

