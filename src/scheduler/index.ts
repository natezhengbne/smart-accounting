import { ScannerService } from '../services/scannerService';
import { TransactionProcessorService } from '../services/transactionProcessorService';
import { WatchlistCacheService } from '../services/watchlistCacheService';

/**
 * Scheduler - Central entry point for all cron jobs / interval-based tasks.
 * 
 * All setInterval logic is managed here. Services only expose their core methods.
 * 
 * Jobs:
 * - ScannerService.scan(): Scans TRON blocks for transactions (30s interval)
 * - TransactionProcessorService.process(): Processes pending notifications (5s interval) 
 * - WatchlistCacheService.refresh(): Refreshes address cache (30s interval)
 */

interface Job {
    name: string;
    run: () => Promise<void> | void;
    intervalMs: number;
    timerId?: NodeJS.Timeout;
}

const jobs: Job[] = [
    { name: 'BlockScanner', run: () => ScannerService.scan(), intervalMs: 30_000 },
    { name: 'TransactionProcessor', run: () => TransactionProcessorService.process(), intervalMs: 30_000 },
    { name: 'WatchlistCache', run: () => WatchlistCacheService.refresh(), intervalMs: 30_000 },
];

let isStarted = false;

/**
 * Starts all scheduled jobs.
 * Runs each job immediately, then sets up intervals.
 */
import { Logger } from '../utils/logger';

// ... (imports)

export async function startScheduler(): Promise<void> {
    if (isStarted) {
        Logger.warn('Scheduler', 'Scheduler already started');
        return;
    }

    Logger.info('Scheduler', 'Starting Scheduler...');

    // Run all jobs in parallel during startup
    const startPromises = jobs.map(async (job) => {
        Logger.info('Scheduler', `Starting job: ${job.name} (every ${job.intervalMs / 1000}s)`);

        try {
            // Initial run (Fail-fast)
            await job.run();

            // Succeeded? Start interval
            job.timerId = setInterval(async () => {
                try {
                    await job.run();
                } catch (e) {
                    Logger.error(job.name, 'Runtime error', e);
                }
            }, job.intervalMs);

        } catch (e) {
            Logger.error(job.name, 'Failed to start', e);
            throw e; // Propagate to Promise.all
        }
    });

    try {
        await Promise.all(startPromises);
        Logger.info('Scheduler', '✅ All scheduled jobs started successfully');
        isStarted = true;
    } catch (e) {
        Logger.error('Scheduler', '💥 CRITICAL: One or more schedulers failed to start. Exiting...');
        process.exit(1);
    }
}

/**
 * Stops all scheduled jobs.
 */
export function stopScheduler(): void {
    for (const job of jobs) {
        if (job.timerId) {
            clearInterval(job.timerId);
            job.timerId = undefined;
        }
    }
    isStarted = false;
    Logger.error('Scheduler', '🛑 Scheduler stopped');
}

/**
 * Returns current scheduler status for monitoring.
 */
export function getSchedulerStats() {
    return {
        isRunning: isStarted,
        jobs: jobs.map(j => ({
            name: j.name,
            intervalMs: j.intervalMs,
            status: j.timerId ? 'running' : 'stopped'
        }))
    };
}
