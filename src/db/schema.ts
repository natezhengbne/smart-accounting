import { sqliteTable, text, integer, index, unique } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// --- User ---
export const user = sqliteTable('User', {
    id: text('id').primaryKey(), // Telegram User ID
    username: text('username'),
    createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

// --- Watchlist ---
export const watchlist = sqliteTable('Watchlist', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    address: text('address').notNull(),
    userId: text('userId').notNull().references(() => user.id),
    createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
    addressIdx: index('Watchlist_address_idx').on(table.address),
    userAddressUnique: unique('Watchlist_userId_address_key').on(table.userId, table.address),
}));

// --- TransactionHistory ---
export const transactionHistory = sqliteTable('TransactionHistory', {
    txId: text('txId').primaryKey(),
    from: text('from').notNull(),
    to: text('to').notNull(),
    amount: text('amount').notNull(), // Store as string to handle large/precise values
    asset: text('asset').notNull(), // "TRX" or "USDT"
    direction: text('direction').notNull(), // "IN" or "OUT"
    watchedAddress: text('watchedAddress').notNull(),
    status: text('status').notNull(), // "PENDING", "SUCCESS", "FAILED"
    createdAt: integer('createdAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
    watchedAddressIdx: index('TransactionHistory_watchedAddress_idx').on(table.watchedAddress),
    statusIdx: index('TransactionHistory_status_idx').on(table.status),
}));

// --- ScannerConfig ---
export const scannerConfig = sqliteTable('ScannerConfig', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    lastScannedBlock: integer('lastScannedBlock', { mode: 'number' }).notNull().default(0),
    updatedAt: integer('updatedAt', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`).$onUpdate(() => new Date()),
});
