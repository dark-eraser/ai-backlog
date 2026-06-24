export type CopilotResponse = {
  files: { path: string; content: string }[];
  message?: string;
};

export class CopilotAdapter {
  // Mock implementation for PoC — replace with real Copilot CLI integration later
  async generate(payload: any): Promise<CopilotResponse> {
    // Simple behavior: for demo-task create a hello file
    const now = new Date().toISOString();
    if (payload && payload.type === 'demo-task') {
      return {
        files: [
          { path: 'hello.txt', content: `Demo task processed at ${now}\nPayload: ${JSON.stringify(payload.data)}` },
        ],
        message: 'ok',
      };
    }

    // Generic fallback
    return {
      files: [
        { path: 'output.txt', content: `Processed generic task at ${now}\nPayload: ${JSON.stringify(payload)}` },
      ],
      message: 'fallback',
    };
  }
}
