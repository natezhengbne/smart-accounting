import { Bot } from 'grammy';
import { UserService } from '../services/userService';
import { TronWeb } from 'tronweb';
import { config } from '../config';

export const bot = new Bot(config.BOT_TOKEN);

const WELCOME_MSG =
    '👋 <b>欢迎使用 TRON 智能管账助手！</b>\n\n' +
    '您可以发送以下指令管理监控地址：\n\n' +
    '✅ <b>添加监控</b>\n' +
    '<code>/add &lt;地址&gt;</code>\n' +
    '<i>例如：/add T9yD14Nj9j7...</i>\n\n' +
    '📋 <b>查看监控列表</b>\n' +
    '<code>/list</code>\n\n' +
    '🗑 <b>移除监控</b>\n' +
    '<code>/remove &lt;地址&gt;</code>\n\n' +
    '⚠️ <i>每位用户限制监控 5 个地址</i>';

bot.command('start', (ctx) => ctx.reply(WELCOME_MSG, { parse_mode: 'HTML' }));

bot.command('add', async (ctx) => {
    const address = ctx.match; // Argument
    if (!address || typeof address !== 'string') return ctx.reply('⚠️ 格式错误。\n请使用：<code>/add &lt;TRON地址&gt;</code>', { parse_mode: 'HTML' });

    // Validation
    try {
        const tronWeb = new TronWeb({ fullHost: 'https://api.trongrid.io' });
        const isValid = tronWeb.isAddress(address);
        if (!isValid) return ctx.reply('❌ 无效的 TRON 地址。');
    } catch (e) {
        console.error("TronWeb validation error", e);
        return ctx.reply('❌ 地址验证失败，请稍后重试。');
    }

    try {
        const user = ctx.from;
        if (!user) return;
        await UserService.addWatch(String(user.id), address, user.username);
        ctx.reply(`✅ <b>添加成功！</b>\n正在监控：<code>${address}</code>`, { parse_mode: 'HTML' });
    } catch (e: any) {
        // Translate common errors
        const msg = e.message === 'Watchlist limit reached (Max 5 addresses).'
            ? '❌ 达到上限：每位用户最多监控 5 个地址。'
            : `❌ 错误: ${e.message}`;
        ctx.reply(msg);
    }
});

bot.command('list', async (ctx) => {
    const user = ctx.from;
    if (!user) return;
    const list = await UserService.getWatchlist(String(user.id));
    if (list.length === 0) return ctx.reply('📭 您的监控列表是空的。\n请使用 <code>/add &lt;地址&gt;</code> 添加。', { parse_mode: 'HTML' });

    const formatted = list.map((w, i) => `${i + 1}. <code>${w.address}</code>`).join('\n');
    ctx.reply(`<b>📋 您的监控列表：</b>\n\n${formatted}`, { parse_mode: 'HTML' });
});

bot.command('remove', async (ctx) => {
    const address = ctx.match;
    if (!address || typeof address !== 'string') return ctx.reply('⚠️ 格式错误。\n请使用：<code>/remove &lt;地址&gt;</code>', { parse_mode: 'HTML' });

    const user = ctx.from;
    if (!user) return;

    const removed = await UserService.removeWatch(String(user.id), address);
    ctx.reply(removed ? `🗑 <b>已移除</b>\n<code>${address}</code>` : '❌ 您的监控列表中未找到该地址。', { parse_mode: 'HTML' });
});

// Wildcard / Catch-all handler
// If no command matched, show the welcome menu
bot.on('message', async (ctx) => {
    // Only reply to private chats to avoid spamming groups
    if (ctx.chat.type === 'private') {
        await ctx.reply(WELCOME_MSG, { parse_mode: 'HTML' });
    }
});
