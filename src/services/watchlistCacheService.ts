import { db } from '../db';
import { watchlist } from '../db/schema';
import { Logger } from '../utils/logger';

/**
 * In-memory cache for watched addresses.
 * Called by scheduler on interval to stay in sync with database.
 */
export class WatchlistCacheService {
    private static watchedAddresses: Set<string> = new Set();

    /**
     * Refreshes the cache from the database.
     * Called by scheduler on interval.
     */
    static async refresh() {
        try {
            const results = await db.select({ address: watchlist.address }).from(watchlist);

            this.watchedAddresses = new Set(results.map(w => w.address));
            Logger.info('WatchlistCache', `Loaded ${this.watchedAddresses.size} addresses`);
        } catch (e) {
            Logger.error('WatchlistCache', 'Refresh error:', e);
        }
    }

    /**
     * Checks if an address is being watched.
     * Fast O(1) lookup from memory.
     */
    static isWatched(address: string): boolean {
        return this.watchedAddresses.has(address);
    }

    /**
     * Checks if either the from or to address is being watched.
     */
    static isRelevant(from: string, to: string): boolean {
        return this.watchedAddresses.has(from) || this.watchedAddresses.has(to);
    }

    /**
     * Returns the current count of watched addresses.
     */
    static get count(): number {
        return this.watchedAddresses.size;
    }

    /**
     * Forces an immediate refresh (e.g., after adding/removing an address).
     */
    static async invalidate() {
        await this.refresh();
    }
}
