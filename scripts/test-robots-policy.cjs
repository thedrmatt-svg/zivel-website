const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");

function load(relative, overrides = {}) {
  const filename = path.resolve(relative);
  const mod = new Module(filename, module);
  mod.paths = Module._nodeModulePaths(path.dirname(filename));
  const nativeRequire = Module.createRequire(filename);
  mod.require = id => Object.hasOwn(overrides, id) ? overrides[id] : nativeRequire(id);
  mod._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText, filename);
  return mod.exports;
}

const policy = load("src/lib/indexing-policy.ts");

test("only public production is indexable, including non-Vercel production hosts", () => {
  for (const environment of [
    {}, { NODE_ENV: "development" }, { NODE_ENV: "test" },
    { NODE_ENV: "production", VERCEL_ENV: "preview" },
    { NODE_ENV: "production", VERCEL_ENV: "development" },
  ]) assert.equal(policy.isPublicProduction(environment), false);
  assert.equal(policy.isPublicProduction({ NODE_ENV: "production" }), true);
  assert.equal(policy.isPublicProduction({ NODE_ENV: "production", VERCEL_ENV: "production" }), true);
});

for (const production of [true, false]) {
  test(`${production ? "production" : "preview"} robots have one authoritative wildcard group`, () => {
    const robots = load("src/app/robots.ts", {
      "@/lib/indexing-policy": { isPublicProduction: () => production },
    });
    assert.equal(robots.dynamic, "force-dynamic");
    const result = robots.default();
    assert.equal(result.sitemap, "https://www.zivel.com/sitemap.xml");
    assert.deepEqual(result.rules, production
      ? { userAgent: "*", allow: "/", disallow: "/api/" }
      : { userAgent: "*", disallow: "/" });
    if (production) {
      for (const resource of ["/", "/services/red-light-therapy", "/_next/static/app.js",
        "/_next/static/app.css", "/_next/image?url=%2Fimages%2Fhome%2Fservice-redlight.jpg",
        "/_next/static/media/font.woff2", "/images/home/service-redlight.jpg"]) {
        assert.equal(resource.startsWith(result.rules.disallow), false, resource);
      }
    }
  });
  test(`${production ? "production" : "preview"} response headers preserve independent indexing controls`, async () => {
    const config = load("next.config.ts", {
      "./src/lib/indexing-policy": { isPublicProduction: () => production },
      "next-intl/plugin": () => value => value,
    }).default;
    const headers = await config.headers();
    const global = headers.find(rule => rule.source === "/:path*");
    assert.deepEqual(global.headers.filter(h => h.key === "X-Robots-Tag"),
      production ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]);
    for (const source of ["/admin/:path*", "/api/blog-editor/:path*", "/ads/:path*", "/es/:path*"]) {
      assert.ok(headers.find(rule => rule.source === source).headers.some(
        h => h.key === "X-Robots-Tag" && h.value.includes("noindex")), source);
    }
  });
}

test("no static robots file competes with the metadata route", () => {
  for (const file of ["public/robots.txt", "src/app/robots.txt", "app/robots.ts", "app/robots.txt"]) {
    assert.equal(fs.existsSync(file), false, file);
  }
});
