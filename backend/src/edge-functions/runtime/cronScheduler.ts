import cron from 'node-cron'
import mongoose from 'mongoose'
import { IEdgeFunction } from '../models/function'
import { v4 as uuidv4 } from 'uuid'

/**
 * CronScheduler: Manages scheduled execution of edge functions
 * Features:
 * - Schedule functions using cron expressions
 * - Timezone support
 * - Graceful shutdown
 * - Error handling and logging
 * - In-memory task tracking
 */
export class CronScheduler {
  private static instance: CronScheduler
  private tasks: Map<string, cron.ScheduledTask> = new Map()
  private executionCallback?: (options: CronExecutionOptions) => Promise<void>

  private constructor() {}

  /**
   * Get singleton instance
   */
  static getInstance(): CronScheduler {
    if (!CronScheduler.instance) {
      CronScheduler.instance = new CronScheduler()
    }
    return CronScheduler.instance
  }

  /**
   * Set the callback function to execute when a scheduled task runs
   */
  setExecutionCallback(callback: (options: CronExecutionOptions) => Promise<void>) {
    this.executionCallback = callback
  }

  /**
   * Start the scheduler: load all active cron functions and schedule them
   */
  async start(options: { edgeFunctionModel: mongoose.Model<any> }) {
    try {
      console.log('[CronScheduler] Starting scheduler...')

      // Load all edge functions with cron triggers enabled
      const functions = await options.edgeFunctionModel.find({
        is_active: true,
        'triggers.cron.enabled': true,
        'triggers.cron.schedule': { $exists: true, $ne: null }
      })

      console.log(`[CronScheduler] Found ${functions.length} functions with cron triggers`)

      for (const fn of functions) {
        this.schedule(fn)
      }

      console.log('[CronScheduler] Scheduler started successfully')
    } catch (error) {
      console.error('[CronScheduler] Error starting scheduler:', error)
    }
  }

  /**
   * Schedule a single function
   */
  schedule(fn: IEdgeFunction): void {
    const taskId = fn._id.toString()

    // Check if already scheduled
    if (this.tasks.has(taskId)) {
      console.warn(`[CronScheduler] Function ${fn.name} (${taskId}) already scheduled, unscheduling first`)
      this.unschedule(taskId)
    }

    // Validate cron expression
    if (!fn.triggers.cron.schedule) {
      console.warn(`[CronScheduler] Function ${fn.name} has no cron schedule`)
      return
    }

    try {
      // Validate cron syntax
      if (!cron.validate(fn.triggers.cron.schedule)) {
        console.error(`[CronScheduler] Invalid cron expression for ${fn.name}: ${fn.triggers.cron.schedule}`)
        return
      }

      // Schedule the task
      const task = cron.schedule(
        fn.triggers.cron.schedule,
        async () => {
          await this.executeFunction(fn)
        },
        {
          timezone: fn.triggers.cron.timezone || 'UTC'
        }
      )

      // Store the task
      this.tasks.set(taskId, task)
      console.log(
        `[CronScheduler] Scheduled function ${fn.name} with cron: ${fn.triggers.cron.schedule}`
      )
    } catch (error) {
      console.error(`[CronScheduler] Failed to schedule ${fn.name}:`, error)
    }
  }

  /**
   * Unschedule a function
   */
  unschedule(taskId: string): void {
    const task = this.tasks.get(taskId)
    if (task) {
      task.stop()
      task.destroy()
      this.tasks.delete(taskId)
      console.log(`[CronScheduler] Unscheduled function ${taskId}`)
    }
  }

  /**
   * Execute a scheduled function
   */
  private async executeFunction(fn: IEdgeFunction): Promise<void> {
    if (!this.executionCallback) {
      console.error('[CronScheduler] No execution callback set')
      return
    }

    try {
      await this.executionCallback({
        functionId: fn._id.toString(),
        projectId: fn.project_id.toString(),
        trigger: {
          type: 'cron',
          schedule: fn.triggers.cron.schedule || '',
          timestamp: new Date().toISOString()
        },
        requestId: uuidv4()
      })
    } catch (error) {
      console.error(`[CronScheduler] Error executing function ${fn.name}:`, error)
    }
  }

  /**
   * Graceful shutdown: stop all scheduled tasks
   */
  gracefulShutdown(): void {
    console.log('[CronScheduler] Shutting down scheduler...')

    for (const [taskId, task] of this.tasks.entries()) {
      try {
        task.stop()
        task.destroy()
        console.log(`[CronScheduler] Stopped task ${taskId}`)
      } catch (error) {
        console.error(`[CronScheduler] Error stopping task ${taskId}:`, error)
      }
    }

    this.tasks.clear()
    console.log('[CronScheduler] Scheduler shutdown complete')
  }

  /**
   * Get scheduler status
   */
  getStatus(): {
    running: boolean
    scheduledTasks: number
    tasks: Array<{ id: string; running: boolean }>
  } {
    const taskList = Array.from(this.tasks.entries()).map(([id, task]) => ({
      id,
      running: task.status === 'started'
    }))

    return {
      running: true,
      scheduledTasks: this.tasks.size,
      tasks: taskList
    }
  }
}

/**
 * Options for executing a cron function
 */
export interface CronExecutionOptions {
  functionId: string
  projectId: string
  trigger: {
    type: 'cron'
    schedule: string
    timestamp: string
  }
  requestId: string
}
