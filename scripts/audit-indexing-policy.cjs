// Execution location: Replit Workspace Shell.
// Evaluate the installed policy, not the superseded proposal.
// Emits generated-artifacts/indexing-safeguards/environment-matrix.json.
const { spawnSync } = require("node:child_process");
const result = spawnSync(process.execPath, ["--test", "scripts/test-indexing-safeguards.cjs"], {
  stdio: "inherit",
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
