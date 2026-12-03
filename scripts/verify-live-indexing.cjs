// Workspace Shell, only after authorized publication:
// node scripts/verify-live-indexing.cjs --confirm-published
// Read-only GET checks. Does not publish, submit forms, or initiate transactions.
const fs = require("node:fs");
const assert = require("node:assert/strict");

async function main() {
  if (!process.argv.includes("--confirm-published")) {
    throw new Error("Publication has not been confirmed. Re-run with --confirm-published only after authorized release.");
  }
  const origin = "https://www.zivel.com";
  const results = [];
  const failures = [];
  async function get(path, agent = "Googlebot") {
    const response = await fetch(origin + path, {
      headers: { "User-Agent": agent }, redirect: "manual",
      signal: AbortSignal.timeout(45000),
    });
    const body = await response.text();
    const robots = [...body.matchAll(/<meta\s+name="(?:robots|googlebot)"\s+content="([^"]*)"/g)].map(match => match[1]);
    const row = {
      path, agent, status: response.status,
      contentType: response.headers.get("content-type"),
      header: response.headers.get("x-robots-tag"), meta: robots,
      canonical: [...body.matchAll(/<link\s+rel="canonical"\s+href="([^"]*)"/g)].map(match => match[1]),
    };
    results.push(row);
    return { row, body };
  }
  function verify(label, fn) {
    try { fn(); } catch (error) { failures.push({ label, message: error.message }); }
  }
  const robots = await get("/robots.txt");
  verify("Live robots.txt", () => {
    assert.equal(robots.row.status, 200);
    assert.match(robots.row.contentType, /^text\/plain/i);
    assert.equal(robots.body.replace(/\r/g, "").trim(),
      "User-Agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://www.zivel.com/sitemap.xml");
    assert(!robots.body.includes("/_next/"));
  });
  const sitemap = await get("/sitemap.xml");
  verify("Live sitemap", () => {
    assert.equal(sitemap.row.status, 200);
    assert.match(sitemap.body, /<urlset/);
  });
  let homepage = "";
  for (const path of ["/", "/services/red-light-therapy",
    "/locations/georgia/buckhead", "/locations/georgia/buckhead/red-light-therapy",
    "/locations/colorado/parker/pricing", "/contact", "/blog"]) {
    const { row, body } = await get(path);
    if (path === "/") homepage = body;
    verify(path, () => {
      assert.equal(row.status, 200);
      assert(!/noindex/i.test([row.header, ...row.meta].join(" ")));
      assert.deepEqual(row.canonical.map(value => value.replace(/\/$/, "")),
        [origin + (path === "/" ? "" : path)]);
    });
  }
  for (const path of ["/es", "/es/about", "/es/services/red-light-therapy", "/?route=indexing-verification"]) {
    const { row } = await get(path);
    verify(path, () => {
      assert.equal(row.status, 200);
      assert(/noindex/i.test([row.header, ...row.meta].join(" ")));
    });
  }
  for (const agent of ["AdsBot-Google", "AdsBot-Google-Mobile", "facebookexternalhit/1.1"]) {
    for (const path of ["/ads/buckhead/fighter", "/ads/coral-gables/rillion-gracie", "/ads/riverton"]) {
      const { row } = await get(path, agent);
      verify(`${agent} ${path}`, () => {
        assert.equal(row.status, 200);
        assert(/noindex/i.test([row.header, ...row.meta].join(" ")));
      });
    }
  }
  const assets = [...homepage.matchAll(/(?:src|href)="([^"]+)"/g)].map(match => match[1].replaceAll("&amp;", "&"));
  let stylesheet = "";
  let stylesheetPath = "";
  for (const suffix of [".js", ".css", ".woff2"]) {
    const path = assets.find(asset => asset.startsWith("/_next/") && asset.includes(suffix));
    if (path) {
      const { row, body } = await get(path);
      verify(`Rendering resource ${suffix}`, () => assert.equal(row.status, 200));
      if (suffix === ".css") { stylesheet = body; stylesheetPath = path; }
    } else if (suffix !== ".woff2") failures.push({ label: `Rendering resource ${suffix}`, message: "No resource found in homepage HTML." });
  }
  if (!assets.some(asset => asset.startsWith("/_next/") && asset.includes(".woff2"))) {
    const font = stylesheet.match(/url\(["']?([^)'" ]+\.woff2)/);
    if (font) {
      const fontPath = new URL(font[1], origin + stylesheetPath).pathname;
      const { row } = await get(fontPath);
      verify("Font rendering resource", () => assert.equal(row.status, 200));
    } else failures.push({ label: "Font rendering resource", message: "No font resource was discovered." });
  }
  const image = await get("/_next/image?url=%2Fimages%2Fhome%2Fservice-redlight.jpg&w=640&q=75");
  verify("Optimized image", () => {
    assert.equal(image.row.status, 200);
    assert.match(image.row.contentType, /^image\//);
  });
  const report = { origin, checkedAt: new Date().toISOString(), results, failures };
  fs.mkdirSync("generated-artifacts/indexing-verification", { recursive: true });
  fs.writeFileSync("generated-artifacts/indexing-verification/post-publication.json", JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ checks: results.length, failures }, null, 2));
  if (failures.length) process.exitCode = 1;
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
