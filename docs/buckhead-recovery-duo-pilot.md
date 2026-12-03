# Buckhead Recovery Duo: preview acceptance report

> Historical implementation report. The later URL/funnel architecture revision
> supersedes the service-route placement and indexing details below.
> See `buckhead-offer-architecture.md` for the current route and acceptance results.

## Scope and release status

Built only for `/locations/georgia/buckhead/red-light-therapy`, with its existing Spanish-prefixed route retaining matching canonical behavior. This is a **development-only preview**, not a launched offer. The original production rendering is retained automatically while the config's `releaseStage` is `"preview"`. No Git push, publication, live purchase, email submission, other-studio rollout, new database, OTP, admin interface, payment integration or dependency installation was performed.

The business remains **Zivel Buckhead**. Atlanta appears only as geographic context.

## Offer and conversion behavior

- **The Recovery Duo — $47**, “Two Experiences. One Visit.”
- Red light therapy and compression therapy only. No body scan, vibration plate or cryotherapy in this offer.
- Exact approved descriptive copy is visible in server-rendered HTML.
- No invented regular price, savings, scarcity, deadlines or eligibility.
- Repeated primary purchase buttons, secondary **Book Your Visit**, tertiary **Have Questions? Contact Our Team**.
- Checkout URL is missing: purchase buttons are disabled with a visible pending-link notice. No other product, phone call or inquiry is presented as a purchase.
- Booking uses Buckhead's existing appointment destination, location **11537**.
- Existing terms page, telephone, Google profile, local address, hours, parking and directions are reused.
- Standard red-light-only **$30** price is clearly separate from the combined **$47** offer.
- No membership purchase recommendation: red-light inclusion has not been confirmed.
- Existing contact form, validation, recipients, SMS options and terms consent remain. Only this pilot supplies an optional inquiry context: its notification identifies the selected studio, offer, included services and inquiry-only status. Other forms omit this optional context.
- Consent-gated, non-PII CTA click intent events reuse existing Vercel analytics. They do not report a purchase, confirmed booking or verified lead. Development analytics do not transmit events. No new advertising pixel was added.

## Page structure

Hero/offer → verified local information → featured offer → two experiences → location-specific review excerpt → reasons to choose → first-visit steps → science/research links → distinct session/package information → ten FAQs → address/hours/map/directions → complementary services → final conversion → existing inquiry form. Mobile includes a purchase/booking bar.

All meaningful text and FAQ answers are server-rendered. Native disclosure controls support keyboard access. Content is not hidden behind scroll animations. The mobile bar accounts for safe areas and hides during the cookie notice, visible dialogs/financing obstructions, or focused inquiry fields.

## Evidence and verification

Evidence directory: `generated-artifacts/buckhead-recovery-duo/` (excluded from Git and deployment).

| Check | Result |
|---|---|
| TypeScript | Passed |
| Pilot + existing holiday + contact-link tests | **31/31 passed** |
| Scoped ESLint | No errors; one pre-existing unused `locationEmail` warning in contact action |
| Browser widths | 320, 375, 390, 768, 1024, 1440px: no horizontal overflow; one H1 |
| Hero purchase placement | Button bottom between 568–662px across tested widths |
| Keyboard | FAQ opened with Enter |
| Inquiry | Contact link reaches existing form; focused field suppresses sticky bar; no submission sent |
| Cookie notice | Sticky bar hidden while notice is visible |
| Checkout | Disabled; no executable purchase links while URL is absent |
| Routing | Pilot 200; `/es` variant 200; unknown service 404; terms 200 |
| Metadata | Title, description and clean canonical in initial HTML head, including URL with UTM query |
| Sitemap | Existing canonical service URL remains present; no new URL or redirect introduced |
| Raw HTML | Offer, price, studio, booking, optional inquiry context and all ten FAQ answers present |
| Schema | Server-rendered HealthAndBeautyBusiness, red-light Service, separate combined Service/Offer, WebPage, breadcrumbs, matching FAQPage |
| Schema safeguards | One local business; provider references connected; no fabricated Product/rating/MedicalClinic; no InStock assertion before purchase URL |
| Non-pilot regressions | Pre/post rendered hashes identical for Metairie red light, Coral Gables red light, Buckhead cryotherapy, and Buckhead red light in production mode |
| Automated accessibility | **Zero detected violations**, 23 passing checks in pilot main content using axe WCAG A/AA tags; image/overlay contrast still needs manual judgment |
| Performance lab | CLS 0 in six samples. Cold desktop LCP 10.25s including development compilation; later samples 0.60–1.30s. **Not production, Lighthouse or field performance certification.** |

The browser script actually exercised the page through Chromium; the requested testing helper was unavailable, so no helper-run results are claimed. Browser developer-tool/Permissions-Policy warnings are inherited; no application crash was found. A production build was intentionally not run over the active development cache. Production build, Google structured-data tooling, real checkout handoff, live mail delivery, conversion attribution and field Core Web Vitals remain launch-stage checks.

### Raw text/AI extraction answers

- What is offered? **The Recovery Duo: red light therapy and compression therapy in one visit.**
- Price? **$47 combined**, not the red-light-only price.
- Where? **Zivel Buckhead**, 2221 Peachtree Rd NE Suite F, Atlanta, GA 30309.
- Can someone purchase online now? **No: URL pending in preview; disabled purchase.**
- Can they book or ask questions? **Yes: existing studio schedule or inquiry form.**
- Is it a medical or guaranteed weight-loss treatment? **No such claim is made.**
- Are equipment specifications, duration, eligibility or dates established? **Not supplied; none invented.**

## Reviews, images and medical restraint

Review excerpt and profile rating come only from Buckhead's cached Google profile, identified by its own place ID. The quoted paragraph mentions red light, sauna and compression. It is labeled as a studio review, **not a Recovery Duo testimonial**. Cache date is disclosed; no refresh or freshness claim beyond that cache was invented.

Existing site service imagery is illustrative. It is **not verified as photography of Buckhead's actual equipment or premises**, and captions say so. The requested authentic local-image criterion is therefore **not yet satisfied**. Supply approved Buckhead red-light and compression photos before launch approval.

Owner-provided “Never-ending energy” and “The best massage you've ever had” appear as brand expressions with an adjacent disclaimer, not measured outcomes. No treatment, synergy, weight-loss, FDA-clearance, exact wavelength or unsupported equipment claims were introduced. There is a non-medical wellness disclaimer and guidance to consult a qualified healthcare professional where appropriate.

## References

- Layout research: https://www.metairieredlighttherapy.com/discovery-metairie64022865 — sequencing only; its pricing, devices, restrictions, weight-loss and medical claims were not adopted.
- Scientific context: Son et al. (2025), *Effects of photobiomodulation on multiple health outcomes: an umbrella review of randomized clinical trials*. DOI https://doi.org/10.1186/s13643-025-02902-3 ; https://pubmed.ncbi.nlm.nih.gov/40770824/ . Broad, application-specific evidence is not proof of Zivel's equipment or this combined experience.
- Claims guidance: https://www.ftc.gov/business-guidance/resources/health-products-compliance-guidance .
- Existing internal service, science, research, terms and pricing pages remain linked; no national content was rewritten.

## Configuration and rollback

`src/lib/data/red-light-pilots.ts` is an explicit opt-in map keyed by state/city. Only `georgia/buckhead` is configured. Reusable UI and view-model/schema builders are separate from location data.

1. Owner supplies the exact live Recovery Duo checkout URL. Set `offer.purchaseUrl`; no substitute is acceptable.
2. Confirm checkout product name, $47 price, both included services and studio match. No purchase transaction is necessary for URL review.
3. Supply/approve authentic local images; replace `imagery` sources, alt text and captions.
4. Enter `verifiedEquipment`/`verifiedDuration` only when confirmed. Set `redLightMembershipsVerified` only after confirming membership inclusion; actual membership terms still require copy/config work before sales promotion.
5. Add eligibility, start/end dates or expanded terms only when explicitly approved. Start is inclusive; end is exclusive. Invalid/future/expired windows suppress the pilot and preserve the original page.
6. Keep `releaseStage: "preview"` until the owner approves launch. A later explicit launch changes it to `"live"` and requires production build/performance/SEO checks. Do not infer approval from preview feedback.
7. To disable the pilot, set `enabled: false` or remove its map entry. The existing route/template resumes; no redirect or duplicate route is created.
8. Do not add another studio automatically. Each needs a separately approved config, verified availability/booking/pricing/reviews/images and a matching inquiry context. Other locations inherit no offer by default.

## Files

Application changes:

- `src/app/[locale]/locations/[state]/[city]/[service]/page.tsx` — narrowly gated pilot branch and SSR metadata/schema.
- `src/lib/data/red-light-pilots.ts` — explicit preview configuration and active-window checks.
- `src/lib/red-light-pilot.ts` — shared view model, local-data mapping, metadata and connected schema.
- `src/components/location/red-light/RedLightPilotPage.tsx`
- `src/components/location/red-light/RedLightPilotPage.module.css`
- `src/components/location/red-light/PilotActions.tsx`
- `src/components/location/red-light/PilotActionLink.tsx`
- `src/components/location/red-light/PilotMobileBar.tsx`
- `src/components/location/ContactForm.tsx` — optional pilot context only.
- `src/lib/actions/contactForm.ts` — whitelisted Buckhead context in the existing notification; existing recipient logic untouched.

Verification/documentation:

- `scripts/test-red-light-pilot.cjs`
- `scripts/capture-red-light-pilot.cjs`
- `scripts/build-red-light-pilot-report.cjs`
- `docs/buckhead-recovery-duo-pilot.md`
- `.gitignore`, `.replitignore` — generated evidence excluded.
- Project memory records owner-approved pilot boundaries, not implementation details.

## Before launch

**Required:** actual purchase URL, owner preview/copy approval, approved local photography or explicit acceptance of labeled illustrative images, explicit launch/push authorization, isolated production build and final production checks.

**Awaiting confirmation, intentionally not invented:** equipment/model/specifications, session timing, new/existing-customer eligibility, membership inclusion, cancellation/redemption/refund details beyond the existing terms. Decide whether any are necessary before accepting payment.

**Still unverified live:** checkout completion, booking completion, Resend delivery, analytics event receipt/attribution, production performance and field Core Web Vitals. No OTP behavior exists in this pilot to test.
