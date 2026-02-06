import TronTxDecoder from '@beycan/tron-tx-decoder';
import { TronWeb } from 'tronweb';
import { config } from '../config';

export interface DecodedTransaction {
    txId: string;
    from: string;
    to: string;
    amount: string;
    asset: 'TRX' | 'USDT' | 'UNKNOWN';
}

export interface TronTransaction {
    txID: string;
    raw_data?: {
        contract?: Array<{
            type: string;
            parameter: {
                value: {
                    owner_address?: string;
                    to_address?: string;
                    contract_address?: string;
                    amount?: number;
                    data?: string;
                    [key: string]: unknown;
                };
            };
        }>;
    };
}

export class LedgerService {
    static USDT_CONTRACT = config.USDT_CONTRACT;
    private static tronWeb = new TronWeb({
        fullHost: config.TRONGRID_API_URL,
        headers: { 'TRON-PRO-API-KEY': config.TRONGRID_API_KEY }
    });
    private static decoder = new TronTxDecoder(config.TRONGRID_API_URL);

    /**
     * Decodes a raw TRON transaction into a standardized format.
     * Supports TRX transfers and USDT (TRC20) transfers.
     */
    static async decode(tx: unknown): Promise<DecodedTransaction | null> {
        const transaction = tx as TronTransaction;
        if (!transaction.txID || !transaction.raw_data?.contract?.[0]) {
            return null;
        }

        const contract = transaction.raw_data.contract[0];
        let from = '';
        let to = '';
        let amount = '0';
        let asset: DecodedTransaction['asset'] = 'UNKNOWN';

        try {
            if (contract.type === 'TransferContract') {
                // Native TRX transfer
                const value = contract.parameter.value;
                from = this.toBase58(value.owner_address ?? '');
                to = this.toBase58(value.to_address ?? '');
                amount = String((value.amount || 0) / 1_000_000); // Sun to TRX
                asset = 'TRX';
            } else if (contract.type === 'TriggerSmartContract') {
                // TRC20 Token Transfer
                const value = contract.parameter.value;
                const contractAddress = this.toBase58(value.contract_address ?? '');

                if (contractAddress === this.USDT_CONTRACT) {
                    try {
                        const decoded = await this.decoder.decodeInputById(transaction.txID);

                        if (decoded.methodName === 'transfer') {
                            from = this.toBase58(value.owner_address ?? '');
                            to = decoded.decodedInput._to as string || '';
                            const rawAmount = String(decoded.decodedInput._value || '0');
                            amount = String(Number(rawAmount) / 1_000_000); // USDT has 6 decimals
                            asset = 'USDT';
                        }
                    } catch (decodeError) {
                        // Fallback: Manual hex decoding if tron-tx-decoder fails
                        const data = value.data;
                        if (data?.startsWith('a9059cbb')) {
                            from = this.toBase58(value.owner_address ?? '');
                            const recipientHex = data.substring(8, 72).replace(/^0+/, '');
                            to = this.toBase58('41' + recipientHex.padStart(40, '0'));
                            const amountHex = data.substring(72, 136).replace(/^0+/, '') || '0';
                            amount = String(parseInt(amountHex, 16) / 1_000_000);
                            asset = 'USDT';
                        }
                    }
                }
            }
        } catch (e) {
            console.error('LedgerService decode error:', e);
            return null;
        }

        if (!from || !to || asset === 'UNKNOWN') {
            return null;
        }

        return { txId: transaction.txID, from, to, amount, asset };
    }

    /**
     * Converts a hex address to Base58 format.
     */
    private static toBase58(hexAddress: string): string {
        if (!hexAddress) return '';
        try {
            return this.tronWeb.address.fromHex(hexAddress);
        } catch {
            return hexAddress; // Already Base58 or invalid
        }
    }
}
