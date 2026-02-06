// Fix for TronWeb + Bun compatibility (ReferenceError: Can't find variable: proto)
(globalThis as any).proto = (globalThis as any).proto || {};

import { Hono } from 'hono';
import webhookApp from './webhook';
import { bot } from './bot';
import { startScheduler } from './scheduler';
import { config, validateConfig } from './config';
import { initDb } from './db';
import { Logger } from './utils/logger';

const app = new Hono();

// Mount webhook routes
app.route('/', webhookApp);

// Start all services
Logger.info('App', '🚀 Starting TRON Monitor Bot...');
validateConfig();

// Initialize DB tables (for standalone binary)
initDb();

// 1. Start Bot (Polling)
bot.start({
    onStart: (botInfo) => {
        Logger.info('Bot', `🤖 Bot @${botInfo.username} started!`);
    }
}).catch(e => {
    Logger.error('Bot', '❌ Bot failed to start:', e);
});

// 2. Start all scheduled jobs (scanner, processor, cache)
startScheduler();

// 3. Export for Bun
export default {
    port: config.PORT,
    fetch: app.fetch
};
