import dotenv from 'dotenv';
import path from 'path';
import { Logger } from '../utils/logger';

// Load .env file from the directory of the startup script/executable
const startupDir = path.dirname(process.argv[1] || process.cwd());
dotenv.config({ path: path.resolve(startupDir, '.env') });

/**
 * Centralized application configuration.
 * All environment variables are read once here and exported as typed constants.
 * 
 * This decouples the application from process.env and provides:
 * - Type safety
 * - Default values
 * - Validation
 * - Single source of truth
 */

function required(key: string): string {
    const value = process.env[key];
    if (!value || value === 'your-api-key-here' || value.trim() === '') {
        console.error(`\x1b[31m❌ Error: Missing or invalid required environment variable: ${key}\x1b[0m`);
        console.error(`   Please set it in your .env file.`);
        process.exit(1);
    }
    return value;
}

function optional(key: string, defaultValue: string): string {
    return process.env[key] || defaultValue;
}

// App identity
const APP_NAME = required('APP_NAME');
const NODE_ENV = optional('NODE_ENV', 'dev') as 'dev' | 'prod';

// Database location: 
// In DEV: Keep in project root (consistent with Drizzle Kit)
// In PROD: Keep next to executable (portable)
const dbFileName = `${APP_NAME}-${NODE_ENV}.db`;
const dbDir = NODE_ENV === 'dev'
    ? process.cwd()
    : path.dirname(process.argv[1] || process.cwd());

const defaultDbFile = `file:${path.resolve(dbDir, dbFileName)}`;

export const config = {
    // App
    APP_NAME,
    NODE_ENV,
    IS_PROD: NODE_ENV === 'prod',

    // Database
    DATABASE_URL: optional('DATABASE_URL', defaultDbFile),

    // Telegram Bot
    BOT_TOKEN: required('BOT_TOKEN'),

    // Server
    PORT: parseInt(optional('PORT', '3000'), 10),

    // TronGrid API
    TRONGRID_API_KEY: required('TRONGRID_API_KEY'),
    TRONGRID_API_URL: 'https://api.trongrid.io',


    // USDT Contract Address (mainnet)
    USDT_CONTRACT: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
} as const;



// ... (existing code)

// Validate on startup
export function validateConfig(): void {
    Logger.info('Config', `⚙️  Config loaded:`);
    Logger.info('Config', `   APP_NAME: ${config.APP_NAME}`);
    Logger.info('Config', `   NODE_ENV: ${config.NODE_ENV}`);
    Logger.info('Config', `   PORT: ${config.PORT}`);
    Logger.info('Config', `   DATABASE_URL: ${config.DATABASE_URL}`);
    Logger.info('Config', `   BOT_TOKEN: ${config.BOT_TOKEN.slice(0, 10)}...`);
    Logger.info('Config', `   TRONGRID_API_KEY: ${config.TRONGRID_API_KEY ? '✓ Set' : '⚠ Not set (rate limited)'}`);
}
