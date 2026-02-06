import { TronWeb } from 'tronweb';
import { db } from '../db';
import { scannerConfig } from '../db/schema';
import { eq } from 'drizzle-orm';
import { LedgerService } from './ledgerService.ts';
import { MonitorService } from './monitorService.ts';
import { config as appConfig } from '../config';
import { Logger } from '../utils/logger';

export class ScannerService {
    private static tronWeb = new TronWeb({
        fullHost: appConfig.TRONGRID_API_URL,
        headers: { 'TRON-PRO-API-KEY': appConfig.TRONGRID_API_KEY }
    });
    private static isRunning = false;

    /**
     * Scans TRON blocks for new transactions.
     * Called by scheduler on interval.
     */
    static async scan() {
        if (this.isRunning) return;
        this.isRunning = true;

        try {
            // 1. Get/Initialize config
            let [currentConfig] = await db.select().from(scannerConfig).limit(1);

            if (!currentConfig) {
                const latestBlock = await this.tronWeb.trx.getCurrentBlock();
                const startBlock = latestBlock.block_header.raw_data.number;
                const result = await db.insert(scannerConfig).values({
                    lastScannedBlock: startBlock - 1
                }).returning();
                currentConfig = result[0];
            }

            // 2. Get latest network block (with safety buffer for potential rollbacks)
            const CONFIRMATION_BLOCKS = 12;
            const currentBlock = await this.tronWeb.trx.getCurrentBlock();
            const latestNetworkBlock = currentBlock.block_header.raw_data.number - CONFIRMATION_BLOCKS;
            let lastScanned = currentConfig.lastScannedBlock;
            const MAX_CATCHUP_BLOCKS = 600; // ~30 minutes (3s per block)

            // 3. Check catch-up distance
            if (latestNetworkBlock - lastScanned > MAX_CATCHUP_BLOCKS) {
                Logger.warn('Scanner', `🕒 Scanner is too far behind (${latestNetworkBlock - lastScanned} blocks).`);
                Logger.warn('Scanner', `🚀 Jumping to ${latestNetworkBlock - 20} to stay current.`);
                lastScanned = latestNetworkBlock - 20;

                // Sync the jump back to DB
                await db.update(scannerConfig)
                    .set({ lastScannedBlock: lastScanned })
                    .where(eq(scannerConfig.id, currentConfig.id));
            }

            if (lastScanned >= latestNetworkBlock) {
                this.isRunning = false;
                return;
            }

            Logger.info('Scanner', `📡 Scanning blocks ${lastScanned + 1} to ${latestNetworkBlock}...`);

            // 3. Scan range
            for (let i = lastScanned + 1; i <= latestNetworkBlock; i++) {
                try {
                    // Fetch block with transactions
                    const block = await this.tronWeb.trx.getBlock(i);
                    if (block && block.transactions) {
                        Logger.info('Scanner', `📦 Block ${i}: ${block.transactions.length} transactions`);
                        for (const tx of block.transactions) {
                            const decoded = await LedgerService.decode(tx);
                            if (decoded) {
                                await MonitorService.saveTransaction(decoded);
                            }
                        }
                    }
                } catch (e) {
                    Logger.error('Scanner', `❌ Error scanning block ${i}:`, e);
                    // Optionally break here or continue
                }

                // Update pointer after each block to be safe
                lastScanned = i;
                await db.update(scannerConfig)
                    .set({ lastScannedBlock: i })
                    .where(eq(scannerConfig.id, currentConfig.id));
            }

        } catch (error) {
            Logger.error('Scanner', '⚠️ Scanner Loop Error:', error);
        } finally {
            this.isRunning = false;
        }
    }
}
