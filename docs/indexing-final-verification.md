# Zivel — Final indexing and production-build verification

## Scope and release status

This was an audit and verification pass. No customer-facing content, layouts,
pricing, page-specific indexing restrictions, lead forms, booking, purchases,
authentication settings, or deployment environment variables were changed.
No code was pushed and nothing was published.

The only tracked-code edits in this pass are audit/report utilities and an
existing regression test updated to accept the already-approved single robots
group. The existing application source and page-specific restrictions were
preserved.

## Executive results

| Check | Result |
| --- | --- |
| Clean production compilation | Passed with Node 22.23.5, pnpm 10.34.5, Next.js 15.5.22 |
| Fresh dependencies | 403 packages installed from the frozen pnpm lockfile; no application dependency changes |
| Static generation | 695 pages generated |
| Production robots.txt | HTTP 200, text/plain; exactly the approved wildcard rules |
| Sitemap | 341 unique entries |
| Sitemap pages actually checked | 329: 327 HTTP 200, two intentional external HTTP 308 redirects |
| Brecksville | 12 URLs left untouched and excluded from HTTP pass/fail counts, per standing instruction |
| Noindex/sitemap conflict | None among the 329 tested sitemap entries |
| Canonical conflict | No non-self-canonical URLs among the 327 HTTP 200 sitemap entries |
| Spanish inventory | 341 sitemap-counterpart URLs enumerated; representative route families checked |
| Advertising review | Nine landing pages checked with three review-crawler identities; all 27 requests returned HTTP 200 |
| Rendering resources | Production JavaScript, CSS, WOFF2 font and optimized image returned HTTP 200 |
| Regression suite | 25 passed, zero failed/skipped |
| Proposed production-only gate | 15 policy scenarios passed; proposal NOT activated |
| Active development preview | Homepage and Buckhead offer returned HTTP 200; preview remains noindex |
| Post-publication verification | Pending authorized publication; not claimed complete |

## 1. Explicit public-production designation

### Current gap

The approved current policy permits indexing when NODE_ENV is production and
VERCEL_ENV is absent or production. It correctly excludes development and Vercel
previews, but a Replit or other staging deployment in production mode can pass.
A Vercel production deployment's generated hostname can also pass.

### Recommended gate — requires approval and deployment coordination

Require all of the following:

1. NODE_ENV is production.
2. When VERCEL_ENV exists, it is production, never preview/development.
3. A non-secret, production-scoped setting is explicitly
   `ZIVEL_INDEXING_MODE=public-production`.
4. The deployment-trusted request hostname is exactly `www.zivel.com`.

Any missing/mismatched condition should fail closed: disallow crawling and
return noindex headers. Preserve the existing zivel.com-to-www redirect.
Do not infer production from a preview URL, share the opt-in across environments,
or use an arbitrary caller-controlled forwarded-host value.

Tested proposed scenarios include development with a copied opt-in, Vercel
previews, Replit/other staging, generated Vercel/Replit production domains,
missing opt-in, canonical production, look-alike hostnames and multiple hosts.
All 15 behaved as intended.

This is a tested proposal, not an installed or deployed safeguard. No deployment
settings were read beyond the existence/value of the explicitly named
non-secret indexing/environment settings; none were changed.

Activation needs deployment access and coordination. Add the production-only
setting before releasing gate-dependent code, and verify both build-time and
request-time behavior. Next.js configured headers are recorded during the build,
whereas the dynamic robots route is evaluated at request time; changing an
environment setting after a build can otherwise leave these controls out of
sync. A future implementation should centralize the policy and make its
per-request hostname decision consistent for HTML and robots.txt.

## 2. Clean build isolation and limitations

Built a separate source copy under the ignored generated-artifacts directory.
It had its own fresh node_modules, frozen dependency installation and .next
directory; no application environment files or active .next cache were copied.
The actual Node 22 binary was selected rather than assuming package.json's
engine setting changed the workspace runtime.

The clean production build compiled, linted, typechecked, generated 695 pages
and completed successfully. The active development preview was not stopped,
rebuilt or restarted.

Warnings were retained rather than hidden: existing unused-variable warnings,
an existing custom-font lint warning, pnpm's default ignored lifecycle-script
notice, and Next.js workspace-root inference caused by the nested isolated copy.
Resource checks showed that the emitted JS/CSS/font and image optimizer worked.

The isolated production server had no copied application environment file.
Its three admin pages and private editor API returned 500 for a missing Clerk
publishable key. That is an explicit limitation of this unconfigured test
environment, not evidence of a robots regression or a successful production
authentication test. The configured development editor showed its anonymous
sign-in screen and its private API returned 403; authorization tests passed.
No authentication configuration or credentials were changed.

The optional database-backed editor content depends on deployment configuration.
The inventory records exactly the 341 entries returned by the isolated server;
it does not assert a production database parity audit.

The full raw inventory contains 433 read-only HTTP requests. It is not a claim
that every website URL or every Spanish page was fetched.

## 3. Restriction inventory

The attached HTML/CSV inventory gives exact tested URLs, statuses, robots and
Googlebot metadata, X-Robots-Tag headers, canonicals and sitemap membership.
The following table covers every existing source-level restriction family.

| URL pattern / scope | Robots metadata | X-Robots-Tag | Canonical behavior | Sitemap | Documented reason |
| --- | --- | --- | --- | --- | --- |
| Public production, generally | index, follow; inherited Googlebot index/follow and preview-size allowances | None globally | Generally clean, production-host, self-canonical | Public entries included | Public search discovery |
| Development/test and Vercel preview, all URLs | Existing page metadata retained | noindex, nofollow from application; Replit preview proxy adds a stricter header | Existing production-host canonicals retained | Endpoint exists, but environment is not indexable | Avoid duplicate preview indexing |
| `/api/` | Not normally an HTML page | No universal API-specific header; editor API has one | Not applicable | Not generated | Editor/auth endpoints are not public rendering dependencies; robots is not access control |
| `/es` and `/es/:path*` | Public pages normally inherit index, follow and Googlebot index/follow | noindex, nofollow | Mostly self-canonical; exceptions below | No current Spanish entries | Held out of search until full Spanish translation is ready, documented in repository history |
| `/locations/[state]/[city]/offers/[service]`, with optional `/es` prefix | Configured offers: noindex, follow for robots and Googlebot by default | No dedicated English offers header; Spanish/environment headers still apply | Clean self-canonical without campaign parameters when enabled | Only explicitly indexable, enabled offers can be added; none currently | Paid/direct funnel separation from organic service pages |
| `/ads/:path*` | noindex, nofollow | noindex, nofollow | Current tested campaign pages have no explicit canonical tag | Excluded by pattern | Intentionally non-indexable advertising/partner funnels and confirmation pages |
| `/riverton-google-thank-you` | noindex, nofollow | No dedicated production header | No canonical tag | Not generated | Conversion confirmation page |
| `/sunsetchiro/thank-you`, `/es/sunsetchiro/thank-you` | noindex, nofollow | None in English; Spanish noindex/nofollow header applies in Spanish | No canonical tag | Not generated | Conversion confirmation page |
| `/mock`, `/mock-pricing` | noindex, nofollow for robots and Googlebot | noindex, nofollow via middleware | No canonical tag | Explicitly excluded | Unlisted design workspace |
| `/admin/:path*` | Admin layout noindex, nofollow | noindex, nofollow configured | No page canonical declaration | Not generated | Private editor and sign-in/sign-up entry points |
| `/api/blog-editor/:path*` | JSON, not page metadata | noindex, nofollow configured | Not applicable | Not generated | Private, server-authorized editor data |
| Middleware-matched HTML paths with a nonblank lowercase `route` query value | Existing page metadata retained | noindex | Clean page canonical retained; query is not added | Query variants not generated | Unsupported legacy router/spam-like URLs should not enter search |
| Unknown/unavailable pages | Next.js error/notFound handling; status must also be considered | Other matching rules still apply | Usually no canonical | Not generated unless stale data creates an entry | Unavailable content, not a landing-page indexing decision |
| Legacy aliases, non-www host and explicit redirects | Redirect response, not an indexable HTML document | Usually no dedicated header on the redirect | Location response points at destination | Most aliases not generated; two exceptions below | Canonicalization, old-link preservation and separate franchise sites |

### Spanish-language details

All 20 sampled Spanish top-level/location route-family pages returned 200 with
the noindex/nofollow header, as did four content-detail examples and two local
blog examples. The additional Spanish Sunset pages were also checked.

There is a deliberate effective-directive mismatch: HTML can say index/follow
while the HTTP header says noindex/nofollow. The restrictive noindex applies;
the pages are not made indexable by that HTML metadata.

Most Spanish pages point their canonical to their own Spanish URL. These
observed exceptions point to English:

- `/es` -> `https://www.zivel.com`
- `/es/services` -> `https://www.zivel.com/services`
- `/es/franchise` -> `https://www.zivel.com/franchise`
- `/es/press` -> `https://www.zivel.com/press`
- `/es/sunsetchiro` -> `https://www.zivel.com/sunsetchiro`

Some English pages also emit hreflang alternates pointing at noindex Spanish
pages. That is not a crawl-access block, but those Spanish URLs are not useful
indexable hreflang targets while the translation hold remains. Do not change
this policy without deciding when translated pages should enter search.

### Offers details

The sole configured pilot is:

`/locations/georgia/buckhead/offers/red-light-therapy`

It is enabled only in development and explicitly non-indexable. In the
configured development preview it returned 200, robots and Googlebot
`noindex, follow`, and its clean self-canonical. In the isolated production
build the English and Spanish offer URLs returned 404 because releaseStage
remains preview. No offer is live-enabled by this audit.

The general offers URL family is reusable, but other locations/services are
not automatically enabled. A suffix such as `/test-campaign` is not implemented
and returned 404. The primary Buckhead service URL remains indexable and in
the sitemap:

`/locations/georgia/buckhead/red-light-therapy`

Potential future conflict: the offers sitemap generator can add both English
and Spanish URLs if indexable is explicitly enabled later, while Spanish
headers remain globally noindex. No such entry exists now. Resolve that
coordination before approving an indexable offer.

### Advertising and confirmation exact URLs

All of the following currently return 200 with noindex/nofollow in the isolated
production build and are absent from the sitemap:

- `/ads/buckhead/fighter`
- `/ads/buckhead/fighter/thank-you`
- `/ads/coral-gables/beautiful-violence`
- `/ads/coral-gables/beautiful-violence/thank-you`
- `/ads/coral-gables/rillion-gracie`
- `/ads/coral-gables/rillion-gracie/thank-you`
- `/ads/fanx`
- `/ads/fanx-thank-you`
- `/ads/real-salt-lake`
- `/ads/real-salt-lake-thank-you`
- `/ads/riverton`
- `/ads/riverton-google`
- `/ads/salt-lake-bees`
- `/ads/salt-lake-bees-thank-you`
- `/ads/utah-royals`
- `/ads/utah-royals-thank-you`

These two legacy advertising paths redirect permanently:

- `/ads/american-top-team-sandy-springs` -> `/ads/buckhead/fighter`
- `/ads/american-top-team-sandy-springs-thank-you` -> `/ads/buckhead/fighter/thank-you`

These legacy aliases redirect permanently to public production campaign URLs:

- `/riverton-ads` -> `https://www.zivel.com/ads/riverton`
- `/riverton-google` -> `https://www.zivel.com/ads/riverton-google`

Additional restricted confirmation URLs:

- `/riverton-google-thank-you`
- `/sunsetchiro/thank-you`
- `/es/sunsetchiro/thank-you`

No explicit campaign canonical was found on the tested advertising pages.
This is a recorded existing condition, not an instruction to add one.

### Legacy query specifics

Examples verified:

- `/?route=contact` -> 200, X-Robots-Tag noindex, clean home canonical.
- `/?route=&route=contact` -> same restriction; any nonblank duplicate counts.
- `/locations/georgia/buckhead?route=old` -> 200, noindex, clean location canonical.
- `/?route=` and `/?route=%20` -> no query-specific noindex.
- `/?Route=contact` -> no query-specific noindex; parameter matching is case-sensitive.
- Ordinary UTM parameters do not trigger this restriction or change canonicals.
- `/es/about?route=old` -> header noindex, not noindex/nofollow: middleware
  replaces the matching header value. It remains non-indexable.
- Campaign/mock query variants remain non-indexable through their own metadata.

The middleware matcher excludes APIs, Next internals, Vercel internals and paths
containing a dot; admin/editor auth handling returns early. The query rule does
not universally apply to every possible URL on the server.

## 4. Conflicts and concerns requiring decisions

### Confirmed current sitemap issues

Two entries redirect off-site rather than return an indexable canonical page:

- `https://www.zivel.com/locations/florida/palm-coast`
  -> 308 `https://www.palmcoastzivel.com/`
- `https://www.zivel.com/locations/north-carolina/belmont`
  -> 308 `https://www.belmontzivel.com/`

Recommendation: approve removal of these two source redirect URLs from the
sitemap, preserving redirects and all location content/booking behavior.
No removal was made. Their service/pricing/pathway URLs were not assumed to
redirect: they were checked individually and returned 200.

No tested English public sitemap page was unintentionally blocked by the new
robots rules or carried noindex. Brecksville is explicitly not covered by this
pass/fail conclusion. A full live-production edge/WAF check remains pending.

### Other recorded conditions

- The Spanish header/HTML/hreflang/canonical inconsistencies described above
  remain; the translation hold is documented and was not changed.
- Future indexable offers need English/Spanish sitemap coordination.
- `/sunsetchiro` is indexable and self-canonical but absent from the sitemap.
  This is an omission to review, not proof it cannot be indexed. Its desired
  long-term search role is not documented here.
- An editor-auth environment was not provisioned for the isolated test server.
- The current public-production helper still has the staging gap until the
  proposed explicit gate is approved, implemented and configured.
- robots.txt cannot authenticate crawlers, protect private records, guarantee
  crawler identity, guarantee ad approval, or guarantee rankings/AI citations.

## 5. Advertising-review access

Tested the nine actual landing pages with AdsBot-Google, AdsBot-Google-Mobile
and facebookexternalhit/1.1: all 27 returned 200. No public-page sign-in barrier
was encountered. Production robots allows those paths and their rendering
resources; noindex is not a crawl-denial mechanism.

These are HTTP tests using crawler identities, not requests from verified
Google/Meta infrastructure and not guarantees of advertising-platform approval.
The production-only Buckhead offer remains 404 until separately released, so it
must not be used as a live advertisement destination yet.

## 6. Approval decisions and release sequence

1. Approve whether to implement the explicit production-only flag plus canonical
   hostname gate, with the deployment setting configured before release.
2. Approve removal of the two redirecting sitemap entries, without altering
   their redirects or customer-facing pages.
3. Retain the Spanish translation hold unless a separate translation/indexing
   decision is made; no automatic Spanish or offer indexability change.
4. Authorize publication separately. This audit did not authorize or perform it.

After authorized publication, run the prepared read-only production checker:

**Execution location: Replit Workspace Shell**

```sh
node scripts/verify-live-indexing.cjs --confirm-published
```

It checks the live robots status/type/body, sitemap availability, representative
public metadata/headers/canonicals, Spanish and legacy-query restrictions,
advertising-review access, JS, CSS, fonts and optimized images. It does not
publish, submit leads, send email, book visits or buy anything.

Live post-publication verification is pending, not a completed check.
