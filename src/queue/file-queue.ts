import fs from 'fs';
import path from 'path';

export type QueueItem = {
  id: string;
  payload: string;
  leased_until?: number | null;
};

export class FileQueue {
  baseDir: string;
  pendingDir: string;
  leasedDir: string;
  doneDir: string;

  constructor(baseDir = './data/file-queue') {
    this.baseDir = baseDir;
    this.pendingDir = path.join(baseDir, 'pending');
    this.leasedDir = path.join(baseDir, 'leased');
    this.doneDir = path.join(baseDir, 'done');
    [this.baseDir, this.pendingDir, this.leasedDir, this.doneDir].forEach((d) => {
      if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
    });
  }

  enqueue(payload: string): string {
    const id = `${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
    const file = path.join(this.pendingDir, `${id}.json`);
    fs.writeFileSync(file, JSON.stringify({ id, payload, created_at: Date.now() }));
    return id;
  }

  lease(leaseSeconds = 60): { id: string; payload: string } | null {
    const files = fs.readdirSync(this.pendingDir).filter((f) => f.endsWith('.json'));
    if (files.length === 0) return null;
    files.sort();
    const file = files[0];
    const src = path.join(this.pendingDir, file);
    const dest = path.join(this.leasedDir, file);
    try {
      fs.renameSync(src, dest);
      const content = JSON.parse(fs.readFileSync(dest, 'utf8'));
      const expiry = Date.now() + leaseSeconds * 1000;
      content.leased_until = expiry;
      fs.writeFileSync(dest, JSON.stringify(content));
      return { id: content.id, payload: content.payload };
    } catch (e) {
      return null;
    }
  }

  complete(id: string): void {
    const file = `${id}.json`;
    const src = path.join(this.leasedDir, file);
    if (fs.existsSync(src)) {
      const dest = path.join(this.doneDir, file);
      fs.renameSync(src, dest);
    }
  }

  release(id: string): void {
    const file = `${id}.json`;
    const src = path.join(this.leasedDir, file);
    if (fs.existsSync(src)) {
      const dest = path.join(this.pendingDir, file);
      fs.renameSync(src, dest);
    }
  }

  countPending(): number {
    return fs.readdirSync(this.pendingDir).filter((f) => f.endsWith('.json')).length;
  }
}
