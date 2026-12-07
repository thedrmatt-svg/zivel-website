# Final public-production indexing safeguards

## Release status and scope

Implemented and tested in the workspace only. Do not push, merge, deploy,
promote or publish this change without corporate approval.

This work changes indexing response policy, not page content. Location data,
prices, booking/purchase destinations, Cherry, founder frequency guidance,
medical claims, page layouts, forms, authentication and service availability
were not edited. The preceding Travel Pathway content update is outside this
change and was not revised here.

## Implementation

Indexing requires **both** deployment authorization and the canonical hostname:

1. `NODE_ENV=production`.
2. Vercel's system variable `VERCEL=1`.
3. Vercel's system variable `VERCEL_ENV=production`.
4. If `VERCEL_TARGET_ENV` is present, it must equal `production`, not a custom
   staging environment.
5. Project setting `ZIVEL_INDEXING_MODE=public-production`, scoped to Production
   only.
6. The incoming domain must be exactly `www.zivel.com` (case-insensitive DNS
   hostname matching).

The deployment decision reads server environment configuration only. Headers
that look like Vercel environment variables, query values, `Forwarded`,
`x-forwarded-host`, `Origin` and `Referer` cannot enable indexing.

`next.config.ts` installs a global `X-Robots-Tag: noindex, nofollow` response
rule. It covers HTML, metadata routes, static files and Next.js resources.
Only an explicitly authorized production build adds a canonical-host exception.
There is no affirmative `index` header that could override an existing noindex
rule. Spanish, advertising, admin and editor response rules remain unchanged.
Existing metadata, middleware legacy-query/mock restrictions and pilot gates
are untouched.

The host condition uses Next.js's built-in `host` matcher, which reads the
actual `Host` supplied through Vercel's domain routing, not a forwarded-host
header selected by a visitor. A Host check is **not authentication**. Its trust
boundary is Vercel's verified-domain ingress plus production-only deployment
configuration. A raw self-hosted origin must not be deliberately given the full
Vercel/production opt-in configuration and then exposed directly. Moving the
public site to a different provider or placing an unmanaged proxy in front of
it requires a separate deployment-policy review.

### Production build guard

An actual Vercel production configuration without the exact project opt-in
throws a clear error while loading the Next.js configuration. This prevents
publishing a new public build with blanket noindex merely because someone
forgot the setting. Ordinary development, previews and non-Vercel staging
remain usable but non-indexable.

System-variable exposure must be enabled in Vercel. If Vercel's identifying
variables are unavailable, the policy fails closed rather than inferring
production from `NODE_ENV`. Pre-release review must confirm the production
build is recognized as authorized.

### robots.txt

`src/app/robots.ts` remains the single authority. No static duplicate was added.
The public response body remains exactly:

```text
User-Agent: *
Allow: /
Disallow: /api/

Sitemap: https://www.zivel.com/sitemap.xml
```

On non-public copies, the old environment-wide `Disallow: /` is removed.
These copies use noindex response headers instead, allowing crawlers to fetch
pages and discover that directive. Blocking all crawling could leave discovered
URLs indexed without their content. `/api/` remains restricted; authentication
and authorization remain independent. Robots/noindex are not privacy controls.

Sitemap inventory, page canonicals and robots metadata are not rewritten by
host. The sitemap still lists only canonical public `www.zivel.com` URLs;
the sitemap response itself is noindex on non-authorized hosts.

## Environment matrix

| Environment/request | Indexing result | Response/body behavior |
| --- | --- | --- |
| Authorized Vercel production, `www.zivel.com` | Existing public policy | No global noindex; page-specific exclusions retained |
| Authorized production, `zivel.com` | No indexable duplicate | Existing 308 to `https://www.zivel.com`, path/query preserved |
| Development, including Replit | Noindex | Existing pages/resources accessible |
| Vercel preview | Noindex | Global noindex, even with copied opt-in/canonical-looking host |
| Non-Vercel staging with `NODE_ENV=production` | Noindex | No deployment authorization from production mode alone |
| Temporary/self-hosted test environment | Noindex | Same fail-closed policy |
| Custom Vercel staging environment | Noindex | Non-production target rejected |
| Generated Vercel deployment, branch or project URL | Noindex | Host rule applies even to an authorized production artifact |
| Other assigned/custom staging host | Noindex | No implicit domain authorization |
| Spoofed forwarded/Vercel-looking headers | Noindex | Cannot authorize deployment or bypass actual-host condition |
| Spanish/ads/thank-you/admin/editor/legacy/mock routes | Existing noindex retained | Public ads remain accessible to review crawlers |
| Unfinished Buckhead pilot | Existing production 404 | Not enabled, added to navigation or included in sitemap |
| Actual Vercel production without opt-in | Build fails | Configure before an approved release; no silent public noindex build |

The generated detailed matrix identifies which results come from actual Next.js
header matching versus isolated HTTP. Synthetic environment/Host tests are not
a claim that new Vercel or other hosting environments were provisioned.

## Modified files

Application/configuration:

- `src/lib/indexing-policy.ts`
- `next.config.ts`
- `src/app/robots.ts`

Audit/regression support:

- `scripts/test-indexing-safeguards.cjs`
- `scripts/verify-indexing-safeguards.cjs`
- `scripts/audit-indexing-policy.cjs` — replaces the obsolete proposal-only
  evaluator with the installed-policy evaluator.

This document and the agent-memory release-boundary note record the deployment
requirement. No dependency manifests or lockfiles changed.

## Required Vercel settings — do not publish yet

**Execution location: Vercel dashboard, existing Zivel website project.**

1. Open **Settings → Environment Variables**.
2. Add the non-secret `ZIVEL_INDEXING_MODE` with value `public-production`.
3. Select **Production only**. Do not enable Preview, Development, custom
   staging environments or branch-specific preview overrides.
4. Confirm Vercel's automatic system environment variables are exposed,
   including `VERCEL` and `VERCEL_ENV`; do not manually create fake system values.
5. Confirm `www.zivel.com` is the public Production domain and `zivel.com`
   retains its redirect to `www.zivel.com`. Do not attach staging domains as
   additional public-indexing domains.
6. Under **Settings → Deployment Protection**, review **Vercel Authentication**
   with **Standard Protection** (all deployments except production domains),
   where available. Use a private custom environment for staging. Do not enable
   authentication on public `www.zivel.com`, because search and advertising
   review crawlers need access.
7. After corporate release approval, make a **fresh Production build** with
   those settings. Do not merely promote/reuse a Preview build and do not
   assume changing an environment variable retroactively updates its headers.

No Vercel, Replit or other deployment settings were changed during this work.
These instructions are prerequisites for the later authorized release, not
permission to publish now.

## Verification evidence

Final results:

- **47 automated tests passed; zero failed or skipped.** This includes 23
  environment/host scenarios plus build-guard, page-specific header, robots,
  redirect, preview/staging-equivalence, legacy-query, Item 01 and local-service
  identity regression tests.
- **51 isolated authorized-production HTTP checks passed.**
- **15 separate production-mode non-Vercel staging HTTP checks passed.**
- **4 development preview HTTP checks passed.** The Replit proxy retains its
  stricter noindex header in addition to the application policy.
- **Both clean builds passed**, each generating 695 static pages with successful
  compilation, lint and type validation. Existing warnings remain non-fatal.
- Preview homepage screenshot and workflow logs confirmed normal rendering and
  successful HTTP responses; no new application errors were observed.

Evidence is under the ignored `generated-artifacts/indexing-safeguards/` directory:

- `environment-matrix.json` — environment/hostname scenarios evaluated with
  Next.js's actual path and host matchers.
- `automated-tests.log` — focused indexing, legacy-query, corporate booking and
  location-service identity regression results.
- `production-build.log` — fresh isolated authorized-production build.
- `staging-build.log` — separate fresh production-mode non-Vercel staging build.
- `isolated-http-results.json` — production-artifact HTTP status, headers,
  canonical, robots, sitemap, redirects, review-crawler and rendering checks.
- `staging-http-results.json` — unauthorized production-mode artifact HTTP checks.
- `preview-http-results.json` — running development workflow checks.

Build copies contain no copied `.env` files or application secrets. They use the
existing unchanged frozen-lockfile dependencies, Node 22.23.5 and Next.js 15.5.22,
with fresh `.next` output; the running preview's `.next` cache is not reused.
Existing lint/root-inference warnings are documented, not hidden.

Private editor UI/session flows are not retested using an unconfigured isolated
copy without Clerk credentials. Authentication source is untouched, existing
private-route header rules are regression-tested, and no bypass was installed.
Database-backed editor content parity is not asserted.

## Limitations and post-publication checklist

Nothing in this workspace pass certifies the future live edge configuration.
Noindex is a crawler instruction, not access control or a guarantee about
non-compliant crawlers. Use deployment protection for actual private content.

Next.js headers are built into the artifact. After approval, verify an actual
fresh Vercel Production build, not only environment values changed at runtime.
After publication, perform GET-only checks against:

1. `https://www.zivel.com/robots.txt`: HTTP 200, text/plain, exact policy above.
2. Public homepage/service/location/blog pages: HTTP 200, no global noindex,
   correct canonical URLs and existing structured data in initial HTML.
3. Apex domain: existing permanent redirect with path/query retained.
4. The same production deployment's generated `*.vercel.app` URLs: either
   authenticated by Deployment Protection or noindex responses if public.
5. Preview/custom staging URLs: protection or noindex; no forwarded-header
   override can authorize indexing. Public robots must not block discovery of
   necessary noindex directives.
6. Spanish, advertising/thank-you, legacy-query, mock, admin/editor exclusions:
   existing restrictions retained; no excluded URL newly added to sitemap.
7. Legitimate Google advertising desktop/mobile and other existing review
   crawlers: public campaign pages still accessible, not login-gated.
8. Sitemap: retired national membership absent; canonical inventory unchanged.
9. Next.js JS/CSS/font/optimized images: HTTP 200, not crawl-blocked.
10. Item 01 corporate/location CTAs, consultation telephone links, hours, Cherry,
    purchases and intentional external redirects: preserved.
11. Unpublished Buckhead pilot: production 404, absent from sitemap/navigation.
12. Representative desktop/mobile rendering and Vercel production error logs.

Do not submit forms, book appointments, purchase packages, send OTPs or apply
for financing during verification. The existing live indexing checker can be
run **in the Replit Workspace Shell**, only after authorized publication:

```sh
node scripts/verify-live-indexing.cjs --confirm-published
```

That existing checker covers the public domain, not deployment protection or
all generated/staging hostnames; verify those separately against their actual
Vercel URLs without exposing protection-bypass credentials.

References consulted:

- https://vercel.com/docs/headers/request-headers
- https://vercel.com/docs/deployment-protection
- https://nextjs.org/docs/app/api-reference/config/next-config-js/headers
