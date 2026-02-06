import PQueue from 'p-queue';

/**
 * ┌─────────────────────────────────────┐
                    │         Global Queue                │
                    │    30 messages/sec (all chats)      │
                    └─────────────┬───────────────────────┘
                                  │
          ┌───────────────────────┼───────────────────────┐
          ▼                       ▼                       ▼
   ┌─────────────┐         ┌─────────────┐         ┌─────────────┐
   │ Chat Queue  │         │ Chat Queue  │         │ Chat Queue  │
   │  User A     │         │  User B     │         │  User C     │
   │ 1 msg/sec   │         │ 1 msg/sec   │         │ 1 msg/sec   │
   └─────────────┘         └─────────────┘         └─────────────┘
 * Telegram Rate Limits:
 * - Global: 30 messages/second (across all chats)
 * - Per-chat (private): 1 message/second (to the same user)
 * 
 * This module implements a two-tier queue system:
 * 1. Global queue: limits total throughput to 30 msg/sec
 * 2. Per-chat queues: limits each chat to 1 msg/sec
 * 
 * Monitoring: getQueueStats() function for debugging

 */

// Global limit: max 30 messages/second across all chats
const globalQueue = new PQueue({
    concurrency: 30,
    interval: 1000,
    intervalCap: 30
});

// Per-chat queues: max 1 message/second per chat
const chatQueues = new Map<string, PQueue>();

// Idle timeout for cleanup (5 minutes)
const IDLE_TIMEOUT_MS = 5 * 60 * 1000;
const chatQueueTimers = new Map<string, NodeJS.Timeout>();

function getChatQueue(chatId: string): PQueue {
    // Reset idle timer
    if (chatQueueTimers.has(chatId)) {
        clearTimeout(chatQueueTimers.get(chatId)!);
    }

    if (!chatQueues.has(chatId)) {
        chatQueues.set(chatId, new PQueue({
            concurrency: 1,
            interval: 1000,
            intervalCap: 1  // 1 msg/sec per chat
        }));
    }

    // Set idle cleanup timer
    chatQueueTimers.set(chatId, setTimeout(() => {
        const queue = chatQueues.get(chatId);
        if (queue && queue.size === 0 && queue.pending === 0) {
            chatQueues.delete(chatId);
            chatQueueTimers.delete(chatId);
        }
    }, IDLE_TIMEOUT_MS));

    return chatQueues.get(chatId)!;
}

/**
 * Queue a notification task with proper Telegram rate limiting.
 * Respects both global (30/sec) and per-chat (1/sec) limits.
 * 
 * @param chatId - The Telegram chat ID
 * @param fn - The async function to execute
 * @returns Promise resolving to the function result
 */
export async function queueNotification<T>(
    chatId: string,
    fn: () => Promise<T>
): Promise<T> {
    const chatQueue = getChatQueue(chatId);

    // Wrap in global queue to respect 30/sec total limit
    return globalQueue.add(() => chatQueue.add(fn)) as Promise<T>;
}

/**
 * Get current queue statistics for monitoring.
 */
export function getQueueStats() {
    return {
        globalPending: globalQueue.pending,
        globalSize: globalQueue.size,
        activeChatQueues: chatQueues.size,
        chatQueueDetails: Array.from(chatQueues.entries()).map(([id, q]) => ({
            chatId: id,
            pending: q.pending,
            size: q.size
        }))
    };
}
