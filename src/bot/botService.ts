import { bot } from './index';
import { queueNotification } from '../queue';

export class BotService {
    /**
     * Sends an HTML message to a Telegram user with rate limiting.
     * Uses the queue system to respect Telegram's rate limits.
     * @param userId - The Telegram user ID (chat ID)
     * @param message - The HTML-formatted message to send
     */
    static async sendMessage(userId: string, message: string): Promise<boolean> {
        return queueNotification(userId, async () => {
            try {
                await bot.api.sendMessage(userId, message, { parse_mode: 'HTML', link_preview_options: { is_disabled: true } });
                return true;
            } catch (e) {
                console.error(`Failed to send to user ${userId}`, e);
                return false;
            }
        });
    }

    /**
     * Sends a message to multiple users with rate limiting.
     * Each user message is queued independently.
     * @param userIds - Array of Telegram user IDs
     * @param message - The HTML-formatted message to send
     */
    static async sendMessageToMany(userIds: string[], message: string): Promise<void> {
        await Promise.all(userIds.map(userId => this.sendMessage(userId, message)));
    }
}
