import dotenv from 'dotenv';
dotenv.config();

import { FileQueue } from './queue/file-queue';
import { Scheduler } from './scheduler/scheduler';

async function main() {
  const q = new FileQueue('./data/file-queue');
  // Don't auto-enqueue demo tasks — let user provide them via CLI
  
  const sched = new Scheduler(q, 2);
  sched.run();

  process.on('SIGINT', () => {
    console.log('Stopping scheduler...');
    sched.stop();
    setTimeout(() => process.exit(0), 500);
  });
}

main().catch((err) => {
  console.error('Error in main:', err);
  process.exit(1);
});
