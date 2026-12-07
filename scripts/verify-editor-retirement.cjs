// Execution location: Replit Workspace Shell. GET-only isolated-build checks.
// Start an isolated production server on localhost:5110 before running.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

const directory = "generated-artifacts/editor-retirement";
const baseline = JSON.parse(fs.readFileSync(`${directory}/baseline.json`, "utf8"));
const hash = text => crypto.createHash("sha256").update(text).digest("hex");
const origin = "http://localhost:5110";
const results = [];
const failures = [];

async function get(path, host = "www.zivel.com") {
  const http = require("node:http");
  return new Promise((resolve, reject) => {
    const request = http.get(origin + path, {
      headers: { Host: host, "User-Agent": "ZivelEditorRetirementVerification/1.0" },
      timeout: 60000,
    }, response => {
      const chunks = [];
      response.on("data", chunk => chunks.push(chunk));
      response.on("end", () => resolve({
        status: response.statusCode, headers: response.headers,
        body: Buffer.concat(chunks).toString("utf8"),
      }));
    });
    request.on("error", reject);
    request.on("timeout", () => request.destroy(Error(`Timeout: ${path}`)));
  });
}

async function check(label, fn) {
  try {
    const detail = await fn();
    results.push({ label, pass: true, ...detail });
  } catch (error) {
    const detail = { label, pass: false, error: error.message };
    failures.push(detail);
    results.push(detail);
  }
}

async function main() {
  const articleRows = baseline.pages.filter(row => row.articleHash);
  for (const before of new Map(baseline.pages.map(row => [row.path, row])).values()) {
    await check(`Public blog parity: ${before.path}`, async () => {
      const response = await get(before.path);
      assert.equal(response.status, before.status);
      const body = response.body;
      assert.deepEqual([...body.matchAll(/<title>(.*?)<\/title>/gs)].map(m => m[1]), before.title);
      assert.deepEqual(body.match(/<meta\s+[^>]*>/g) || [], before.metadata);
      assert.deepEqual(body.match(/<link[^>]*rel="canonical"[^>]*>/g) || [], before.canonical);
      assert.deepEqual([...body.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].map(m => m[1]), before.schemas);
      if (before.articleHash) {
        assert.equal(hash(body.match(/<article\b[^>]*>.*?<\/article>/s)[0]), before.articleHash);
      } else {
        const links = [...body.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
        for (const article of articleRows.filter(row =>
          row.path.startsWith("/blog/") || row.path.startsWith(before.path + "/")
        )) assert(links.includes(article.path), `Missing listing link ${article.path}`);
      }
      assert(!/href="(?:\/(?:en\/|es\/)?)?(?:admin(?:\/|")|api\/(?:blog-editor|__clerk))/.test(body));
      return { path: before.path, status: response.status, articleHash: before.articleHash };
    });
  }
  await check("Exact canonical sitemap URL inventory", async () => {
    const response = await get("/sitemap.xml");
    assert.equal(response.status, 200);
    const urls = [...response.body.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
    assert.deepEqual(urls, baseline.sitemapUrls);
    assert(!urls.some(url => /\/(?:admin|api\/(?:blog-editor|__clerk))(?:\/|$)/.test(url)));
    fs.writeFileSync(`${directory}/sitemap-after.xml`, response.body);
    return { status: response.status, sitemapUrls: urls.length };
  });
  for (const path of [
    "/admin", "/admin/blog", "/admin/sign-in", "/admin/sign-up",
    "/api/blog-editor", "/api/blog-editor/00000000-0000-4000-8000-000000000001",
    "/api/__clerk", "/api/__clerk/v1/client",
  ]) {
    await check(`Retired route: ${path}`, async () => {
      const response = await get(path);
      assert([404, 410].includes(response.status), `Unexpected status ${response.status}`);
      assert(!response.headers.location, "Retired route must not redirect");
      return { path, status: response.status };
    });
  }
  await check("Every unrelated application source file retained its baseline hash", async () => {
    const allowed = new Set(["src/middleware.ts", "src/lib/local-blog-store.ts", "src/lib/local-blog-model.ts"]);
    const removed = [
      "src/app/admin/", "src/app/api/blog-editor/", "src/app/api/__clerk/",
      "src/components/blog/LocalBlogEditor.tsx", "src/lib/blog-editor-auth.ts",
    ];
    let checked = 0;
    for (const [path, expected] of Object.entries(baseline.sourceHashes)) {
      if (allowed.has(path) || removed.some(prefix => path.startsWith(prefix))) continue;
      assert.equal(hash(fs.readFileSync(path)), expected, path);
      checked++;
    }
    return { sourceFiles: checked };
  });
  fs.writeFileSync(`${directory}/http-results.json`, JSON.stringify({
    results, failures,
    publicArticleCount: articleRows.length,
    nationalArticles: articleRows.filter(row => row.path.startsWith("/blog/")).length,
    localArticles: articleRows.filter(row => row.path.startsWith("/locations/")).length,
  }, null, 2));
  console.log(JSON.stringify({ checks: results.length, failures }, null, 2));
  if (failures.length) process.exitCode = 1;
}
main().catch(error => { console.error(error); process.exitCode = 1; });
