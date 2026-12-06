# Final corporate-approved location corrections

## Release boundary

Corporate subsequently approved production release of Item 01 and the previously
approved robots corrections. GitHub records successful Vercel production
deployment of revision `ba5c5c8a279b0484317726fe2e0cfb4d8c1eb23b` on
2026-12-06 at 15:41:54 UTC. Release verification is read-only; no bookings,
purchases, financing applications, OTP verifications or lead forms were submitted.

This document supersedes unresolved recommendations in the initial location
audit where corporate supplied a later decision.

## Corporate booking

All ten national service pages now use **Find a Location** with `/locations`
in their hero, middle selection section and final CTA. Duplicate hero location
buttons were removed. Their former scroll-to-booking anchor flow and default
generic booking identifiers were removed.

The ten services are Cryotherapy, Red Light Therapy, Infrared Sauna, Dry Float,
Compression Therapy, Oxygen Bar, Cryo Slimming, Cryo Toning, Cryo Lift Facial
and Cryo Soothe.

The homepage hero, homepage middle selector, homepage final CTA and services-index
CTA also lead directly to `/locations`. Corporate desktop/mobile header booking
uses the same destination without a second redundant location button. The footer
already used Find a Location after the approved memberships retirement.

No configured customer destination uses booking identifier 11417. Remaining
executable occurrences are explicit rejection checks in the booking helper and
widget, never fallback destinations. Missing local IDs resolve to the existing
studio telephone or location page; no other studio's ID is substituted.

## Service scheduling

The existing location service entries now accept an optional scheduling mode.
No competing location registry was introduced.

| Studio | Consultation required |
| --- | --- |
| Bentonville | Cryo Slimming, Cryo Toning, Cryo Soothe |
| Highlands Ranch | Cryo Slimming, Cryo Toning, Cryo Soothe |
| Parker | Cryo Toning |
| Rogers | Cryo Slimming, Cryo Toning, Cryo Soothe |

These ten combinations show **Consultation Required**, the studio phone and
**Contact Location for Scheduling** using the correct `tel:` destination.
Metairie and Riverton Oxygen Bar use contact scheduling without a consultation
requirement. New Spanish instructions are translated.

The rules apply to local-service hero/card/final CTAs and booking FAQs, header
actions, the shared sticky mobile bar, main-page service notices, pricing notices
and applicable pathway notices. General studio booking remains available for
unrelated services. All existing purchase and financing destinations remain.

## Structured data

Local-service LocalBusiness, BreadcrumbList and FAQPage objects are now actual
JSON-LD script elements in the server response, not `next/script` client
injection. Their previous injection was removed, so it cannot create duplicates.

Existing server-rendered Organization, WebSite, Service, breadcrumbs, FAQ,
Article and ScholarlyArticle objects, including their existing author objects,
retain their properties and identifiers. No standalone BlogPosting was found
in the inspected templates, and none was invented. A shared serializer escapes
`<` and Unicode line separators
without changing the decoded JSON values. Existing rendered article variants
were inspected; no additional author or schema type was invented.

Franchise and the held Buckhead offer already use raw script elements. Their
files were intentionally not changed. Existing correctly implemented
00:00–00:00 closed-day hours remain unchanged.

Validation checks JSON syntax, values, entity identity and initial-HTML
presence. It does not constitute a Google rich-result eligibility certification.
No inspected existing schema required a larger architectural migration.

## Payhip investigation — read only

- Exact destination: `https://payhip.com/ZIVEL`.
- Literal link source: `src/content/locations/belmont-north-carolina.ts`.
- Shared presentation: `src/app/[locale]/locations/[state]/[city]/page.tsx`
  renders its `linkCards`; standard/holiday branches share this presentation.
- Card: **Gift Cards & Products**.
- Description: **Give the gift of wellness — for any occasion.**
- Button: **Buy Now**.
- The card was introduced in the recorded 2026-03-18 change described as adding
  service and gift-card sections. This supports a gift-card/products intent,
  not a verified current catalog or storefront ownership.
- English main URL `/locations/north-carolina/belmont` intentionally redirects
  externally, so the card is not served by that normal English navigation path.
- **The Spanish main URL `/es/locations/north-carolina/belmont` returns 200 and
  actively contains the Payhip link.** It is not merely a historical reference.
  Existing Spanish noindex controls do not prevent customers opening that URL.
- No other served page in the existing full-site link inventory contains it.
  The new scoped raw-HTML check reconfirmed this Spanish-page exposure.
- The prior automated external GET received HTTP 403. No actual products,
  checkout or ownership were verified, and no order was attempted.
- Corporate approved preserving the destination, card and all Belmont
  configuration. The English/Spanish redirect inconsistency is recorded for the
  future Spanish-language audit, not authorized for correction in this release.

## Preserved hours and exceptions

No operating hours changed in this phase. Buckhead Tuesday/Thursday remain
8am–7pm. Fieldhouse retains its latest saved corporate schedule, including
Wednesday/Friday 10am–2pm. Murfreesboro remains Monday–Friday 10am–5:30pm,
closed Saturday/Sunday. Prior approved corrections remain.

Belmont's disabled package 645548 is an acknowledged deferred exception; no
replacement was attempted. Belmont/Palm Coast external redirects, Cool Springs'
local configuration and Oxygen Bar scheduling, and Brecksville were preserved.
The owner-reported Google booking corrections were not overwritten.

Cherry's popup, eligibility path, destinations, configuration, vendor code and
terms were preserved. Its existing offset coordination with the mobile bar was
also preserved. No financing eligibility or customer application was submitted.

Franchise redirect, scheduling link and lead forms remain untouched. The broken
calendar is deferred to the future initiative recorded in
`docs/website-optimization-plan.md`.

Frequency recommendations, claims, prices, memberships, offers, Spanish/ad
indexing, corrected robots policy, national membership retirement and the held
Buckhead pilot were preserved.

## Service-aware location selection — audit only

`/locations` currently lists studios by state. The homepage's LocationSearch
supports ZIP-distance and city/state/name matching, not a service filter.
Existing authoritative service arrays can support filtering without a new
service registry, but the lightweight search props would need service slugs.

This is a small-to-moderate separate enhancement: supply service availability
to a client-side directory/search control, define treatment of coming-soon
services and externally hosted studios, and add accessibility and regression
coverage. No filtering system or indexable query-string page was created.

## Verification evidence

The generated final report contains exact modified-file and CTA inventories,
raw HTTP results, schema types, preserved baselines, build output and regression
logs. Evidence resides under the ignored `generated-artifacts/location-accuracy/`
directory. Production builds used a fresh isolated output directory, never
the active preview `.next` cache.

Nine new scoped regression tests cover booking fallbacks, all twelve scheduling
overrides, corporate/header/mobile CTAs, safe JSON serialization, data/schema
preservation and purchase/pricing baselines. Six unrelated pre-existing failures
from the initial audit remain documented rather than altering content to fit
obsolete assertions.
