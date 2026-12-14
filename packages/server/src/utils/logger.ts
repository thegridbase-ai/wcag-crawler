type LogLevel = 'info' | 'warn' | 'error' | 'debug';

const colors = {
  info: '\x1b[36m',
  warn: '\x1b[33m',
  error: '\x1b[31m',
  debug: '\x1b[90m',
  reset: '\x1b[0m',
};

function formatMessage(level: LogLevel, message: string, meta?: object): string {
  const timestamp = new Date().toISOString();
  const color = colors[level];
  const metaStr = meta ? ` ${JSON.stringify(meta)}` : '';
  return `${colors.debug}[${timestamp}]${colors.reset} ${color}${level.toUpperCase()}${colors.reset}: ${message}${metaStr}`;
}

export type LogWriter = (level: LogLevel, line: string) => void;

const consoleWriter: LogWriter = (level, line) => {
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
};

let writer: LogWriter = consoleWriter;

/** Redirects log output (the CLI sends it to stderr or drops it). `null` restores the console. */
export function setLogWriter(next: LogWriter | null): void {
  writer = next ?? consoleWriter;
}

export const logger = {
  info: (message: string, meta?: object) => writer('info', formatMessage('info', message, meta)),
  warn: (message: string, meta?: object) => writer('warn', formatMessage('warn', message, meta)),
  error: (message: string, meta?: object) => writer('error', formatMessage('error', message, meta)),
  debug: (message: string, meta?: object) => {
    if (process.env.DEBUG) {
      writer('debug', formatMessage('debug', message, meta));
    }
  },
};
