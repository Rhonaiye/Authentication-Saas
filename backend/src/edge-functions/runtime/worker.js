import { parentPort, workerData } from 'node:worker_threads';

/**
 * Edge Functions Worker
 * This script runs in a separate thread to provide isolation.
 */

const { code, secrets, event, context, timeout_ms } = workerData;

const logs = [];

const consolidateLogs = (level, ...args) => {
    logs.push({
        level: level || 'info',
        timestamp: new Date().toISOString(),
        message: args.map(arg => {
            if (typeof arg === 'object') {
                try {
                    return JSON.stringify(arg);
                } catch {
                    return String(arg);
                }
            }
            return String(arg);
        }).join(' ')
    });
};

// Setup minimal industrial standard environment
const globalAny = global;

// Inject standard Web APIs
const injectGlobal = (name, value) => {
    try {
        if (!globalAny[name]) {
            globalAny[name] = value;
        }
    } catch (e) { }
};

injectGlobal('fetch', fetch);
injectGlobal('Request', Request);
injectGlobal('Response', Response);
injectGlobal('Headers', Headers);
injectGlobal('URL', URL);
injectGlobal('URLSearchParams', URLSearchParams);
injectGlobal('TextEncoder', TextEncoder);
injectGlobal('TextDecoder', TextDecoder);
injectGlobal('atob', atob);
injectGlobal('btoa', btoa);
injectGlobal('crypto', crypto);

// Inject process.env
globalAny.process = {
    ...process,
    env: {
        ...secrets,
        NODE_ENV: 'production',
    },
    exit: () => { throw new Error('process.exit() is restricted'); },
    kill: () => { throw new Error('process.kill() is restricted'); }
};

// Console redirection
globalAny.console = {
    log: (...args) => consolidateLogs('info', ...args),
    error: (...args) => consolidateLogs('error', ...args),
    warn: (...args) => consolidateLogs('warn', ...args),
    info: (...args) => consolidateLogs('info', ...args),
    debug: (...args) => consolidateLogs('debug', ...args),
    clear: () => { logs.length = 0; }
};

async function run() {
    const startTime = Date.now();
    try {
        let result;

        // Default execution (IIFE wrap)
        const request = new Request(
            event.type === 'http' ? `https://api.cloudspak.com${event.path || '/'}` : 'https://api.cloudspak.com/internal',
            {
                method: event.method || 'POST',
                body: event.data ? (typeof event.data === 'string' ? event.data : JSON.stringify(event.data)) : undefined,
                headers: event.headers || {}
            }
        );

        const sandboxGlobals = {
            request,
            env: secrets,
            context: {
                ...context,
                requestId: event.requestId
            }
        };

        // Create the execution module using data URI
        const b64 = Buffer.from(code).toString('base64');
        const module = await import(`data:text/javascript;base64,${b64}`);
        const handler = module.default;

        if (typeof handler === 'function') {
            result = await handler(request, secrets, sandboxGlobals.context);
        } else if (handler && typeof handler.fetch === 'function') {
            result = await handler.fetch(request, secrets, sandboxGlobals.context);
        } else {
            throw new Error('Edge Function must export a default function or an object with a fetch method');
        }

        // If the result is a Response object, we need to extract data
        if (result instanceof Response) {
            const contentType = result.headers.get('content-type');
            let body;
            if (contentType?.includes('application/json')) {
                body = await result.json();
            } else {
                body = await result.text();
            }
            result = {
                status: result.status,
                headers: Object.fromEntries(result.headers.entries()),
                body
            };
        }

        const execution_time_ms = Date.now() - startTime;
        parentPort?.postMessage({
            status: 'success',
            result,
            execution_time_ms,
            logs
        });
    } catch (error) {
        const execution_time_ms = Date.now() - startTime;
        parentPort?.postMessage({
            status: 'error',
            error: error?.message || String(error),
            error_stack: error?.stack,
            execution_time_ms,
            logs
        });
    }
}

run();
