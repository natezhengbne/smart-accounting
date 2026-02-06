import { db } from '../db';
import { watchlist, transactionHistory } from '../db/schema';
import { eq } from 'drizzle-orm';
import { BotService } from '../bot/botService';
import { TemplateService } from '../bot/templateService';
import type { InferSelectModel } from 'drizzle-orm';

type TransactionHistoryType = InferSelectModel<typeof transactionHistory>;

export class NotifyService {
    /**
     * Sends notification for a transaction.
     * Uses watchedAddress from transaction to find users.
     */
    static async processTransaction(tx: TransactionHistoryType) {
        // Get all users watching this address
        const watchers = await db.select({ userId: watchlist.userId })
            .from(watchlist)
            .where(eq(watchlist.address, tx.watchedAddress));

        if (watchers.length === 0) return;

        // Format and send message
        const msg = TemplateService.formatTransactionAlert(tx);
        const userIds = watchers.map(w => w.userId);
        await BotService.sendMessageToMany(userIds, msg);
    }
}
