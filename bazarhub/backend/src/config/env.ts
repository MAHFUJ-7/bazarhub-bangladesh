import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

interface Config {
  // Server
  nodeEnv: string;
  port: number;
  apiPrefix: string;
  apiUrl: string;
  frontendUrl: string;
  adminUrl: string;
  
  // Database
  databaseUrl: string;
  
  // Redis
  redisHost: string;
  redisPort: number;
  redisPassword?: string;
  redisDb: number;
  
  // JWT
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  jwtAccessExpiry: string;
  jwtRefreshExpiry: string;
  
  // Cloudinary
  cloudinaryCloudName: string;
  cloudinaryApiKey: string;
  cloudinaryApiSecret: string;
  
  // Email
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  emailFrom: string;
  
  // Payments
  bkash: {
    appKey: string;
    appSecret: string;
    username: string;
    password: string;
    baseUrl: string;
  };
  nagad: {
    merchantId: string;
    secretKey: string;
    baseUrl: string;
  };
  sslCommerz: {
    storeId: string;
    storePassword: string;
    baseUrl: string;
  };
  
  // Security
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
  bcryptRounds: number;
  
  // Cookie
  cookieSecret: string;
  cookieSecure: boolean;
  cookieSameSite: 'lax' | 'strict' | 'none';
  
  // Logging
  logLevel: string;
  logFilePath: string;
  
  // Feature Flags
  enableEmailVerification: boolean;
  enablePhoneOtp: boolean;
  enableNidVerification: boolean;
  enableFaceMatching: boolean;
  enableAiFraudDetection: boolean;
}

const config: Config = {
  // Server
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  apiPrefix: process.env.API_PREFIX || '/api/v1',
  apiUrl: process.env.API_URL || 'http://localhost:5000',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  adminUrl: process.env.ADMIN_URL || 'http://localhost:3001',
  
  // Database
  databaseUrl: process.env.DATABASE_URL || '',
  
  // Redis
  redisHost: process.env.REDIS_HOST || 'localhost',
  redisPort: parseInt(process.env.REDIS_PORT || '6379', 10),
  redisPassword: process.env.REDIS_PASSWORD || undefined,
  redisDb: parseInt(process.env.REDIS_DB || '0', 10),
  
  // JWT
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'default-access-secret-change-me',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'default-refresh-secret-change-me',
  jwtAccessExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
  jwtRefreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
  
  // Cloudinary
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  
  // Email
  smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
  smtpPort: parseInt(process.env.SMTP_PORT || '587', 10),
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  emailFrom: process.env.EMAIL_FROM || 'noreply@bazarhub.bd',
  
  // Payments
  bkash: {
    appKey: process.env.BKASH_APP_KEY || '',
    appSecret: process.env.BKASH_APP_SECRET || '',
    username: process.env.BKASH_USERNAME || '',
    password: process.env.BKASH_PASSWORD || '',
    baseUrl: process.env.BKASH_BASE_URL || 'https://checkout.sandbox.bka.sh/v1.2.0-beta',
  },
  nagad: {
    merchantId: process.env.NAGAD_MERCHANT_ID || '',
    secretKey: process.env.NAGAD_SECRET_KEY || '',
    baseUrl: process.env.NAGAD_BASE_URL || 'https://sandbox.nagad-payment.com',
  },
  sslCommerz: {
    storeId: process.env.SSLCOMMERZ_STORE_ID || '',
    storePassword: process.env.SSLCOMMERZ_STORE_PASSWORD || '',
    baseUrl: process.env.SSLCOMMERZ_BASE_URL || 'https://sandbox.sslcommerz.com',
  },
  
  // Security
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
  rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '12', 10),
  
  // Cookie
  cookieSecret: process.env.COOKIE_SECRET || 'default-cookie-secret-change-me',
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  cookieSameSite: (process.env.COOKIE_SAME_SITE as 'lax' | 'strict' | 'none') || 'lax',
  
  // Logging
  logLevel: process.env.LOG_LEVEL || 'debug',
  logFilePath: process.env.LOG_FILE_PATH || './logs',
  
  // Feature Flags
  enableEmailVerification: process.env.ENABLE_EMAIL_VERIFICATION !== 'false',
  enablePhoneOtp: process.env.ENABLE_PHONE_OTP !== 'false',
  enableNidVerification: process.env.ENABLE_NID_VERIFICATION !== 'false',
  enableFaceMatching: process.env.ENABLE_FACE_MATCHING !== 'false',
  enableAiFraudDetection: process.env.ENABLE_AI_FRAUD_DETECTION !== 'false',
};

// Validate required environment variables
const requiredEnvVars = [
  'DATABASE_URL',
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
];

if (config.nodeEnv === 'production') {
  requiredEnvVars.forEach((varName) => {
    if (!process.env[varName]) {
      throw new Error(`Missing required environment variable: ${varName}`);
    }
  });
}

export default config;
