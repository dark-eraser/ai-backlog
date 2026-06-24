import { FileQueue } from './queue/file-queue';
import { Worker } from './worker/worker';

async function testRun() {
  const q = new FileQueue('./data/file-queue');
  const worker = new Worker(q);
  const item = q.lease(10);
  if (item) {
    await worker.process(item);
  } else {
    console.log('No items to process');
  }
}

testRun().catch(console.error);
