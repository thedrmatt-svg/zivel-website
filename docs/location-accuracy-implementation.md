# Location accuracy implementation and verification

> Historical initial-audit snapshot. Later corporate decisions and their
> implementation are recorded in `docs/corporate-approved-location-corrections.md`.
> Its resolved/deferred exceptions supersede the open recommendations below.

## Release status

Workspace changes only. Do not push, merge, deploy or publish until corporate
reviews and approves the implementation report. No Google profile changes,
bookings, purchases, lead submissions or payment attempts were performed.

## Owner corrections after the initial audit

- Buckhead Tuesday and Thursday are **8am–7pm**, explicitly confirmed by the
  owner. This supersedes the initial Google-derived 8pm closing in the delivered
  audit snapshot. The two days were restored in the central location record.
- The owner reported updating the Google booking links for Buckhead and Cool
  Springs. Those external-profile issues are no longer awaiting owner action;
  their live propagation has not been independently rechecked. The already
  correct website booking links remain unchanged.
- The initial downloadable report, CSVs and production-build evidence below
  describe the earlier snapshot. After the Buckhead correction, the net hours
  changes versus the original baseline cover five studios and thirteen day
  values, rather than six studios and fifteen day values.

## Authorized implementation

- Corrected verified regular hours for Buckhead, Cool Springs, Metairie,
  Murfreesboro, Palm Coast and Riverton using their existing location records.
  Fifteen weekday values changed.
- Made local-service FAQ hours use the same authoritative hours as the visible
  schedules and business schema, including Riverton's six custom service overrides.
- Retired `/memberships` and `/es/memberships` with permanent redirects to
  `/locations`. Removed the corporate memberships sitemap entry and changed
  corporate homepage/footer/national-service CTAs to **Find a Location**.
- Kept header navigation unchanged because desktop and mobile already provide
  location navigation.
- Redirected three dormant Windermere local-membership references to its existing
  pricing page rather than the retired corporate page.

No location prices, memberships, purchase URLs, offers, frequency recommendations,
claims, forms, OTP, authentication, indexing rules or advertising code changed.
Existing Belmont and Palm Coast main-page external redirects were preserved.
Buckhead's central hours correction naturally feeds components reading that data;
its advertising pilot was not otherwise modified or released.

## Evidence and scope

Evidence is generated under the ignored `generated-artifacts/location-accuracy/`
directory. The self-contained HTML report embeds downloads of the detailed CSVs
and logs.

- `zivel-location-accuracy-report.html`
- `location-verification-matrix.csv`
- `incorrect-location-references.csv`
- `booking-purchase-links.csv`
- `external-destination-results.csv`
- `service-scheduling-review.csv`
- `verification-summary.json`
- `google-business-evidence.json`
- `production-build.log`
- `regression-tests.log`
- `new-regression-tests.log`
- `prechange-test-baseline.log`

All 19 configured Google place-ID profiles were accessible on 2026-12-05.
Regular schedules, addresses, telephone numbers, profile website destinations
and displayed booking links were recorded. Equivalent Suite/Ste and unit
punctuation were not treated as discrepancies; business names were not renamed
from Google's formatting.

Source rendering covered 548 local documents across English and Spanish,
including 370 configured service/locale combinations. There were no incorrect
Riverton references on other studios' service pages, including Fayetteville
Cryo Toning, and no other-studio identity candidates in the service-body scan.
Legitimate directories, Riverton-specific overrides, articles and campaigns
were preserved.

The hours changes affected 132 rendered local documents: 66 in each locale.
Palm Coast's main template remains behind its approved external redirect.
The independent franchise websites were not changed.

GET-only external checks covered 141 unique destinations:
119 ClubReady URLs, 19 Performance IQ URLs (18 studios and one corporate
fallback), Cherry, Payhip and the corporate franchise Calendly link.
The final rendered inventory contains 3,820 booking/purchase-related link
occurrences, including global navigation and campaign links.

## Verification results

- Isolated production build passed: Node 22.23.5, Next.js 15.5.22, 695 static
  pages. TypeScript and lint passed with existing warnings. Build output did
  not share the development preview cache. Dependencies were unchanged and
  reused from the previously verified frozen-lockfile installation.
- 647 sequential isolated-production requests: 640 HTTP 200, six intentional
  HTTP 308 redirects, one expected preview-only Buckhead offer HTTP 404.
- The first audit log flagged two old Buckhead ad aliases; both were reconciled
  against their unchanged configured redirects, not treated as regressions.
- Sitemap contains 340 URLs. The only removed entry was the national memberships
  URL. `/locations` returned 200 with its existing self-canonical.
- Production robots returned HTTP 200/plain text, wildcard Allow, `/api/`
  restriction, no `/_next/` restriction and the existing sitemap declaration.
- All successful inspected Spanish pages retained noindex headers. Advertising
  noindex and legacy-query restrictions were preserved.
- Six new regression tests passed. The broader suite ended with **89 passing,
  six failing, three skipped** tests. All six older failures were independently
  reproduced against unchanged HEAD: obsolete holiday first-heading assumptions,
  a breadcrumb expectation, an old contact-section selector and two legacy CSS
  loaders. These are not claimed as passing.
- All 370 service frequency outputs matched their pre-change snapshots.
  All current location data except the authorized hours was identical.
  Local pricing/purchase destinations and financing links were unchanged.
- Service-template business schema matched the authoritative hours and contact
  data. Initial HTML still generally delivers service-specific LocalBusiness/FAQ
  schema through the existing JavaScript mechanism, not plain server HTML.
  That existing delivery limitation was not changed by this task.
- Representative desktop Metairie and mobile Newport pricing views rendered.
  Desktop/mobile header markup was checked without submitting anything.
  The development workflow restarted and served both views successfully.

Database-backed editor content was not configured in the isolated build.
Source-published local blog content was covered; a production-only editorial
database inventory was not performed. No real OTP, form delivery, booking,
payment or final checkout eligibility was tested.

## Remaining corporate decisions

1. **Fieldhouse hours:** Google says Wednesday/Friday close at 7pm; the owner's
   previously supplied 2pm closing remains unchanged pending confirmation.
2. **Brecksville:** left unchanged under the prior exiting-brand rule. Its
   Google hours differ, and its displayed booking identifier 11437 selects
   Newport. Confirm whether any corrections are now permitted.
3. **Belmont disabled package:** `https://app.clubready.com/JoinUs/14875/645548`
   redirects to a disabled-package/invalid-store page despite final HTTP 200.
   Supply an approved replacement.
4. **Franchise scheduling:** the existing Calendly
   `matto-zivel/zivel-franchise-intro-zoom` URL returned 404. Supply an approved
   replacement calendar.
5. **Google booking links — owner-reported resolved:** the owner updated the
   Buckhead and Cool Springs Google booking links after the initial audit.
   Website studio links were retained. Live propagation was not independently
   rechecked.
6. **Corporate generic booking:** 11417 selects generic Zivel/store 14802.
   Confirm the intended national routing behavior.
7. **Service scheduling:** sixteen advertised service/location combinations
   lack a matching named service in the public scheduler list. See the CSV.
   This does not establish unavailability, so no services or links were removed.
8. **Provider access:** Cherry and Payhip returned automated HTTP 403 and need
   manual browser verification.
9. Review the report before authorizing Git or publication actions.
