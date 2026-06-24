import { CopilotCLIAdapter } from '../providers/copilot-cli-adapter';
import { CopilotAdapter } from '../providers/copilot-adapter';
import { PERSONAS, PersonaType } from './personas';

export type AdapterLike = {
  name: string;
  generate: (payload: any) => Promise<any>;
  check?: () => Promise<{ ok: boolean; reason?: string }>;
};

export class AgentManager {
  adapters: Record<string, AdapterLike> = {};
  usageWindow: Record<string, number[]> = {};

  constructor() {
    const cmd = process.env.COPILOT_CLI_CMD;
    if (cmd && cmd.trim().length > 0) {
      const cli = new CopilotCLIAdapter({
        cmdTemplate: cmd,
        timeoutMs: process.env.COPILOT_CLI_TIMEOUT_MS ? Number(process.env.COPILOT_CLI_TIMEOUT_MS) : undefined,
      });
      this.adapters['copilot-cli'] = { name: 'copilot-cli', generate: (p) => cli.generate(p), check: () => cli.check() };
    }

    const mock = new CopilotAdapter();
    this.adapters['mock-copilot'] = { name: 'mock-copilot', generate: (p) => mock.generate(p) };

    for (const k of Object.keys(this.adapters)) {
      this.usageWindow[k] = [];
    }
  }

  async selectAdapter(): Promise<AdapterLike> {
    if (this.adapters['copilot-cli']) {
      try {
        const health = await this.adapters['copilot-cli'].check?.();
        if (health && health.ok && this.isUnderQuota('copilot-cli')) {
          return this.adapters['copilot-cli'];
        }
      } catch (e: any) {
        console.warn('[agent-manager] copilot-cli not ready or out of quota:', e.message);
      }
    }
    return this.adapters['mock-copilot'];
  }

  isUnderQuota(adapterName: string): boolean {
    const maxCalls = process.env.COPILOT_CLI_MAX_PER_WINDOW ? Number(process.env.COPILOT_CLI_MAX_PER_WINDOW) : 30;
    const windowMs = process.env.AGENT_USAGE_WINDOW_MS ? Number(process.env.AGENT_USAGE_WINDOW_MS) : 60_000;
    const now = Date.now();
    
    if (!this.usageWindow[adapterName]) this.usageWindow[adapterName] = [];
    this.usageWindow[adapterName] = this.usageWindow[adapterName].filter((t) => t > now - windowMs);
    
    return this.usageWindow[adapterName].length < maxCalls;
  }

  recordUsage(adapterName: string) {
    if (!this.usageWindow[adapterName]) this.usageWindow[adapterName] = [];
    this.usageWindow[adapterName].push(Date.now());
  }

  async executeTask(payload: any): Promise<any> {
    const adapter = await this.selectAdapter();
    
    // Inject persona
    const personaKey: PersonaType = payload.persona || 'generic';
    const personaDef = PERSONAS[personaKey] || PERSONAS.generic;
    
    const augmentedPayload = {
      ...payload,
      system_instruction: personaDef.systemPrompt,
      assigned_role: personaDef.role
    };

    console.log(`[agent-manager] Executing task as ${personaDef.role} via ${adapter.name}`);
    
    this.recordUsage(adapter.name);
    return adapter.generate(augmentedPayload);
  }
}
