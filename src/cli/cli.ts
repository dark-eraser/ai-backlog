#!/usr/bin/env ts-node
import dotenv from 'dotenv';
dotenv.config();

import { FileQueue } from '../queue/file-queue';
import { CopilotCLIAdapter } from '../providers/copilot-cli-adapter';
import fs from 'fs';

function usage() {
  console.log('Usage: ts-node src/cli/cli.ts <command> [args]');
  console.log('Commands:');
  console.log('  enqueue <json-payload>   Enqueue a task with JSON payload');
  console.log('  status                   Show queue status');
  console.log('  health                   Run Copilot CLI health check');
  process.exit(1);
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.length === 0) usage();
  const cmd = argv[0];
  const q = new FileQueue('./data/file-queue');

  if (cmd === 'enqueue') {
    const raw = argv[1];
    if (!raw) {
      console.error('Please supply JSON payload');
      process.exit(2);
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      console.error('Invalid JSON:', (e as Error).message);
      process.exit(2);
    }
    const id = q.enqueue(JSON.stringify(parsed));
    console.log('Enqueued:', id);
    process.exit(0);
  }

  if (cmd === 'enqueue-nl') {
    const raw = argv.slice(1).join(' ');
    if (!raw) {
      console.error('Please supply task text: npm run cli -- enqueue-nl "Fix bug in authentication flow"');
      process.exit(2);
    }
    const { parseNaturalLanguageToPayload } = await import('./nl-to-payload');
    const payload = parseNaturalLanguageToPayload(raw);
    const id = q.enqueue(JSON.stringify(payload));
    console.log('Enqueued (nl) id=', id);
    console.log('Parsed payload:', payload);
    process.exit(0);
  }

  if (cmd === 'status') {
    console.log('Pending:', q.countPending());
    const leased = fs.readdirSync('./data/file-queue/leased').filter((f) => f.endsWith('.json')).length;
    console.log('Leased:', leased);
    const done = fs.readdirSync('./data/file-queue/done').filter((f) => f.endsWith('.json')).length;
    console.log('Done:', done);
    process.exit(0);
  }

  if (cmd === 'health') {
    const adapter = new CopilotCLIAdapter();
    try {
      const res = await adapter.check();
      console.log('Copilot CLI health:', res);
      process.exit(res.ok ? 0 : 3);
    } catch (e) {
      console.error('Health check failed:', e);
      process.exit(3);
    }
  }

  usage();
}

main();
