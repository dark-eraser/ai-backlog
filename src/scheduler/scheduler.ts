import { FileQueue } from '../queue/file-queue';
import { Worker } from '../worker/worker';

function sleep(ms: number) {
  return new Promise((res) => setTimeout(res, ms));
}

export class Scheduler {
  queue: FileQueue;
  concurrency: number;
  running: boolean;

  constructor(queue: FileQueue, concurrency = 2) {
    this.queue = queue;
    this.concurrency = concurrency;
    this.running = false;
  }

  async run() {
    console.log('[scheduler] starting, concurrency=', this.concurrency);
    this.running = true;
    const worker = new Worker(this.queue);

    while (this.running) {
      try {
        const item = this.queue.lease(30);
        if (item) {
          // process without blocking the loop
          worker.process(item).catch((err) => {
            console.error('[scheduler] worker error:', err);
            // release the task for retry
            this.queue.release(item.id);
          });
        } else {
          await sleep(500);
        }
      } catch (e) {
        console.error('[scheduler] error:', e);
        await sleep(1000);
      }
    }
  }

  stop() {
    this.running = false;
  }
}
