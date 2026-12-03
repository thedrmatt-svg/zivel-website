// Workspace Shell: node scripts/audit-indexing-policy.cjs
// Evaluates existing policy and a proposed gate; does not activate the proposal.
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const assert = require("node:assert/strict");

function load(relative, overrides = {}) {
  const filename = path.resolve(relative);
  const mod = new Module(filename, module);
  mod.paths = Module._nodeModulePaths(path.dirname(filename));
  const native = Module.createRequire(filename);
  mod.require = id => Object.hasOwn(overrides, id) ? overrides[id] : native(id);
  mod._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText, filename);
  return mod.exports;
}
const policy = load("src/lib/indexing-policy.ts");

// Proposal only: a production-scoped non-secret opt-in AND canonical host
// validation. A development/shared variable must never activate indexing.
function proposedPublicProduction(environment, requestHost) {
  if (!policy.isPublicProduction(environment)) return false;
  if (environment.ZIVEL_INDEXING_MODE !== "public-production") return false;
  // Reject URL syntax, ports, userinfo, invalid/multiple forwarded hosts.
  // Application integration must use a deployment-trusted request hostname,
  // not a caller-selected query parameter or arbitrary forwarded-host value.
  return typeof requestHost === "string"
    && requestHost.toLowerCase() === "www.zivel.com";
}

async function main() {
  const scenarios = [
    { name: "Development", environment: { NODE_ENV: "development" }, host: "workspace.replit.dev", expected: false },
    { name: "Development with copied opt-in", environment: { NODE_ENV: "development", ZIVEL_INDEXING_MODE: "public-production" }, host: "www.zivel.com", expected: false },
    { name: "Vercel preview", environment: { NODE_ENV: "production", VERCEL_ENV: "preview" }, host: "preview.vercel.app", expected: false },
    { name: "Vercel preview with copied opt-in", environment: { NODE_ENV: "production", VERCEL_ENV: "preview", ZIVEL_INDEXING_MODE: "public-production" }, host: "www.zivel.com", expected: false },
    { name: "Replit production-mode staging", environment: { NODE_ENV: "production" }, host: "staging.replit.app", expected: false },
    { name: "Other production-mode staging", environment: { NODE_ENV: "production" }, host: "staging.example.com", expected: false },
    { name: "Public host without explicit designation", environment: { NODE_ENV: "production" }, host: "www.zivel.com", expected: false },
    { name: "Vercel generated host with copied opt-in", environment: { NODE_ENV: "production", VERCEL_ENV: "production", ZIVEL_INDEXING_MODE: "public-production" }, host: "deployment.vercel.app", expected: false },
    { name: "Replit generated host with copied opt-in", environment: { NODE_ENV: "production", ZIVEL_INDEXING_MODE: "public-production" }, host: "deployment.replit.app", expected: false },
    { name: "Other staging host with copied opt-in", environment: { NODE_ENV: "production", ZIVEL_INDEXING_MODE: "public-production" }, host: "staging.example.com", expected: false },
    { name: "Designated canonical production", environment: { NODE_ENV: "production", ZIVEL_INDEXING_MODE: "public-production" }, host: "www.zivel.com", expected: true },
    { name: "Designated canonical Vercel production", environment: { NODE_ENV: "production", VERCEL_ENV: "production", ZIVEL_INDEXING_MODE: "public-production" }, host: "www.zivel.com", expected: true },
    { name: "Canonical-looking attacker suffix", environment: { NODE_ENV: "production", ZIVEL_INDEXING_MODE: "public-production" }, host: "www.zivel.com.example.com", expected: false },
    { name: "Multiple host values", environment: { NODE_ENV: "production", ZIVEL_INDEXING_MODE: "public-production" }, host: "www.zivel.com, staging.example.com", expected: false },
    { name: "URL instead of hostname", environment: { NODE_ENV: "production", ZIVEL_INDEXING_MODE: "public-production" }, host: "https://www.zivel.com", expected: false },
  ].map(scenario => {
    const proposed = proposedPublicProduction(scenario.environment, scenario.host);
    assert.equal(proposed, scenario.expected, scenario.name);
    return {
      scenario: scenario.name, host: scenario.host,
      currentPolicyAllowsIndexing: policy.isPublicProduction(scenario.environment),
      proposedPolicyAllowsIndexing: proposed,
    };
  });
  const configs = {};
  for (const production of [true, false]) {
    const config = load("next.config.ts", {
      "./src/lib/indexing-policy": { isPublicProduction: () => production },
      "next-intl/plugin": () => value => value,
    }).default;
    configs[production ? "production" : "nonproduction"] = {
      headers: await config.headers(),
      redirects: await config.redirects(),
    };
  }
  const result = { proposalActivated: false, scenarios, configs };
  fs.mkdirSync("generated-artifacts/indexing-verification", { recursive: true });
  fs.writeFileSync("generated-artifacts/indexing-verification/environment-evaluation.json", JSON.stringify(result, null, 2));
  console.log(`Passed ${scenarios.length} proposed-policy scenarios. Proposal was not activated.`);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
