# Buckhead Recovery Duo — advertising funnel architecture

## Status and URLs

Implemented for development preview only. Nothing was pushed or published.

- Advertising funnel: `/locations/georgia/buckhead/offers/red-light-therapy`
- Requested eventual production address: `https://www.zivel.com/locations/georgia/buckhead/offers/red-light-therapy`
- Original service page: `/locations/georgia/buckhead/red-light-therapy`
- Spanish-prefixed offer URL follows the existing locale architecture with its own clean canonical.

The service page no longer imports, selects or renders the pilot. Its original
metadata and presentation paths apply in every environment. No redirect was added.
The offer is still development-only while `releaseStage` is `preview`; production
requests to the new offer route will return 404 until separately authorized.

## What stayed intact

The approved hybrid design, imagery and image-verification labels, scientific
safeguards, FAQs, $47 price, red light plus compression combination, terms link,
purchase-first / booking-second / inquiry-third hierarchy remain intact.
No global design changes, dependencies, database, authentication, editor or OTP
were added. Other studios, holiday offers and primary navigation were not changed.

Checkout is still disabled because the verified Recovery Duo purchase URL is
missing. No invented purchase destination, transaction or booking confirmation
was introduced. Session durations, equipment details and offer eligibility remain
unverified rather than fabricated.

## Reusable route and configuration

The App Router route is:

`src/app/[locale]/locations/[state]/[city]/offers/[service]/page.tsx`

It resolves the location and explicit service configuration, rejects disabled,
unconfigured, unavailable, expired or wrong-environment offers, and reuses the
existing server-rendered pilot components and shared model/schema builders.

`src/lib/data/red-light-pilots.ts` remains the source of truth, keyed by state/city.
It configures service, featured offer, price, included services, checkout,
booking override, terms, imagery, approved copy, dates, enabled state, release
stage, and indexability. Only Buckhead/red-light-therapy is configured.

The current presentation/model is the approved red-light Recovery Duo template.
Future service funnels can reuse the dynamic route and shared action/attribution
components, with their own approved service-specific model/presentation; this
change does not invent or automatically enable those additional templates.

The future `.../offers/[service]/[campaign-slug]` convention is reserved only.
No campaign-slug route or additional campaign was created.

## Indexing, navigation and crawlers

- Default `indexable` is false. Metadata explicitly sets both generic robots and
  Googlebot to `noindex, follow`, overriding inherited indexable metadata.
- Canonicals point to the clean, self-referencing offers URL, never the query URL.
- The same explicit indexability flag governs sitemap eligibility. Sitemap
  generation also checks enabled state, environment, available services and dates.
- Only an explicitly approved indexable configuration can enter the sitemap.
- Existing primary service URLs and sitemap entries are preserved.
- No links to offers were added to location homepages, service pages, public
  directories, headers or footers. Outbound navigation on the offers page remains.
- `robots.txt` and middleware/global crawler policies were not modified.
- Googlebot, AdsBot-Google and Facebook crawler user-agent requests returned 200
  at the development offer URL. This verifies HTTP access, not external ad approval.

## Structured data

The offers page retains its own WebPage, combined-service and Offer identifiers.
Its standalone red-light Service identity now uses the primary service URL rather
than claiming the offers URL is the primary service. The business identity
retains the same Buckhead location URL and `#business` reference used by the pilot.
The $47 Offer belongs only to the combined red-light/compression experience,
never the individual red-light service. The single-session red-light price stays
separate in visible content.

The existing root Organization schema and primary service schema do not define
shared explicit `@id` values; none were invented in or added to those existing
pages. Their existing identities, URLs and schema output were left untouched.
The funnel does not emit a second Organization entity or a new business name.
Schema on a noindex campaign page is not a promise of organic visibility.

## Campaign attribution and events

Supported fields: `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`,
`utm_term`, `fbclid`, `gclid`.

The query remains on the landing URL. With existing accepted marketing consent,
the seven allowlisted fields are included in new offer analytics calls, passed
to external purchase/booking destinations, and carried with the existing inquiry
message. Existing destination parameters such as `set_location=11537` survive.
Unknown fields are not forwarded; values are bounded and sanitized server-side.
No attribution cookies or local/session storage records were added.

New consent-gated events:

- `recovery_duo_landing_view`: once per page mount after accepted consent.
- `recovery_duo_cta_click`: action and placement; purchase/booking/inquiry intent.
- `recovery_duo_inquiry_submitted`: only after the existing contact action returns
  success, not when the form is merely opened or the submit button is clicked.

No completed-purchase or confirmed-booking events were added. These require
verified downstream confirmation that is not currently available.
The existing global analytics/consent implementation was not replaced.

## Verification

- Focused and existing regression suite: 35 passing test cases, including
  environment-independent rendering of the restored Buckhead page and three
  unrelated service routes. Primary-route presentation, metadata, schema markers
  and source isolation were also verified by new tests and live HTTP checks.
- TypeScript check passed.
- Targeted ESLint: zero errors; one pre-existing unused `locationEmail` warning
  in the contact server action.
- Live HTTP checks: offers 200; primary 200/indexable/clean canonical; offers
  excluded from sitemap; primary still included; robots unchanged.
- Other-studio offers, Buckhead cryotherapy offer and campaign-slug URL return 404.
- Location homepage, primary service, national service and location directory
  render without links into `/offers/`.
- Widths 320, 375, 390, 768, 1024 and 1440: no horizontal overflow, one H1 and
  visible primary hero CTA.
- Keyboard FAQ, inquiry navigation, focused-form sticky suppression and cookie
  banner suppression passed.
- Main-content axe scan: zero automated violations; contrast over imagery still
  has manual-review incompletes. This is not an accessibility certification.
- Browser attribution checks intercepted local analytics calls and canceled
  booking clicks/submissions: no offer events before consent; one view after
  consent; all seven fields forwarded; original booking parameter preserved;
  unrelated field excluded; canonical stayed clean.

No real inquiry email, booking or payment was submitted. Inquiry success analytics
is wired to the existing successful server-action result but was not verified
through live mail delivery. Purchase forwarding is covered by shared-helper tests;
there is intentionally no clickable purchase to exercise until its URL is supplied.
No production build was run over the active development server's shared cache.
No claims are made about live production behavior, production analytics delivery,
external advertising approvals or production performance.

## Review assets and launch dependencies

Updated desktop/mobile screenshots and browser/HTTP evidence are in the ignored
`generated-artifacts/buckhead-offers/` directory.

Before launch: supply and verify the checkout URL, resolve remaining imagery and
copy/equipment verification items, approve the preview and production release,
then separately authorize any push/publication. Do not enable other locations.
