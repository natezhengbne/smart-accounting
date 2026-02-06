import { format } from 'date-fns';

export class Logger {
    private static getTimestamp(): string {
        return format(new Date(), 'yyyy-MM-dd HH:mm:ss');
    }

    private static format(level: string, context: string, message: string): string {
        const colors: Record<string, string> = {
            'INFO': '\x1b[32m', // Green
            'WARN': '\x1b[33m', // Yellow
            'ERROR': '\x1b[31m', // Red
        };
        const color = colors[level] || '';
        const reset = '\x1b[0m';

        return `${this.getTimestamp()} - ${color}[${level}]${reset} - [${context}] - ${message}\n`;
    }

    static info(context: string, message: string) {
        console.log(this.format('INFO', context, message));
    }

    static warn(context: string, message: string) {
        console.warn(this.format('WARN', context, message));
    }

    static error(context: string, message: string, error?: any) {
        const msg = this.format('ERROR', context, message);
        if (error) {
            console.error(msg, error);
        } else {
            console.error(msg);
        }
    }
}
