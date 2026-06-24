import { FileQueue } from '../queue/file-queue';
import { WorkspaceManager } from '../workspace/workspace-manager';
import { AgentManager } from '../agents/agent-manager';

export class Worker {
  queue: FileQueue;
  agentManager: AgentManager;
  wm: WorkspaceManager;

  constructor(queue: FileQueue) {
    this.queue = queue;
    this.agentManager = new AgentManager();
    this.wm = new WorkspaceManager();
  }

  async process(item: { id: string; payload: string }) {
    console.log('[worker] processing', item.id);
    let payload;
    try {
      payload = JSON.parse(item.payload);
    } catch (e) {
      payload = { raw: item.payload };
    }

    const resp = await this.agentManager.executeTask(payload);
    
    const ws = this.wm.createWorkspace();
    await this.wm.applyFiles(ws, resp.files);
    const snap = this.wm.snapshot(ws);
    console.log('[worker] workspace snapshot:', snap);

    // write a result file
    const fs = require('fs');
    fs.writeFileSync(require('path').join(ws, 'RESULT.json'), JSON.stringify({ resp, snapshot: snap }, null, 2));

    // mark done
    this.queue.complete(item.id);
    console.log('[worker] completed', item.id);
  }
}
