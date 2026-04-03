import dotenv from 'dotenv';
import path from 'path';

// 加载环境变量
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// 配置验证函数
function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function getEnv(key: string, defaultValue: string): string {
  return process.env[key] || defaultValue;
}

function getEnvNumber(key: string, defaultValue: number): number {
  const value = process.env[key];
  return value ? parseInt(value, 10) : defaultValue;
}

// 服务器配置
export const serverConfig = {
  nodeEnv: getEnv('NODE_ENV', 'development'),
  port: getEnvNumber('PORT', 3000),
  apiPrefix: getEnv('API_PREFIX', '/api/v1'),
  isDevelopment: getEnv('NODE_ENV', 'development') === 'development',
  isProduction: getEnv('NODE_ENV', 'development') === 'production',
};

// 数据库配置
export const databaseConfig = {
  url: requireEnv('DATABASE_URL'),
};

// Redis配置
export const redisConfig = {
  url: getEnv('REDIS_URL', 'redis://localhost:6379'),
  password: getEnv('REDIS_PASSWORD', ''),
};

// JWT配置
export const jwtConfig = {
  secret: requireEnv('JWT_SECRET'),
  refreshSecret: requireEnv('JWT_REFRESH_SECRET'),
  accessExpiration: getEnv('JWT_ACCESS_EXPIRATION', '15m'),
  refreshExpiration: getEnv('JWT_REFRESH_EXPIRATION', '7d'),
  accessExpirationSeconds: parseExpiration(getEnv('JWT_ACCESS_EXPIRATION', '15m')),
  refreshExpirationSeconds: parseExpiration(getEnv('JWT_REFRESH_EXPIRATION', '7d')),
};

// 解析过期时间字符串为秒数
function parseExpiration(expiration: string): number {
  const match = expiration.match(/^(\d+)([smhd])$/);
  if (!match) {
    throw new Error(`Invalid JWT expiration format: ${expiration}`);
  }
  
  const value = parseInt(match[1], 10);
  const unit = match[2];
  
  switch (unit) {
    case 's': return value;
    case 'm': return value * 60;
    case 'h': return value * 60 * 60;
    case 'd': return value * 60 * 60 * 24;
    default: throw new Error(`Invalid JWT expiration unit: ${unit}`);
  }
}

// 密码配置
export const passwordConfig = {
  bcryptRounds: getEnvNumber('BCRYPT_ROUNDS', 12),
  minLength: 8,
  maxLength: 128,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: false,
};

// 验证码配置
export const verificationConfig = {
  smsCodeExpiration: getEnvNumber('SMS_CODE_EXPIRATION', 300), // 5分钟
  emailCodeExpiration: getEnvNumber('EMAIL_CODE_EXPIRATION', 600), // 10分钟
  maxAttempts: getEnvNumber('MAX_VERIFICATION_ATTEMPTS', 5),
  codeLength: 6,
  resendInterval: 60, // 重发间隔（秒）
  maxDailyAttempts: 10, // 每日最大发送次数
};

// Twilio配置
export const twilioConfig = {
  accountSid: getEnv('TWILIO_ACCOUNT_SID', ''),
  authToken: getEnv('TWILIO_AUTH_TOKEN', ''),
  phoneNumber: getEnv('TWILIO_PHONE_NUMBER', ''),
  enabled: !!(getEnv('TWILIO_ACCOUNT_SID', '') && getEnv('TWILIO_AUTH_TOKEN', '')),
};

// SMTP配置
export const smtpConfig = {
  host: getEnv('SMTP_HOST', ''),
  port: getEnvNumber('SMTP_PORT', 587),
  secure: getEnv('SMTP_SECURE', 'false') === 'true',
  user: getEnv('SMTP_USER', ''),
  pass: getEnv('SMTP_PASS', ''),
  from: getEnv('EMAIL_FROM', 'Writing Assistant <noreply@example.com>'),
  enabled: !!(getEnv('SMTP_HOST', '') && getEnv('SMTP_USER', '')),
};

// 安全配置
export const securityConfig = {
  maxLoginAttempts: getEnvNumber('MAX_LOGIN_ATTEMPTS', 5),
  lockoutDuration: getEnvNumber('LOCKOUT_DURATION', 900), // 15分钟
  rateLimitWindow: getEnvNumber('RATE_LIMIT_WINDOW', 900000), // 15分钟
  rateLimitMaxRequests: getEnvNumber('RATE_LIMIT_MAX_REQUESTS', 100),
  sessionTimeout: 24 * 60 * 60, // 24小时（秒）
  maxDevicesPerUser: 10, // 每个用户最大设备数
};

// 日志配置
export const logConfig = {
  level: getEnv('LOG_LEVEL', 'info'),
  file: getEnv('LOG_FILE', 'logs/app.log'),
  maxFiles: 10,
  maxSize: '10m',
};

// CORS配置
export const corsConfig = {
  origin: serverConfig.isDevelopment 
    ? ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:8080']
    : getEnv('ALLOWED_ORIGINS', '').split(',').filter(Boolean),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID', 'X-Device-ID'],
};

// 导出完整配置对象
export const config = {
  server: serverConfig,
  database: databaseConfig,
  redis: redisConfig,
  jwt: jwtConfig,
  password: passwordConfig,
  verification: verificationConfig,
  twilio: twilioConfig,
  smtp: smtpConfig,
  security: securityConfig,
  log: logConfig,
  cors: corsConfig,
};

export default config;
