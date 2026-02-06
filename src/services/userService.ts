import { db } from '../db';
import { user, watchlist } from '../db/schema';
import { eq, and, count, sql } from 'drizzle-orm';
import { WatchlistCacheService } from './watchlistCacheService.ts';

export class UserService {
    static async getWatchlist(userId: string) {
        return db.select({ address: watchlist.address })
            .from(watchlist)
            .where(eq(watchlist.userId, userId));
    }

    static async addWatch(userId: string, address: string, username?: string) {
        // 1. Ensure user exists (Upsert)
        if (username) {
            await db.insert(user)
                .values({ id: userId, username })
                .onConflictDoUpdate({
                    target: user.id,
                    set: { username }
                });
        } else {
            await db.insert(user)
                .values({ id: userId })
                .onConflictDoNothing();
        }

        // 2. Check limit (Max 5)
        const [result] = await db.select({ count: count() })
            .from(watchlist)
            .where(eq(watchlist.userId, userId));

        if (result.count >= 5) {
            throw new Error('Watchlist limit reached (Max 5 addresses).');
        }

        // 3. Add to watchlist
        // Check existence first to emulate Drizzle behavior or use ON CONFLICT DO NOTHING
        const [existing] = await db.select()
            .from(watchlist)
            .where(and(
                eq(watchlist.userId, userId),
                eq(watchlist.address, address)
            ))
            .limit(1);

        if (existing) {
            return existing; // Already watching
        }

        const [newEntry] = await db.insert(watchlist)
            .values({ userId, address })
            .returning();

        // Invalidate cache after adding
        await WatchlistCacheService.invalidate();
        return newEntry;
    }

    static async removeWatch(userId: string, address: string) {
        // We need to find the ID or deleteMany
        const result = await db.delete(watchlist)
            .where(and(
                eq(watchlist.userId, userId),
                eq(watchlist.address, address)
            ))
            .returning({ id: watchlist.id }); // Returning ID to check if something was deleted

        // Invalidate cache after removing
        if (result.length > 0) {
            await WatchlistCacheService.invalidate();
        }
        return result.length > 0;
    }

    static async getAllMonitoredAddresses() {
        // Useful for startup or caching if needed, 
        // but MonitorService will likely query by address on incoming Tx.
        // For now, no-op or specific query.
        // If we want to check if an address is monitored by ANYONE:

    }
}
