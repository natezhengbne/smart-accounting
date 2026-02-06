import { db } from '../db';
import { transactionHistory } from '../db/schema';
import { eq, asc } from 'drizzle-orm';
import { NotifyService } from './notifyService.ts';
import { Logger } from '../utils/logger';

/**
 * Processes pending transactions from the database.
 * Called by scheduler on interval.
 * 
 * Note: Rate limiting is handled by BotService via the queue system.
 */
export class TransactionProcessorService {
    private static isRunning = false;

    /**
     * Finds all PENDING transactions and processes them for notification.
     * Called by scheduler on interval.
     */
    static async process() {
        if (this.isRunning) return;
        this.isRunning = true;

        try {
            const pending = await db.select()
                .from(transactionHistory)
                .where(eq(transactionHistory.status, 'PENDING'))
                .orderBy(asc(transactionHistory.createdAt))
                .limit(100);

            if (pending.length > 0) {
                Logger.info('TransactionProcessor', `📤 Found ${pending.length} pending transactions`);

                for (const tx of pending) {
                    // Update status to QUEUED first to prevent duplicate processing
                    await db.update(transactionHistory)
                        .set({ status: 'QUEUED' })
                        .where(eq(transactionHistory.txId, tx.txId));

                    try {
                        // BotService handles rate limiting internally
                        await NotifyService.processTransaction(tx);

                        await db.update(transactionHistory)
                            .set({ status: 'SUCCESS' })
                            .where(eq(transactionHistory.txId, tx.txId));
                    } catch (error) {
                        Logger.error('TransactionProcessor', `Failed to notify for ${tx.txId}:`, error);

                        await db.update(transactionHistory)
                            .set({ status: 'FAILED' })
                            .where(eq(transactionHistory.txId, tx.txId));
                    }
                }
            }
        } catch (e) {
            Logger.error('TransactionProcessor', '❌ Error:', e);
        } finally {
            this.isRunning = false;
        }
    }
}
