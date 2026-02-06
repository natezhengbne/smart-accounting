import { transactionHistory } from '../db/schema';
import type { InferSelectModel } from 'drizzle-orm';
import { format } from 'date-fns';

type TransactionHistory = InferSelectModel<typeof transactionHistory>;

export class TemplateService {
    /**
     * Formats a transaction alert message for Telegram.
     * @param tx - The transaction to format
     * @returns HTML-formatted message string
     */
    static formatTransactionAlert(tx: TransactionHistory): string {
        const isIn = tx.direction === 'IN';
        const typeText = isIn ? '收款' : '转账';
        const statusEmoji = isIn ? '🟢' : '🔴';
        // Format: +100 USDT or -100 USDT
        const sign = isIn ? '+' : '-';
        const amountDisplay = `${sign}${tx.amount} ${tx.asset}`;

        // Address to display (The "Other" party)
        const counterParty = isIn ? tx.from : tx.to;
        const counterPartyLabel = isIn ? '付款方' : '收款方';

        return `
${statusEmoji} <b>TRON 交易提醒  |  ${typeText}</b>

💰 <b>金额: <code>${amountDisplay}</code></b>

监控账号:
<code>${tx.watchedAddress}</code>

${counterPartyLabel}:
<code>${counterParty}</code>

<a href="https://tronscan.org/#/transaction/${tx.txId}">在 Tronscan 查看</a>

`;
    }
}
