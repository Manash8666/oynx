import { Worker } from 'node:worker_threads';
import { HeapInspector } from './heap-inspector.js';
import type { ShadowVmExecutionResult } from './types.js';

const WORKER_HARNESS = `
  const { parentPort, workerData } = require('node:worker_threads');
  const vm = require('node:vm');

  const stdoutLogs = [];
  const stderrLogs = [];
  const mockConsole = Object.freeze({
    log: (...args) => stdoutLogs.push(args.map(String).join(' ')),
    error: (...args) => stderrLogs.push(args.map(String).join(' ')),
    warn: (...args) => stderrLogs.push(args.map(String).join(' ')),
  });

  const sandboxObj = Object.create(null);
  sandboxObj.console = mockConsole;
  if (workerData.scope && typeof workerData.scope === 'object') {
    for (const [k, v] of Object.entries(workerData.scope)) {
      if (k !== 'process' && k !== 'require' && k !== 'global' && k !== 'globalThis' && k !== 'Function') {
        sandboxObj[k] = v;
      }
    }
  }

  const context = vm.createContext(sandboxObj, {
    codeGeneration: { strings: false, wasm: false },
  });

  try {
    vm.runInContext("'use strict';\\n" + workerData.code, context, {
      filename: '<anonymous>',
      timeout: workerData.timeoutMs,
    });
    parentPort.postMessage({
      success: true,
      stdout: stdoutLogs.join('\\n'),
      stderr: stderrLogs.join('\\n'),
    });
  } catch (err) {
    const message = err && err.message ? String(err.message) : String(err);
    const stack = err && err.stack ? String(err.stack) : message;
    stderrLogs.push(stack);
    parentPort.postMessage({
      success: false,
      stdout: stdoutLogs.join('\\n'),
      stderr: stderrLogs.join('\\n'),
      errorMessage: message,
      errorStack: stack,
    });
  }
`;

export class ShadowVm {
  private timeoutMs: number;
  private maxMemoryMb: number;

  constructor(timeoutMs = 10000, maxMemoryMb = 512) {
    this.timeoutMs = timeoutMs;
    this.maxMemoryMb = maxMemoryMb;
  }

  public async executeScript(
    code: string,
    initialScope: Record<string, unknown> = {}
  ): Promise<ShadowVmExecutionResult> {
    const startTime = performance.now();
    // Deep-clone plain serializable scope so prototype gadgets cannot traverse host objects
    const safeScope: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(initialScope)) {
      try {
        safeScope[k] = structuredClone(v);
      } catch {
        safeScope[k] = String(v);
      }
    }

    return new Promise<ShadowVmExecutionResult>((resolve) => {
      let settled = false;
      const worker = new Worker(WORKER_HARNESS, {
        eval: true,
        workerData: {
          code,
          timeoutMs: this.timeoutMs,
          scope: safeScope,
        },
        resourceLimits: {
          maxOldGenerationSizeMb: Math.max(32, this.maxMemoryMb),
          maxYoungGenerationSizeMb: Math.max(16, Math.floor(this.maxMemoryMb / 4)),
        },
      });

      const killTimer = setTimeout(() => {
        if (settled) return;
        settled = true;
        worker.terminate().catch(() => {});
        const durationMs = Number((performance.now() - startTime).toFixed(2));
        const err = new Error(`SHADOW_VM_TIMEOUT: Execution exceeded ${this.timeoutMs}ms`);
        resolve({
          success: false,
          exitCode: 124,
          stdout: '',
          stderr: err.message,
          durationMs,
          error: err.message,
          heapDelta: HeapInspector.inspectException(err, code, safeScope),
        });
      }, this.timeoutMs + 250);

      worker.once('message', (msg: {
        success: boolean;
        stdout: string;
        stderr: string;
        errorMessage?: string;
        errorStack?: string;
      }) => {
        if (settled) return;
        settled = true;
        clearTimeout(killTimer);
        worker.terminate().catch(() => {});
        const durationMs = Number((performance.now() - startTime).toFixed(2));

        if (msg.success) {
          resolve({
            success: true,
            exitCode: 0,
            stdout: msg.stdout,
            stderr: msg.stderr,
            durationMs,
          });
          return;
        }

        const err = new Error(msg.errorMessage || 'ShadowVm execution error');
        if (msg.errorStack) err.stack = msg.errorStack;
        resolve({
          success: false,
          exitCode: 1,
          stdout: msg.stdout,
          stderr: msg.stderr,
          durationMs,
          error: err.message,
          heapDelta: HeapInspector.inspectException(err, code, safeScope),
        });
      });

      worker.once('error', (err: unknown) => {
        if (settled) return;
        settled = true;
        clearTimeout(killTimer);
        const errorObj = err instanceof Error ? err : new Error(String(err));
        const durationMs = Number((performance.now() - startTime).toFixed(2));
        resolve({
          success: false,
          exitCode: 1,
          stdout: '',
          stderr: errorObj.message,
          durationMs,
          error: errorObj.message,
          heapDelta: HeapInspector.inspectException(errorObj, code, safeScope),
        });
      });
    });
  }
}
