# Private editor retirement

Corporate authorized workspace retirement on December 7, 2026. Corporate and
franchisees do not use this editor; content is maintained through Replit.
Publication requires separate corporate approval.

## Removed functionality

- `/admin/blog`, `/admin/sign-in`, `/admin/sign-up` and their private layout.
- `/api/blog-editor`, `/api/blog-editor/[id]` and `/api/__clerk/[...path]`.
- `LocalBlogEditor`, Clerk components and the editor email authorization helper.
- Clerk middleware integration and the editor-specific API matcher.
- Editor-only draft creation/validation and database write helpers.
- `@clerk/nextjs` and orphaned authentication dependencies.

The removed URLs have no replacement interface or homepage redirect. Next.js
returns its normal 404. Existing administrative/editor noindex header rules
remain as harmless protections on the retired paths.

## Preserved functionality

`src/lib/blog-markdown.ts`, source-controlled articles, public blog renderers,
the local-blog model's publication/formatting functions, public SELECT reader,
`pg`, `@types/pg`, `DATABASE_URL` and the public sitemap integration remain.
The `local_blog_versions` table and its records must not be changed or migrated.
The SQL setup file is preserved as historical schema documentation, not run.

Public database reading still uses `getPublishedEditorPosts()`. Its legacy name
is retained to minimize changes to published routes. With no DATABASE_URL it
returns an empty list as before; with a configured database it reads the same
records and preserves publication filtering and canonical behavior. A broken
configured database still fails explicitly; no silent fallback was added.

Locale, ads, mocks, legacy-query and production-only indexing protections are
unchanged. No inquiry, email, pricing, purchase, booking or financing code is
part of this retirement.

## Database limitation

The workspace's Replit development table was inspected read-only and contained
zero records. Existing authorized access does not expose Vercel's production
database settings or contents. No production database query was attempted
against an unverified target. Public reading and all PostgreSQL dependencies
are retained specifically because production records cannot be ruled out.

## Test retirement and replacement

- `scripts/test-blog-editor.cjs` was retired, not counted as passing. Its two
  tests cover the removed verified-email allowlist and private authoring API.
  The public article/sitemap/canonical assertions formerly mixed into its
  second test are covered by `scripts/test-editor-retirement.cjs`.
- The draft creation/input-validation test in `test-blog-publication.cjs`
  was replaced with a retained-record publication/formatting test. Creation,
  write validation and editing concurrency no longer exist and are not claimed
  as passing functionality.
- New regression tests execute the actual public SELECT reader against a fake
  driver, not a live database. They exercise existing-record formatting,
  draft/scheduled filtering, public article routes/listings, both canonical
  modes and sitemap inclusion/exclusion without Clerk.
- Actual HTTP 404 behavior, full public article inventory, sitemap and metadata
  parity are checked against the isolated pre-removal build.

Historical audit documents are preserved. `docs/blog-editor.md` is marked
historical rather than being deleted.

## Later cleanup, after successful authorized publication

Confirmed unused by the remaining application:

- `CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- `CLERK_PROXY_URL`
- `BLOG_EDITOR_EMAILS`
- `VITE_CLERK_PUBLISHABLE_KEY` (already had no application consumer)

No environment variable was removed from Replit, Vercel or another host. A
legacy BLOG_EDITOR_EMAILS workspace configuration entry is deliberately retained
until separate cleanup authorization. Do not remove DATABASE_URL or PostgreSQL
configuration. Check for other applications sharing a Clerk tenant or database
before canceling any third-party account/subscription. Package removal does not
cancel billing; no paid plan or dollar savings has been verified.

## Verification evidence

Ignored output is under `generated-artifacts/editor-retirement/`. The baseline
captures public source hashes, the canonical sitemap and article metadata/body
hashes before removal. It is an isolated build without production database
access, not a complete inventory of private production records.

Final verification:

- Clean pnpm frozen-lockfile installation and production build on Node 22.23.5:
  passed; 695 prerendered pages generated.
- TypeScript: passed. ESLint: zero errors, eight existing warnings.
- Targeted tests: 70 passed, one failed. The sole failure is the unchanged
  historical November 3 article-count assertion (expects four, gets five).
  Running the original test against the untouched baseline reproduces it.
  It was not deleted, skipped or presented as passing.
- All five new retirement tests passed, including the actual public SELECT
  reader with synthetic records and driver; no production credentials used.
- 52 isolated HTTP/source parity checks passed: 42 unique blog routes, exact
  340-URL sitemap, eight retired 404 routes and unrelated-source hashes.
- 51 Task 04 hosted-response checks against the isolated build passed.
- 113 Task 01 page/redirect checks against the isolated build passed. Its
  canonical-host test harness was updated to send Host explicitly; localhost
  intentionally receives noindex under Task 04 and is not the public policy.
- Nine national and sixteen local articles retained their URLs, titles,
  metadata, canonicals, structured data and exact article-body hashes.
- The unchanged public production sitemap/blog inventory matched the baseline.
  This public comparison does not establish an empty production database.
- The development workflow was restarted and retired routes returned 404.
  A representative public article rendered normally in preview.

The package-removal tool reported 15 dependency advisories (seven moderate,
six high, two critical). This was not a full security audit. No unrelated
dependency versions were changed or automatic audit fixes applied.
