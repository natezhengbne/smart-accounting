import { db } from '../db';
import { transactionHistory } from '../db/schema';
import { eq } from 'drizzle-orm';
import { LedgerService } from './ledgerService.ts';
import { WatchlistCacheService } from './watchlistCacheService.ts';
import type { DecodedTransaction, TronTransaction } from './ledgerService.ts';
import { Logger } from '../utils/logger';

export class MonitorService {
    /**
     * Processes a transaction from a block or webhook.
     * Uses LedgerService for decoding and saves to DB if relevant.
     */
    static async handleTransaction(tx: TronTransaction) {
        const decoded = await LedgerService.decode(tx);
        if (!decoded) return;
        await this.saveTransaction(decoded);
    }

    /**
     * Saves a decoded transaction to the database.
     * Only saves if the address is being watched.
     */
    static async saveTransaction(decoded: DecodedTransaction) {
        // 1. Fast check against cached watchlist (O(1) lookup)
        const isSenderWatched = WatchlistCacheService.isWatched(decoded.from);
        const isReceiverWatched = WatchlistCacheService.isWatched(decoded.to);

        if (!isSenderWatched && !isReceiverWatched) {
            return; // No one is watching these addresses
        }

        // Determine direction: which watched address is involved
        const direction = isSenderWatched ? 'OUT' : 'IN';
        const watchedAddress = isSenderWatched ? decoded.from : decoded.to;

        // 2. Idempotency Check
        const [existing] = await db.select()
            .from(transactionHistory)
            .where(eq(transactionHistory.txId, decoded.txId))
            .limit(1);

        if (existing) return;

        // 3. Save to DB with PENDING status
        await db.insert(transactionHistory).values({
            txId: decoded.txId,
            from: decoded.from,
            to: decoded.to,
            amount: decoded.amount,
            asset: decoded.asset,
            direction,
            watchedAddress,
            status: 'PENDING'
        });

        Logger.info('Monitor', `💾 Saved transaction ${decoded.txId} (${decoded.asset})`);
    }

    // Legacy support for Hono webhook
    static async handleWebhook(txData: TronTransaction) {
        return this.handleTransaction(txData);
    }
}
