const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const { test } = require("node:test");
const { renderToStaticMarkup } = require("react-dom/server");
const { createLocationRenderer } = require("./lib/location-renderer.cjs");

const root = path.resolve(__dirname, "..");
const retiredFiles = [
  "src/app/admin/blog/page.tsx",
  "src/app/admin/layout.tsx",
  "src/app/admin/sign-in/[[...sign-in]]/page.tsx",
  "src/app/admin/sign-up/[[...sign-up]]/page.tsx",
  "src/app/api/blog-editor/route.ts",
  "src/app/api/blog-editor/[id]/route.ts",
  "src/app/api/__clerk/[[...path]]/route.ts",
  "src/components/blog/LocalBlogEditor.tsx",
  "src/lib/blog-editor-auth.ts",
];

// Exercise the actual public SELECT reader with a fake driver and an isolated
// environment. No real database credentials, connections or writes are used.
function reader(model, records, configured = true) {
  const queries = [];
  const filename = path.join(root, "src/lib/local-blog-store.ts");
  const exports = {};
  class Pool {
    async query(sql) {
      queries.push(sql);
      assert.match(sql, /^SELECT\b/);
      return { rows: records.map(record => ({ record })) };
    }
  }
  const require = id => {
    if (id === "pg") return { Pool };
    if (id === "react") return { cache: fn => fn };
    if (id === "@/lib/local-blog-model") return model;
    throw Error(`Unexpected reader dependency: ${id}`);
  };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports, require, globalThis: {},
    process: { env: configured ? { DATABASE_URL: "postgresql://fixture.invalid/test" } : {} },
  }, { filename });
  return { exports, queries };
}

function fixture(overrides = {}) {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    parentPostId: "new-year-new-norm-start-now",
    locationId: "georgia/windermere",
    slug: "retained-database-article",
    title: "Retained database article",
    description: "An existing published local record.",
    body: "## Existing section\n\n**Existing** local article body.",
    localIntro: "Existing local introduction.", localClosing: "Existing local closing.",
    status: "published", unique: false, publishAt: "2026-11-11T08:00:00-06:00",
    updatedAt: "2026-11-11T08:00:00-06:00", revision: 1,
    locationName: "Zivel Windermere", address: "Existing address",
    phone: "(000) 000-0000", bookingUrl: "https://example.com/existing-booking",
    ...overrides,
  };
}

test("private editor handlers and Clerk runtime imports are retired", () => {
  for (const file of retiredFiles) assert(!fs.existsSync(path.join(root, file)), file);
  function scan(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const filename = path.join(directory, entry.name);
      if (entry.isDirectory()) scan(filename);
      else if (/\.[jt]sx?$/.test(filename)) {
        assert(!/@clerk\/|CLERK_|BLOG_EDITOR_EMAILS|LocalBlogEditor/.test(fs.readFileSync(filename, "utf8")), filename);
      }
    }
  }
  scan(path.join(root, "src"));
  const manifest = require("../package.json");
  assert(!manifest.dependencies["@clerk/nextjs"]);
  assert(manifest.dependencies.pg);
  assert(manifest.dependencies["@types/pg"]);
});

test("locale and indexing middleware remain without editor API interception", () => {
  const source = fs.readFileSync(path.join(root, "src/middleware.ts"), "utf8");
  assert(source.includes("intlMiddleware(request)"));
  assert(source.includes('searchParams.getAll("route")'));
  assert(source.includes('response.headers.set("X-Robots-Tag", "noindex, nofollow")'));
  assert(!source.includes("/api/blog-editor"));
  assert(!source.includes("clerkMiddleware"));
});

test("optional public reader works without a configured database", async () => {
  const r = createLocationRenderer();
  const store = reader(r.source("src/lib/local-blog-model"), [], false);
  assert.equal((await store.exports.getPublishedEditorPosts()).length, 0);
  assert.equal(store.queries.length, 0);
});

test("actual public SELECT reader preserves published/scheduled filtering and formatting", async () => {
  const r = createLocationRenderer();
  const model = r.source("src/lib/local-blog-model");
  const store = reader(model, [
    fixture(), fixture({ status: "draft", slug: "private-draft" }),
    fixture({ status: "scheduled", publishAt: "2099-01-01T00:00:00Z" }),
    fixture({ status: "scheduled", slug: "elapsed-scheduled-article" }),
  ]);
  const posts = await store.exports.getPublishedEditorPosts();
  assert.equal(posts.length, 2);
  assert.equal(posts[0].slug, "retained-database-article");
  assert.equal(posts[0].content[0].text, "Existing local introduction.");
  assert(posts[0].content.some(block => block.type === "heading" && block.text === "Existing section"));
  assert.equal(store.queries.length, 1);
  assert.equal(Object.keys(store.exports).sort().join(","), "getPublishedEditorPosts,listLocalVersions");
});

test("database article routes, local listings, canonicals and sitemap survive without authentication", async () => {
  const r = createLocationRenderer();
  const record = fixture();
  const model = r.source("src/lib/local-blog-model");
  const store = reader(model, [record]);
  r.wrappers["@/lib/local-blog-store"] = store.exports;
  const route = r.source("src/app/[locale]/locations/[state]/[city]/blog/[slug]/page");
  const params = Promise.resolve({ locale: "en", state: "georgia", city: "windermere", slug: record.slug });
  const html = renderToStaticMarkup(await route.default({ params }));
  assert(html.includes(record.title));
  assert(html.includes(record.localIntro));
  assert(html.includes("Existing local article body."));
  assert.match(html, /<h2\b[^>]*>Existing section<\/h2>/);
  let metadata = await route.generateMetadata({ params });
  assert.equal(metadata.alternates.canonical, "https://www.zivel.com/blog/new-year-new-norm-start-now");
  record.unique = true;
  metadata = await route.generateMetadata({ params });
  assert.equal(metadata.alternates.canonical, `https://www.zivel.com/locations/georgia/windermere/blog/${record.slug}`);
  const listing = await r.render("src/app/[locale]/locations/[state]/[city]/blog/page", { state: "georgia", city: "windermere" });
  assert(listing.querySelectorAll("a").some(link => (link.getAttribute("href") || "").endsWith(`/blog/${record.slug}`)));
  const sitemap = await r.source("src/app/sitemap").default();
  assert(sitemap.some(entry => entry.url.endsWith(`/windermere/blog/${record.slug}`)));
  record.status = "draft";
  await assert.rejects(route.default({ params }), /NEXT_NOT_FOUND/);
  assert(!(await r.source("src/app/sitemap").default()).some(entry => entry.url.endsWith(`/blog/${record.slug}`)));
});
