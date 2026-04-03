const fs = require('fs');
const path = require('path');

const LOG_DIR = path.join(__dirname, '../../logs');
const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3
};

const LOG_COLORS = {
  ERROR: '\x1b[31m',
  WARN: '\x1b[33m',
  INFO: '\x1b[36m',
  DEBUG: '\x1b[90m',
  RESET: '\x1b[0m'
};

if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

const getTimestamp = () => {
  return new Date().toISOString();
};

const getLogFileName = () => {
  const date = new Date().toISOString().split('T')[0];
  return path.join(LOG_DIR, `app-${date}.log`);
};

const formatMessage = (level, message, meta = {}) => {
  const timestamp = getTimestamp();
  const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
  return `[${timestamp}] [${level}] ${message}${metaStr}\n`;
};

const writeToFile = (formattedMessage) => {
  const logFile = getLogFileName();
  fs.appendFile(logFile, formattedMessage, (err) => {
    if (err) console.error('Failed to write log:', err);
  });
};

const log = (level, message, meta = {}) => {
  const levelKey = Object.keys(LOG_LEVELS).find(k => LOG_LEVELS[k] === level);
  const color = LOG_COLORS[levelKey] || LOG_COLORS.RESET;
  
  const formattedMessage = formatMessage(levelKey, message, meta);
  
  if (process.env.NODE_ENV !== 'test') {
    console.log(`${color}${formattedMessage.trim()}${LOG_COLORS.RESET}`);
  }
  
  if (level <= LOG_LEVELS.INFO) {
    writeToFile(formattedMessage);
  }
};

const logger = {
  error: (message, meta = {}) => log(LOG_LEVELS.ERROR, message, meta),
  warn: (message, meta = {}) => log(LOG_LEVELS.WARN, message, meta),
  info: (message, meta = {}) => log(LOG_LEVELS.INFO, message, meta),
  debug: (message, meta = {}) => {
    if (process.env.NODE_ENV === 'development') {
      log(LOG_LEVELS.DEBUG, message, meta);
    }
  }
};

const requestLogger = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logData = {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip || req.connection.remoteAddress,
      userAgent: req.get('user-agent')
    };
    
    if (res.statusCode >= 400) {
      logger.warn(`HTTP ${res.statusCode}`, logData);
    } else {
      logger.info(`HTTP ${req.method} ${req.originalUrl}`, logData);
    }
  });
  
  next();
};

const errorLogger = (err, req, res, next) => {
  logger.error('Unhandled error', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    body: req.body
  });
  
  next(err);
};

module.exports = {
  logger,
  requestLogger,
  errorLogger,
  LOG_LEVELS
};
