import { exec } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

export type CopilotCLIResponse = {
  files: { path: string; content: string }[];
  raw?: string;
  message?: string;
};

export class CopilotCLIAdapter {
  // COPILOT_CLI_CMD can be a command template. Use {input_file} to substitute a temp file path,
  // or include {stdin} to indicate the adapter should pipe the JSON payload to stdin.
  // Examples:
  //  - COPILOT_CLI_CMD="copilot code --json --input-file {input_file}"
  //  - COPILOT_CLI_CMD="copilot code --json" (adapter will pipe to stdin)

  cmdTemplate: string;
  timeoutMs: number;

  constructor(opts?: { cmdTemplate?: string; timeoutMs?: number }) {
    this.cmdTemplate = opts?.cmdTemplate || process.env.COPILOT_CLI_CMD || 'copilot code --json --input-file {input_file}';
    this.timeoutMs = opts?.timeoutMs ?? 60_000;
  }

  async generate(payload: any): Promise<CopilotCLIResponse> {
    return this._runCommandWithPayload(payload);
  }

  async check(): Promise<{ ok: boolean; reason?: string }> {
    // Basic health/auth check: try a simple prompt to copilot CLI
    try {
      await new Promise<void>((resolve, reject) => {
        const testPrompt = 'Hello, respond with OK';
        const cmd = `${this.cmdTemplate} "${testPrompt.replace(/"/g, '\\"')}"`;
        const p = exec(cmd, { timeout: 10000, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
          if (err) return reject(new Error(`health check failed: ${err.message}`));
          resolve();
        });
      });
      return { ok: true };
    } catch (e: any) {
      return { ok: false, reason: `Health check failed: ${e.message}` };
    }
  }

  private _runCommandWithPayload(payload: any): Promise<CopilotCLIResponse> {
    // Convert payload to a prompt string
    const title = payload.title || 'Task';
    const description = payload.description || '';
    const persona = payload.assigned_role || 'AI Assistant';
    const systemInstruction = payload.system_instruction || '';
    
    // Build the prompt for copilot CLI
    const fullPrompt = `${systemInstruction}\n\n[Task: ${title}]\n${description}`;
    
    const useFile = this.cmdTemplate.includes('{input_file}');
    let tmpFile: string | null = null;
    
    if (useFile) {
      tmpFile = path.join(os.tmpdir(), `copilot-input-${Date.now()}-${Math.floor(Math.random() * 1e6)}.json`);
      fs.writeFileSync(tmpFile, JSON.stringify(payload), 'utf8');
    }

    // Replace {input_file} or append prompt to command
    let cmd = this.cmdTemplate;
    if (useFile && tmpFile) {
      cmd = cmd.replace('{input_file}', tmpFile);
    } else {
      // Assume command expects prompt as argument (e.g., "copilot -p")
      // Quote the prompt to handle special characters
      cmd = `${cmd} "${fullPrompt.replace(/"/g, '\\"')}"`;
    }

    return new Promise<CopilotCLIResponse>((resolve, reject) => {
      const proc = exec(cmd, { maxBuffer: 10 * 1024 * 1024, timeout: this.timeoutMs }, (err, stdout, stderr) => {
        try {
          if (tmpFile && fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
        } catch (e) {
          // ignore
        }

        if (err) {
          return reject(new Error(`Copilot CLI error: ${err.message} ${stderr ? '\n' + stderr : ''}`));
        }

        // Try parse stdout as JSON first
        try {
          const parsed = JSON.parse(stdout);
          if (parsed && Array.isArray(parsed.files)) {
            return resolve({ files: parsed.files, raw: stdout, message: 'parsed-json' });
          }
          return resolve({ files: [{ path: 'copilot.json', content: JSON.stringify(parsed, null, 2) }], raw: stdout, message: 'json-wrapped' });
        } catch (e) {
          // Not JSON — wrap stdout into a file
          const out = stdout && stdout.trim() ? stdout : stderr || '';
          return resolve({ files: [{ path: 'copilot-output.md', content: String(out) }], raw: out, message: 'text-wrapped' });
        }
      });
    });
  }
}
