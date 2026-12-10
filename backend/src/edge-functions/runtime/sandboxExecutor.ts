import { v4 as uuidv4 } from 'uuid'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { Worker } from 'node:worker_threads'
import * as esbuild from 'esbuild'

const require = createRequire(import.meta.url)
const __dirname = path.dirname(fileURLToPath(import.meta.url))

export interface ExecutionOptions {
  code: string
  functionId: string
  trigger: {
    type: 'http' | 'webhook' | 'cron' | 'auth'
    event?: string
    resource?: string
    data?: any
    method?: string
    path?: string
    headers?: Record<string, any>
  }
  secrets: Record<string, string>
  timeout_ms: number
  context?: {
    userId?: string
    projectId?: string
    requestId?: string
  }
}

export interface ExecutionResult {
  status: 'success' | 'error' | 'timeout'
  result?: any
  execution_time_ms: number
  error?: string
  error_stack?: string
  logs: any[]
}

/**
 * SandboxExecutor: Safely executes user function code in isolated Node.js VM
 * Features:
 * - Timeout protection (kills runaway code)
 * - Code sandboxing (no fs, http, network access)
 * - Environment injection (secrets only)
 * - Comprehensive error handling
 * - Request/trigger data passing
 */
export class SandboxExecutor {
  /**
   * Execute function code in isolated sandbox using Worker Threads
   */
  static async execute(options: ExecutionOptions): Promise<ExecutionResult> {
    const startTime = Date.now()

    try {
      // 1. Validate and prep code
      if (!options.code || typeof options.code !== 'string') {
        return {
          status: 'error',
          execution_time_ms: Date.now() - startTime,
          error: 'Invalid function code',
          logs: []
        }
      }

      // 2. Wrap and Transpile using esbuild
      // We wrap snippets in an ESM module structure to support both top-level return and await
      const isModule = options.code.includes('export default') || options.code.includes('module.exports');
      const codeToTranspile = isModule ? options.code : `export default async function(request, env, context) {\n${options.code}\n}`;

      let transpiledCode = ''
      try {
        const buildResult = await esbuild.transform(codeToTranspile, {
          loader: 'ts',
          target: 'node20',
          format: 'esm',
          minify: false
        })
        transpiledCode = buildResult.code
      } catch (transpileError: any) {
        console.error('ESBuild Transpilation Error:', transpileError)
        console.error('Code attempted to transpile:', codeToTranspile)
        return {
          status: 'error',
          execution_time_ms: Date.now() - startTime,
          error: 'Transpilation failed',
          error_stack: transpileError?.message || String(transpileError),
          logs: []
        }
      }

      // 3. Prepare worker data
      const workerPath = path.resolve(__dirname, 'worker.js')

      // Use absolute path to tsx if available
      let tsxPath = ''
      try {
        tsxPath = require.resolve('tsx')
      } catch (e) {
        // Fallback
      }

      const worker = new Worker(workerPath, {
        workerData: {
          code: transpiledCode,
          secrets: options.secrets,
          event: {
            ...options.trigger,
            requestId: options.context?.requestId || uuidv4()
          },
          context: options.context,
          timeout_ms: options.timeout_ms
        },
        execArgv: tsxPath ? ['--loader', tsxPath, '--no-warnings'] : ['--no-warnings']
      })

      // 4. Handle worker lifecycle
      return new Promise<ExecutionResult>((resolve) => {
        let timeoutTriggered = false
        const timeout = setTimeout(() => {
          timeoutTriggered = true
          worker.terminate()
          resolve({
            status: 'timeout',
            execution_time_ms: Date.now() - startTime,
            error: 'Function execution exceeded timeout',
            logs: []
          })
        }, options.timeout_ms)

        worker.on('message', (message: ExecutionResult) => {
          if (timeoutTriggered) return
          clearTimeout(timeout)
          resolve(message)
        })

        worker.on('error', (err: any) => {
          if (timeoutTriggered) return
          clearTimeout(timeout)
          resolve({
            status: 'error',
            execution_time_ms: Date.now() - startTime,
            error: err?.message || 'Worker error',
            error_stack: err?.stack,
            logs: []
          })
        })

        worker.on('exit', (code: number) => {
          if (timeoutTriggered) return
          if (code !== 0) {
            clearTimeout(timeout)
            resolve({
              status: 'error',
              execution_time_ms: Date.now() - startTime,
              error: `Worker exited with code ${code}`,
              logs: []
            })
          }
        })
      })

    } catch (error: any) {
      return {
        status: 'error',
        execution_time_ms: Date.now() - startTime,
        error: error?.message || String(error),
        error_stack: error?.stack,
        logs: []
      }
    }
  }


  /**
   * Safely serialize function result to prevent circular references
   */
  private static serializeResult(value: any): any {
    try {
      if (value === null || value === undefined) {
        return value
      }

      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return value
      }

      // For objects and arrays, use JSON serialization with size limit
      const serialized = JSON.stringify(value)

      // Truncate to 10KB if needed
      if (serialized.length > 10000) {
        const truncated = serialized.substring(0, 10000)
        try {
          const parsed = JSON.parse(truncated + '"}')
          return parsed
        } catch {
          return {
            _truncated: true,
            _reason: 'Result exceeded 10KB limit',
            _size: serialized.length
          }
        }
      }

      return JSON.parse(serialized)
    } catch {
      return {
        _error: 'Failed to serialize result',
        _type: typeof value
      }
    }
  }

  /**
   * Validate function code for dangerous patterns
   * Returns error message if unsafe, null if safe
   */
  static validateCode(code: string): string | null {
    const dangerousPatterns = [
      /require\s*\(\s*['"`]fs['"`]\s*\)/,
      /require\s*\(\s*['"`]http['"`]\s*\)/,
      /require\s*\(\s*['"`]https['"`]\s*\)/,
      /require\s*\(\s*['"`]net['"`]\s*\)/,
      /require\s*\(\s*['"`]child_process['"`]\s*\)/,
      /import\s+.*from\s+['"`]fs['"`]/,
      /eval\s*\(/,
      /Function\s*\(/,
      /process\.exit/,
      /process\.kill/
    ]

    for (const pattern of dangerousPatterns) {
      if (pattern.test(code)) {
        return `Dangerous function detected: ${pattern.source}`
      }
    }

    return null
  }
}
