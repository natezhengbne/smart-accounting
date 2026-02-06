import { Hono } from 'hono';
import { MonitorService } from '../services/monitorService';

const app = new Hono();

app.post('/webhook/tron', async (c) => {
    try {
        const body = await c.req.json();

        // Outbox Pattern: Save -> Queue
        // We await the DB save to ensure reliability before returning 200.
        // If DB save fails, we fail the request (sender retries).
        // If Queue add fails (memory), we still have it in DB as PENDING for recovery.
        await MonitorService.handleWebhook(body);

        return c.json({ status: 'ok' });
    } catch (e: any) {
        console.error('Webhook processing error:', e);
        return c.json({ status: 'error', message: e.message }, 500);
    }
});

export default app;
