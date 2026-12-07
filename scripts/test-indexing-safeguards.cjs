// Execution location: Replit Workspace Shell.
// node --test scripts/test-indexing-safeguards.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const { getPathMatch } = require("next/dist/shared/lib/router/utils/path-match");
const { matchHas } = require("next/dist/shared/lib/router/utils/prepare-destination");

const output = "generated-artifacts/indexing-safeguards";
const publicEnvironment = {
  NODE_ENV: "production",
  VERCEL: "1",
  VERCEL_ENV: "production",
  VERCEL_TARGET_ENV: "production",
  ZIVEL_INDEXING_MODE: "public-production",
};

function load(relative, environment, source) {
  const filename = path.resolve(relative);
  const compiled = ts.transpileModule(source ?? fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(compiled, {
    exports: module.exports, module,
    process: { env: environment },
    require(id) {
      if (id === "./src/lib/indexing-policy") return load("src/lib/indexing-policy.ts", environment);
      if (id === "next-intl/plugin") return () => config => config;
      throw new Error("Unexpected dependency in indexing configuration test: " + id);
    },
  }, { filename });
  return module.exports;
}

function effectiveHeader(rules, host, pathname = "/", extraHeaders = {}, query = {}) {
  const headers = {};
  for (const rule of rules) {
    if (getPathMatch(rule.source)(pathname)
      && matchHas({ headers: { ...extraHeaders, host } }, query, rule.has, rule.missing)) {
      for (const header of rule.headers) headers[header.key.toLowerCase()] = header.value;
    }
  }
  return headers["x-robots-tag"] ?? "";
}

const scenarios = [
  { name: "Authorized canonical public production", environment: publicEnvironment, host: "www.zivel.com", indexable: true },
  { name: "Authorized production without optional target variable", environment: { ...publicEnvironment, VERCEL_TARGET_ENV: undefined }, host: "www.zivel.com", indexable: true },
  { name: "Canonical hostname is case insensitive", environment: publicEnvironment, host: "WWW.ZIVEL.COM", indexable: true },
  { name: "Apex host redirects rather than becoming a public copy", environment: publicEnvironment, host: "zivel.com", indexable: false },
  { name: "Replit development", environment: { NODE_ENV: "development" }, host: "workspace.replit.dev", indexable: false },
  { name: "Development with copied production settings", environment: { ...publicEnvironment, NODE_ENV: "development" }, host: "www.zivel.com", indexable: false },
  { name: "Vercel preview", environment: { ...publicEnvironment, VERCEL_ENV: "preview", VERCEL_TARGET_ENV: "preview" }, host: "preview.vercel.app", indexable: false },
  { name: "Preview with canonical host header", environment: { ...publicEnvironment, VERCEL_ENV: "preview", VERCEL_TARGET_ENV: "preview" }, host: "www.zivel.com", indexable: false },
  { name: "Non-Vercel production-mode staging", environment: { NODE_ENV: "production" }, host: "staging.example.com", indexable: false },
  { name: "Non-Vercel staging with copied opt-in", environment: { NODE_ENV: "production", ZIVEL_INDEXING_MODE: "public-production" }, host: "www.zivel.com", indexable: false },
  { name: "Custom Vercel staging environment", environment: { ...publicEnvironment, VERCEL_TARGET_ENV: "staging" }, host: "www.zivel.com", indexable: false },
  { name: "Generated Vercel production deployment hostname", environment: publicEnvironment, host: "zivel-website-unique-team.vercel.app", indexable: false },
  { name: "Generated Vercel project hostname", environment: publicEnvironment, host: "zivel-website.vercel.app", indexable: false },
  { name: "Generated Vercel branch hostname", environment: publicEnvironment, host: "zivel-website-git-main-team.vercel.app", indexable: false },
  { name: "Replit production-mode deployment", environment: { NODE_ENV: "production", ZIVEL_INDEXING_MODE: "public-production" }, host: "website.replit.app", indexable: false },
  { name: "Temporary production-mode test environment", environment: { NODE_ENV: "production", ZIVEL_ENV: "production" }, host: "localhost:5100", indexable: false },
  { name: "Unapproved custom domain on authorized deployment", environment: publicEnvironment, host: "staging.zivel.com", indexable: false },
  { name: "Canonical-looking attacker suffix", environment: publicEnvironment, host: "www.zivel.com.example.com", indexable: false },
  { name: "Unescaped-dot lookalike", environment: publicEnvironment, host: "wwwXzivelYcom", indexable: false },
  { name: "Multiple host values", environment: publicEnvironment, host: "www.zivel.com, staging.example.com", indexable: false },
  { name: "Missing host", environment: publicEnvironment, host: undefined, indexable: false },
  { name: "Forwarded-host spoof on generated URL", environment: publicEnvironment, host: "generated.vercel.app", headers: { "x-forwarded-host": "www.zivel.com", forwarded: "host=www.zivel.com;proto=https", origin: "https://www.zivel.com" }, indexable: false },
  { name: "Vercel-looking request headers on staging", environment: { NODE_ENV: "production" }, host: "www.zivel.com", headers: { "x-vercel-env": "production", "x-vercel-id": "fake", "zivel-indexing-mode": "public-production" }, indexable: false },
];

const matrix = [];
for (const scenario of scenarios) {
  test(scenario.name, async () => {
    const config = load("next.config.ts", scenario.environment).default;
    const rules = await config.headers();
    for (const pathname of ["/", "/services/cryotherapy", "/robots.txt", "/sitemap.xml", "/llms.txt",
      "/_next/static/chunks/app.js", "/_next/static/css/app.css", "/_next/static/media/font.woff2",
      "/_next/image", "/images/home/service-redlight.jpg"]) {
      const actual = effectiveHeader(rules, scenario.host, pathname, scenario.headers);
      assert.equal(!/noindex/i.test(actual), scenario.indexable, scenario.name + " " + pathname);
    }
    matrix.push({
      environment: scenario.name, host: scenario.host ?? "(missing)",
      publicPageHeader: effectiveHeader(rules, scenario.host, "/", scenario.headers) || "(none)",
      robotsBody: "Allow: /; Disallow: /api/; canonical sitemap",
      sitemap: "Same canonical public inventory; noindex on unauthorized hosts",
      canonical: "Existing www.zivel.com canonicals preserved",
      indexable: scenario.indexable,
      evidence: "Actual Next.js header/host matchers; mocked deployment environment, not a hosted deployment",
    });
  });
}

test("missing or invalid opt-in aborts an actual Vercel production release", () => {
  for (const value of [undefined, "", "true", "production", "PUBLIC-PRODUCTION"]) {
    const environment = { ...publicEnvironment, ZIVEL_INDEXING_MODE: value };
    const policy = load("src/lib/indexing-policy.ts", environment);
    assert.equal(policy.isPublicProduction(), false);
    assert.throws(() => load("next.config.ts", environment), /Production indexing configuration missing/);
  }
});

test("Vercel flag and production deployment designation are both mandatory", () => {
  for (const environment of [
    { ...publicEnvironment, VERCEL: undefined }, { ...publicEnvironment, VERCEL: "0" },
    { ...publicEnvironment, VERCEL_ENV: undefined }, { ...publicEnvironment, VERCEL_ENV: "development" },
    { ...publicEnvironment, NODE_ENV: "test" },
  ]) assert.equal(load("src/lib/indexing-policy.ts", environment).isPublicProduction(), false);
});

test("Vercel previews and production-mode staging compile identical fail-closed header rules", async () => {
  const preview = load("next.config.ts", {
    ...publicEnvironment, VERCEL_ENV: "preview", VERCEL_TARGET_ENV: "preview",
  }).default;
  const staging = load("next.config.ts", { NODE_ENV: "production" }).default;
  assert.equal(JSON.stringify(await preview.headers()), JSON.stringify(await staging.headers()));
});

test("page-specific headers survive on the authorized public domain", async () => {
  const config = load("next.config.ts", publicEnvironment).default;
  const rules = await config.headers();
  for (const pathname of ["/es", "/es/services/cryotherapy", "/ads/buckhead/fighter",
    "/ads/coral-gables/rillion-gracie/thank-you", "/admin", "/admin/blog", "/api/blog-editor/posts"]) {
    assert.match(effectiveHeader(rules, "www.zivel.com", pathname), /noindex, nofollow/);
  }
  assert.equal(effectiveHeader(rules, "www.zivel.com", "/services/cryotherapy"), "");
});

test("robots has one unchanged public policy and no environment-wide disallow", () => {
  for (const environment of [publicEnvironment, { NODE_ENV: "development" }, { NODE_ENV: "production" }]) {
    const robots = load("src/app/robots.ts", environment).default();
    assert.equal(JSON.stringify(robots), JSON.stringify({
      rules: { userAgent: "*", allow: "/", disallow: "/api/" },
      sitemap: "https://www.zivel.com/sitemap.xml",
    }));
  }
  assert(!fs.existsSync("public/robots.txt"));
});

test("all redirects and existing page-specific headers remain identical to the approved baseline", async () => {
  const baselineSource = require("node:child_process").execFileSync("git", ["show", "HEAD:next.config.ts"], { encoding: "utf8" });
  const baseline = load("next.config.ts", publicEnvironment, baselineSource).default;
  const current = load("next.config.ts", publicEnvironment).default;
  assert.equal(JSON.stringify(await current.redirects()), JSON.stringify(await baseline.redirects()));
  const pageRules = rules => rules.filter(rule => rule.source !== "/:path*");
  assert.equal(JSON.stringify(pageRules(await current.headers())), JSON.stringify(pageRules(await baseline.headers())));
  const apex = (await current.redirects()).find(rule => rule.has?.some(h => h.type === "host" && h.value === "zivel.com"));
  assert.equal(apex.destination, "https://www.zivel.com/:path*");
  assert.equal(apex.permanent, true);
});

test.after(() => {
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(path.join(output, "environment-matrix.json"), JSON.stringify(matrix, null, 2));
});
