require('dotenv').config();

module.exports = {
  port: parseInt(process.env.PORT) || 3000,
  env: process.env.NODE_ENV || 'development',

  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'quiz_platform',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  ai: {
    mimo: {
      apiKey: process.env.MIMO_API_KEY || '',
      apiUrl: process.env.MIMO_API_URL || '',
    },
    deepseek: {
      apiKey: process.env.DEEPSEEK_API_KEY || '',
      apiUrl: process.env.DEEPSEEK_API_URL || '',
    },
  },

  upload: {
    maxSize: parseInt(process.env.UPLOAD_MAX_SIZE) || 50 * 1024 * 1024,
    tempFileRetentionDays: parseInt(process.env.TEMP_FILE_RETENTION_DAYS) || 3,
  },
};