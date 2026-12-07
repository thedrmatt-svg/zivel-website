// Execution location: Replit Workspace Shell.
// GET-only checks against an isolated build, never production or transactions.
// node scripts/verify-indexing-safeguards.cjs http://localhost:5110
const http = require("node:http");
const fs = require("node:fs");
const assert = require("node:assert/strict");

const origin = new URL(process.argv[2] || "http://localhost:5110");
assert(["localhost", "127.0.0.1"].includes(origin.hostname), "Isolated loopback server only");
const output = "generated-artifacts/indexing-safeguards";
const results = [];
const failures = [];

function get(pathname, host = "www.zivel.com", extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const request = http.get({
      hostname: origin.hostname, port: origin.port, path: pathname,
      headers: { Host: host, "User-Agent": "ZivelReadOnlyIndexingVerification/1.0", ...extraHeaders },
    }, response => {
      const chunks = [];
      response.on("data", chunk => chunks.push(chunk));
      response.on("end", () => resolve({
        status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks),
      }));
    });
    request.setTimeout(45000, () => request.destroy(new Error("Request timeout")));
    request.on("error", reject);
  });
}

async function check(pathname, host, expectation, extraHeaders = {}) {
  try {
    const response = await get(pathname, host, extraHeaders);
    await expectation(response);
    results.push({
      path: pathname, host, status: response.status,
      xRobotsTag: response.headers["x-robots-tag"] || "",
      contentType: response.headers["content-type"],
      location: response.headers.location || "",
      canonical: response.body.toString().match(/<link rel="canonical" href="([^"]*)"/)?.[1] || "",
      pass: true,
    });
    return response;
  } catch (error) {
    failures.push({ path: pathname, host, error: error.message });
    return null;
  }
}
const ok = response => assert.equal(response.status, 200);
const indexable = response => {
  ok(response);
  assert(!/noindex/i.test(response.headers["x-robots-tag"] || ""));
  const meta = [...response.body.toString().matchAll(/<meta name="(?:robots|googlebot)" content="([^"]*)"/g)];
  assert(!meta.some(match => /noindex/i.test(match[1])));
};
const noindex = response => {
  ok(response);
  assert.match(response.headers["x-robots-tag"] || "", /noindex/i);
};
const robotsText = "User-Agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://www.zivel.com/sitemap.xml";

async function main() {
  const homepage = await check("/", "www.zivel.com", indexable);
  for (const pathname of ["/services/cryotherapy", "/locations/arkansas/bentonville/cryo-slimming",
    "/locations/louisiana/metairie/oxygen-bar", "/locations/colorado/parker/pricing",
    "/locations/georgia/buckhead", "/blog"]) {
    await check(pathname, "www.zivel.com", indexable);
  }
  for (const pathname of ["/es", "/es/services/cryotherapy", "/?route=common/users/login", "/mock", "/mock-pricing"]) {
    await check(pathname, "www.zivel.com", noindex);
  }
  for (const agent of ["AdsBot-Google", "AdsBot-Google-Mobile", "facebookexternalhit/1.1"]) {
    for (const pathname of ["/ads/buckhead/fighter", "/ads/coral-gables/rillion-gracie",
      "/ads/coral-gables/rillion-gracie/thank-you"]) {
      await check(pathname, "www.zivel.com", noindex, { "User-Agent": agent });
    }
  }
  for (const host of ["www.zivel.com", "generated.vercel.app", "staging.example.com"]) {
    await check("/robots.txt", host, response => {
      ok(response);
      assert.match(response.headers["content-type"], /^text\/plain/);
      assert.equal(response.body.toString().trim(), robotsText);
      assert.equal(/noindex/.test(response.headers["x-robots-tag"] || ""), host !== "www.zivel.com");
    });
    await check("/sitemap.xml", host, response => {
      ok(response);
      const urls = [...response.body.toString().matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
      assert.equal(urls.length, 340);
      assert(!urls.includes("https://www.zivel.com/memberships"));
      assert(urls.every(url => new URL(url).origin === "https://www.zivel.com"));
      assert.equal(/noindex/.test(response.headers["x-robots-tag"] || ""), host !== "www.zivel.com");
    });
  }
  for (const host of ["generated.vercel.app", "staging.example.com"]) {
    for (const pathname of ["/", "/services/cryotherapy", "/ads/coral-gables/rillion-gracie", "/llms.txt"]) {
      await check(pathname, host, noindex);
    }
    await check("/", host, noindex, {
      "x-forwarded-host": "www.zivel.com", Forwarded: "host=www.zivel.com;proto=https",
      "x-vercel-env": "production", "zivel-indexing-mode": "public-production",
    });
  }
  for (const [pathname, location] of [
    ["/memberships", "/locations"], ["/es/memberships", "/locations"],
    ["/locations/north-carolina/belmont", "https://www.belmontzivel.com"],
    ["/locations/florida/palm-coast", "https://www.palmcoastzivel.com"],
  ]) await check(pathname, "www.zivel.com", response => {
    assert.equal(response.status, 308);
    assert.equal(response.headers.location.replace(/\/$/, ""), location);
  });
  await check("/services/cryotherapy?utm_source=verification", "zivel.com", response => {
    assert.equal(response.status, 308);
    assert.equal(response.headers.location, "https://www.zivel.com/services/cryotherapy?utm_source=verification");
  });
  await check("/locations/georgia/buckhead/offers/red-light-therapy", "www.zivel.com",
    response => assert.equal(response.status, 404));

  const assets = [...(homepage?.body.toString() || "").matchAll(/(?:src|href)="([^"]+)"/g)]
    .map(match => match[1].replaceAll("&amp;", "&"));
  for (const suffix of [".js", ".css", ".woff2"]) {
    const asset = assets.find(url => url.startsWith("/_next/") && url.includes(suffix));
    if (!asset) { failures.push({ asset: suffix, error: "Rendering resource not found" }); continue; }
    await check(asset, "www.zivel.com", response => { ok(response); assert(!response.headers["x-robots-tag"]); });
    await check(asset, "generated.vercel.app", noindex);
  }
  const image = "/_next/image?url=%2Fimages%2Fhome%2Fservice-redlight.jpg&w=640&q=75";
  for (const host of ["www.zivel.com", "generated.vercel.app"]) {
    await check(image, host, response => {
      ok(response);
      assert.match(response.headers["content-type"], /^image\//);
      assert.equal(/noindex/.test(response.headers["x-robots-tag"] || ""), host !== "www.zivel.com");
    });
  }
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(`${output}/isolated-http-results.json`, JSON.stringify({
    origin: origin.href, checkedAt: new Date().toISOString(),
    scope: "Isolated production build, synthetic Host headers; not a live Vercel edge or deployment-protection test",
    results, failures,
  }, null, 2));
  console.log(JSON.stringify({ passed: results.length, failures }, null, 2));
  if (failures.length) process.exitCode = 1;
}
main().catch(error => { console.error(error); process.exitCode = 1; });
