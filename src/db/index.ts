import { Database } from 'bun:sqlite';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { config } from '../config';
import * as schema from './schema';
import { Logger } from '../utils/logger';

// Extract filename from "file:..." URL or use raw path
const dbPath = config.DATABASE_URL.startsWith('file:')
    ? config.DATABASE_URL.slice(5)
    : config.DATABASE_URL;

const sqlite = new Database(dbPath);
export const db = drizzle(sqlite, { schema });

/**
 * Initializes the database tables if they don't exist.
 * This allows the binary to be standalone without needing "db push" or migration files.
 */
export function initDb() {
    Logger.info('DB', `📂 Initializing Database at: ${dbPath}`);

    // User Table
    sqlite.run(`
        CREATE TABLE IF NOT EXISTS "User" (
            "id" text PRIMARY KEY NOT NULL,
            "username" text,
            "createdAt" integer DEFAULT (unixepoch()) NOT NULL
        );
    `);

    // Watchlist Table
    sqlite.run(`
        CREATE TABLE IF NOT EXISTS "Watchlist" (
            "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
            "address" text NOT NULL,
            "userId" text NOT NULL,
            "createdAt" integer DEFAULT (unixepoch()) NOT NULL,
            FOREIGN KEY ("userId") REFERENCES "User"("id") ON UPDATE no action ON DELETE no action
        );
    `);
    sqlite.run(`CREATE INDEX IF NOT EXISTS "Watchlist_address_idx" ON "Watchlist" ("address");`);
    sqlite.run(`CREATE UNIQUE INDEX IF NOT EXISTS "Watchlist_userId_address_key" ON "Watchlist" ("userId", "address");`);

    // TransactionHistory Table
    sqlite.run(`
        CREATE TABLE IF NOT EXISTS "TransactionHistory" (
            "txId" text PRIMARY KEY NOT NULL,
            "from" text NOT NULL,
            "to" text NOT NULL,
            "amount" text NOT NULL,
            "asset" text NOT NULL,
            "direction" text NOT NULL,
            "watchedAddress" text NOT NULL,
            "status" text NOT NULL,
            "createdAt" integer DEFAULT (unixepoch()) NOT NULL
        );
    `);
    sqlite.run(`CREATE INDEX IF NOT EXISTS "TransactionHistory_watchedAddress_idx" ON "TransactionHistory" ("watchedAddress");`);
    sqlite.run(`CREATE INDEX IF NOT EXISTS "TransactionHistory_status_idx" ON "TransactionHistory" ("status");`);

    // ScannerConfig Table
    sqlite.run(`
        CREATE TABLE IF NOT EXISTS "ScannerConfig" (
            "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
            "lastScannedBlock" integer DEFAULT 0 NOT NULL,
            "updatedAt" integer DEFAULT (unixepoch()) NOT NULL
        );
    `);

    Logger.info('DB', '✅ Database tables verified.');

}
