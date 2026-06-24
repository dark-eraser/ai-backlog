import fs from 'fs';
import path from 'path';

export class WorkspaceManager {
  baseDir: string;

  constructor(baseDir = './data/workspaces') {
    this.baseDir = baseDir;
    if (!fs.existsSync(this.baseDir)) fs.mkdirSync(this.baseDir, { recursive: true });
  }

  createWorkspace(): string {
    const id = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
    const dir = path.join(this.baseDir, id);
    fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  async applyFiles(workspaceDir: string, files: { path: string; content: string }[]): Promise<void> {
    for (const f of files) {
      const target = path.join(workspaceDir, f.path);
      const parent = path.dirname(target);
      if (!fs.existsSync(parent)) fs.mkdirSync(parent, { recursive: true });
      fs.writeFileSync(target, f.content, 'utf8');
    }
  }

  snapshot(workspaceDir: string): string {
    // For PoC just list files created
    const files: string[] = [];
    function walk(dir: string) {
      for (const e of fs.readdirSync(dir)) {
        const p = path.join(dir, e);
        const st = fs.statSync(p);
        if (st.isDirectory()) walk(p);
        else files.push(path.relative(dir, p));
      }
    }
    walk(workspaceDir);
    const snapshot = `Snapshot for ${workspaceDir}: ${files.join(', ')}`;
    return snapshot;
  }

  cleanup(workspaceDir: string): void {
    // remove the directory recursively
    if (fs.existsSync(workspaceDir)) {
      fs.rmSync(workspaceDir, { recursive: true, force: true });
    }
  }
}
