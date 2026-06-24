Autonomous AI Backlog — PoC

This folder contains a minimal TypeScript PoC for the infra-poc-queue (SQLite-backed).

Getting started:
1. cd ai-backlog
2. npm install
3. npm run dev   # runs the demo using ts-node

What was created:
- src/queue/sqlite-queue.ts — SQLite-backed queue with enqueue, lease, complete, release
- src/index.ts — small demo that enqueues and leases a task
- tsconfig.json, package.json

Next steps:
- Add unit tests (Jest or simple scripts)
- Integrate the queue into the scheduler core
- Add logging, metrics, and persistence folder management

Copilot CLI adapter (real)

This PoC supports a mock Copilot adapter. To use a real Copilot CLI integration, follow these steps:

1) Install a Copilot CLI or the official GitHub Copilot tooling that exposes a command-line interface. This README does not assume a specific binary name — the adapter is configurable via the COPILOT_CLI_CMD environment variable.

2) Configure COPILOT_CLI_CMD. Examples:
   - If your Copilot CLI supports an input file and JSON output:
     export COPILOT_CLI_CMD="copilot code --json --input-file {input_file}"
   - If your Copilot CLI reads JSON from stdin and outputs JSON to stdout:
     export COPILOT_CLI_CMD="copilot code --json"

   The adapter will substitute {input_file} when present; otherwise it pipes the payload JSON to stdin.

3) Run the service:
   COPILOT_CLI_CMD="copilot code --json --input-file {input_file}" npm run dev

4) Adapter behavior:
   - If the Copilot CLI outputs JSON containing a `files` array (each item {path, content}), the adapter will create those files in a workspace.
   - If output is not JSON, it will be wrapped into a single file `copilot-output.txt`.

Security and credentials:
- Ensure the Copilot CLI is configured with an account that has the minimal required scope.
- Do not store long-lived credentials in the repository. Use environment variables or host-managed secrets.

Limitations and notes:
- This adapter runs an external process. Ensure your runtime environment allows executing the configured command.
- For large-scale production, add timeouts, retries, and robust error handling for transient CLI failures.

Documentation added: src/providers/copilot-cli-adapter.ts implements the adapter; see that file for implementation details.

CLI task submitter and health checks

A minimal CLI is provided at src/cli/cli.ts (run via `npm run cli`). Commands:
- npm run cli -- enqueue '{"type":"demo-task","data":{"now":123}}'  # enqueue a task
- npm run cli -- status  # show pending/leased/done counts
- npm run cli -- health  # run Copilot CLI health/auth probe

The CLI uses the FileQueue backend used by the demo scheduler. For production, replace with SQLite-backed queue and adapt CLI accordingly.
