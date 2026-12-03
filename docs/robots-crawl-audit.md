# Zivel robots.txt and indexing audit

## Result

Production configuration:

```txt
User-Agent: *
Allow: /
Disallow: /api/

Sitemap: https://www.zivel.com/sitemap.xml
```

Development and Vercel preview configuration:

```txt
User-Agent: *
Disallow: /

Sitemap: https://www.zivel.com/sitemap.xml
```

These are crawl permissions, not a guarantee of crawling, indexing, rankings,
AI citations, or inclusion in any search or AI product.

## Implementation

- `src/app/robots.ts` remains the sole authoritative robots generator.
  No competing static robots.txt exists in public, app, or src/app.
- A single wildcard group replaces crawler-specific groups, so compliant
  traditional search and AI crawlers receive the same permissions.
- Production no longer restricts `/_next/`. JavaScript, CSS, optimized images
  and font URLs under it are permitted.
- The exact production sitemap declaration is preserved in both environments.
- Dynamic generation avoids freezing the robots metadata asset at build time.
- `src/lib/indexing-policy.ts` distinguishes production from development/test
  and Vercel preview deployments. Non-Vercel production hosts use NODE_ENV;
  Vercel must also identify its environment as production.
- `next.config.ts` adds a site-wide `X-Robots-Tag: noindex, nofollow` in
  nonproduction environments independently of production page metadata.
  Existing Spanish, advertising, editor, legacy-query, mock and offers-page
  controls were not removed or broadened.
- A non-Vercel staging server deliberately started in production mode would
  need its own explicit deployment-level noindex safeguard. NODE_ENV alone
  cannot distinguish that server from a real production server.

## Why /api/ remains restricted

The application exposes three API route implementations:

1. `/api/blog-editor`: private listing and draft creation.
2. `/api/blog-editor/[id]`: private draft updates.
3. `/api/__clerk/[[...path]]`: authentication frontend proxy.

Public page components do not fetch these API routes to render public content.
Editor-only components fetch the blog editor endpoints. ClerkProvider is scoped
to the admin layout; its proxy is not required by public website pages.
There are no configured rewrites routing public rendering assets through /api/.
Public assets and Next.js rendering resources remain outside /api/.
Public lead forms use server actions, not these API routes; their behavior was
not changed.

## Security independent of robots.txt

- The private editor page checks the signed-in Clerk user and approved editor
  status before rendering editing tools.
- Blog editor APIs check server-side authorization for both reading and writing.
  The allowlist fails closed when empty and requires a verified email.
- Write endpoints additionally enforce same-origin requests and validate input.
- Anonymous GET `/api/blog-editor` returned HTTP 403 during runtime testing.
- Authorization tests cover approved, unapproved and unverified users, private
  drafts, scheduling and public visibility.
- Sign-in/sign-up screens and the Clerk frontend proxy are intentionally public
  authentication entry points. They are not administrative data APIs. The
  proxy has a fixed Clerk upstream rather than an arbitrary caller-supplied URL;
  Clerk supplies the authentication/session controls.
- Public inquiry actions are intentionally unauthenticated and retain their
  existing server-side validation and server-only email delivery.

This is a focused route/access-control review, not a penetration test or a
guarantee against every vulnerability. No security controls rely on robots.txt,
and no auth provider, credentials, recipients or permissions were changed.

## Verification

- 12 automated tests passed across robots policy, editor authorization/public
  visibility and existing contact-link regressions.
- TypeScript passed; diff whitespace checks passed.
- Running development `/robots.txt`: HTTP 200, Content-Type `text/plain`.
- Repeated robots requests with Googlebot, Bingbot, GPTBot, OAI-SearchBot,
  ClaudeBot and PerplexityBot identities returned HTTP 200.
- Public homepage JavaScript, stylesheet and optimized image requests:
  HTTP 200, with appropriate resource content types.
- Font URLs are allowed by the production rules; the sampled homepage did not
  expose a downloadable font asset, so no font network request is claimed.
- Homepage, Parker pricing, Newport main page and contact page: HTTP 200.
- Anonymous editor page exposed its sign-in screen rather than editing tools;
  the sign-in route loaded; anonymous editor API returned 403.
- Preview responses included noindex headers. The public development proxy
  also supplies its own stricter robots header; tests separately verify the
  application's environment-specific header configuration.
- Visual screenshot of Parker pricing showed the existing layout rendering
  normally. No page content, components, forms, booking or checkout source was
  edited. Existing contact and editor regression tests passed.
- No lead forms were submitted, email sent, bookings made, purchases initiated
  or authenticated editor UI interactions performed.
- Production policy and headers were tested programmatically, not on a newly
  deployed production server. No production build was run over the active dev
  cache.

## Release status

Changes exist in the workspace only. Nothing was pushed or published.
The existing live robots.txt was checked before editing and returned HTTP 200
with text/plain, but still contained the old crawler groups and /_next/ block.
Publishing the new code is required before the live site serves the new rules.
After release, check the production robots body and headers, and confirm that
normal production pages do not inherit development noindex headers.
