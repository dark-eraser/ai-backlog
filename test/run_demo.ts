import { SQLiteQueue } from '../src/queue/sqlite-queue';

function run() {
  const q = new SQLiteQueue('./data/test-queue.db');
  const id = q.enqueue('test-payload');
  console.log('enqueued', id);
  const item = q.lease(10);
  console.log('leased', item);
  if (item) {
    q.complete(item.id);
    console.log('completed', item.id);
  }
}

run();
