/**
 * Safe, decoupled asynchronous logging utility for Al-Khawaja Market.
 * Prevents main thread blockage during user interaction logging.
 */

type LogLevel = "info" | "warn" | "error";

interface LogPayload {
  message: string;
  level: LogLevel;
  timestamp: string;
  extra?: Record<string, any>;
}

class AsyncLogger {
  private queue: LogPayload[] = [];
  private processing = false;

  constructor() {
    // Periodically flush logs in a non-blocking way
    if (typeof window !== "undefined") {
      setInterval(() => this.flush(), 1000);
    }
  }

  public info(message: string, extra?: Record<string, any>) {
    this.enqueue(message, "info", extra);
  }

  public warn(message: string, extra?: Record<string, any>) {
    this.enqueue(message, "warn", extra);
  }

  public error(message: string, extra?: Record<string, any>) {
    this.enqueue(message, "error", extra);
  }

  private enqueue(message: string, level: LogLevel, extra?: Record<string, any>) {
    const payload: LogPayload = {
      message,
      level,
      timestamp: new Date().toISOString(),
      extra,
    };
    this.queue.push(payload);
  }

  private async flush() {
    if (this.processing || this.queue.length === 0) return;
    this.processing = true;

    try {
      const logsToProcess = [...this.queue];
      this.queue = [];

      // Run asynchronously using microtask to free main thread
      await new Promise<void>((resolve) => {
        setTimeout(() => {
          logsToProcess.forEach((log) => {
            const formatted = `[${log.timestamp}] [${log.level.toUpperCase()}] ${log.message}`;
            if (log.level === "error") {
              console.error(formatted, log.extra || "");
            } else if (log.level === "warn") {
              console.warn(formatted, log.extra || "");
            } else {
              console.log(formatted, log.extra || "");
            }
          });
          resolve();
        }, 0);
      });
    } catch (err) {
      console.error("Logger flush error:", err);
    } finally {
      this.processing = false;
    }
  }
}

export const logger = new AsyncLogger();
