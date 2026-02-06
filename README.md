# TRON TRON Smart Accounting Bot

A high-performance, self-contained Telegram Bot for monitoring TRON network transactions. Built with **Bun**, **Drizzle ORM**, **grammY**, and **Hono**.

## ✨ Features

- **📱 Localized Chinese Interface**: All bot commands and notifications in Chinese
- **🔍 Real-time Monitoring**: Scans TRON blocks every 30 seconds for USDT transactions
- **💾 Outbox Pattern**: Transactions saved to DB immediately, processed asynchronously
- **🚀 Fail-Fast Scheduler**: Application exits if any scheduler fails to start
- **📦 Single Binary Deployment**: Compiles to a standalone `.exe` with embedded database initialization

## 📋 Prerequisites

- [Bun](https://bun.sh) v1.1+
- Windows (for `.exe` build) or any OS supporting Bun

## 🛠️ Setup

### 1. Install Dependencies
```bash
bun install
```

### 2. Environment Configuration
Copy `.env.template` to `.env` and configure:

```env
APP_NAME="smart-accounting"
NODE_ENV="dev"
BOT_TOKEN="your_telegram_bot_token_here"
PORT=3030
TRONGRID_API_KEY="your_trongrid_api_key_here"
DATABASE_URL="file:./smart-accounting-dev.db"
```

**Required Variables:**
- `APP_NAME`: Application identifier
- `BOT_TOKEN`: Telegram Bot API token (from [@BotFather](https://t.me/botfather))
- `TRONGRID_API_KEY`: TronGrid API key (from [TronGrid](https://www.trongrid.io/))

**Optional Variables:**
- `NODE_ENV`: `dev` or `prod` (default: `dev`)
- `PORT`: HTTP server port (default: `3000`)
- `DATABASE_URL`: SQLite database path (auto-generated if not specified)

### 3. Database Initialization
**No manual setup required!** The database tables are created automatically on first run.

## 🚀 Running the App

### Development Mode
```bash
bun run dev
```
Runs with hot-reload enabled.

### Production Mode
```bash
bun run start
```

### Build Standalone Executable
```bash
bun run build:exe
```
Creates `dist/tron-bot.exe` with bundled dependencies. Copy `dist/.env.template` to `dist/.env` and configure before running.

## 🤖 Bot Commands

| Command | Description |
|---------|-------------|
| `/start` | Display welcome message and command list |
| `/add <address>` | Monitor a TRON address (Max 5 per user) |
| `/list` | List all watched addresses |
| `/remove <address>` | Stop monitoring an address |

**Example:**
```
/add T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb
```

## 📂 Project Structure

```
src/
├── bot/              # Telegram bot logic (grammY)
│   ├── index.ts      # Bot initialization & command handlers
│   ├── botService.ts # Message queue & rate limiting
│   └── templateService.ts # Message formatting
├── config/           # Centralized configuration
├── db/               # Database layer (Drizzle ORM)
│   ├── index.ts      # DB client & auto-initialization
│   └── schema.ts     # Table definitions
├── scheduler/        # Cron jobs & intervals
├── services/         # Business logic
│   ├── scannerService.ts         # Block scanning
│   ├── transactionProcessorService.ts # Notification processing
│   ├── monitorService.ts         # Transaction filtering
│   ├── watchlistCacheService.ts  # In-memory address cache
│   ├── userService.ts            # User & watchlist management
│   └── notifyService.ts          # Telegram notifications
├── utils/            # Utilities
│   └── logger.ts     # Standardized logging
└── index.ts          # Application entry point
```

## 🔧 Technical Stack

| Component | Technology |
|-----------|------------|
| **Runtime** | Bun |
| **Database** | SQLite + Drizzle ORM |
| **Bot Framework** | grammY |
| **HTTP Server** | Hono |
| **Queue** | p-queue |
| **Blockchain** | TronWeb |
| **Date Formatting** | date-fns |

## 🔄 Scheduler Jobs

| Job | Interval | Description |
|-----|----------|-------------|
| **BlockScanner** | 30s | Scans TRON blocks for new transactions |
| **TransactionProcessor** | 30s | Processes pending notifications |
| **WatchlistCache** | 30s | Refreshes in-memory address cache |

## 📝 Logging Format

All logs follow this format:
```
2026-02-06 21:27:00 - [INFO] - [Scanner] - 📡 Scanning blocks 79904052 to 79904206...
2026-02-06 21:27:00 - [INFO] - [Scanner] - 📦 Block 79904052: 651 transactions
2026-02-06 21:27:29 - [INFO] - [TransactionProcessor] - 📤 Found 3 pending transactions
```

**Log Levels:**
- `[INFO]` - Green
- `[WARN]` - Yellow
- `[ERROR]` - Red

## 🚢 Deployment

See [`deployment_guide.md`](./deployment_guide.md) for detailed deployment instructions.

**Quick Start:**
1. Build the executable: `bun run build:exe`
2. Copy `dist/tron-bot.exe` and `dist/.env.template` to your server
3. Rename `.env.template` to `.env` and configure
4. Run `tron-bot.exe`

## 📄 License

MIT
