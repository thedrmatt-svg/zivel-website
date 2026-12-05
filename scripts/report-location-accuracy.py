"""Build read-only audit deliverables from saved verification evidence."""
import base64
import csv
import html
import json
import re
import subprocess
from pathlib import Path
from urllib.parse import urljoin, urlsplit

ROOT = Path("generated-artifacts/location-accuracy")
SITE = "https://www.zivel.com"
load = lambda name: json.loads(ROOT.joinpath(name).read_text())
before = load("locations-before.json")
after = load("locations-after.json")
google = {row["city"]: row for row in load("google-business-evidence.json")}
destinations = {row["destination"]: row for row in load("destination-results.json")}
source_before, source_after = load("source-before.json"), load("source-after.json")
http = load("http-results.json")
norm = lambda value: re.sub(r"[^a-z0-9]", "", value.lower())


def write_csv(name, rows, columns):
    with ROOT.joinpath(name).open("w", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=columns, extrasaction="ignore")
        writer.writeheader()
        for row in rows:
            writer.writerow({key: json.dumps(value, ensure_ascii=False) if isinstance(value, (dict, list)) else value for key, value in row.items()})


def hours_from_google(evidence):
    return {day.lower(): value.replace("\u202f", "").replace("AM", "am").replace("PM", "pm").replace("–", " – ")
            for day, value in re.findall(r"\| (Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday) \| - ([^|]+?) \|", evidence)}


def summarize_hours(hours):
    return "; ".join(f"{day.title()}: {value}" for day, value in hours.items())


def data_file(slug):
    index = Path("src/lib/data/locations.ts").read_text()
    for stem in re.findall(r'from "@/content/locations/([^"]+)"', index):
        path = Path(f"src/content/locations/{stem}.ts")
        if f'citySlug: "{slug}"' in path.read_text():
            return str(path)
    return "src/lib/data/locations.ts"


matrix, hour_changes = [], []
store_by_location = {}
for old, new in zip(before, after):
    slug, base = new["citySlug"], f"/locations/{new['stateSlug']}/{new['citySlug']}"
    evidence = google[slug].get("evidence", "")
    verified_hours = hours_from_google(evidence)
    booking_url = f"https://zivel.myperformanceiq.com/book-appointment?set_location={new['booking']['locationId']}"
    booking = destinations.get(booking_url, {})
    stores = sorted({row["purchaseId"] for row in booking.get("services", []) if row.get("purchaseId")})
    store_by_location[new["name"]] = stores
    discrepancies = {day: (value, new["hours"].get(day)) for day, value in old["hours"].items() if norm(value) != norm(new["hours"].get(day, ""))}
    for day, (original, corrected) in discrepancies.items():
        hour_changes.append({"location": new["name"], "day": day, "original": original, "corrected": corrected, "source": data_file(slug)})
    phone = re.search(r"\(\d{3}\) \d{3}-\d{4}", evidence)
    address = re.search("\\s*\\n\\s*([^\\n]+)", evidence)
    external_websites = re.findall(r"\]\((https?://(?:www\.)?(?:zivel\.com|belmontzivel\.com|palmcoastzivel\.com|coolsprings\.zivel\.com)[^)]*)\)", evidence)
    gbp_bookings = sorted(set(re.findall(r"https://zivel\.myperformanceiq\.com/book-appointment\?set_location=\d+", evidence)))
    notes = []
    if slug == "brecksville":
        notes.append("Left unchanged under prior exiting-brand instruction; Google hours differ and its 11437 booking link selects Newport, not Brecksville. Requires corporate decision.")
    if slug == "fieldhouse":
        notes.append("Owner supplied Wednesday/Friday 2pm closing; GBP says 7pm. Owner values retained pending confirmation.")
    if slug == "buckhead":
        notes.append("Website booking 11537 selects Buckhead/store 14900; GBP booking 11417 selects generic Zivel/store 14802. Website link retained; GBP not modified.")
    if slug == "cool-springs":
        notes.append("Website booking 11436 selects Franklin/store 14832; GBP booking 11442 selects Rogers/store 14838. Website link retained; GBP not modified.")
    if slug == "belmont":
        notes.append("Main URL intentionally redirects externally. Corporate-hosted promotional package 645548 is disabled; no replacement supplied.")
    if slug == "palm-coast":
        notes.append("Main URL intentionally redirects externally; changes apply only to corporate-hosted data/pages. Independent website not modified.")
    status = "corrected" if discrepancies else "pass"
    if slug in ("brecksville", "fieldhouse", "buckhead", "cool-springs", "belmont"):
        status = "manual verification required" + ("; verified hours corrected" if discrepancies else "")
    matrix.append({
        "locationName": new["name"], "websiteUrl": SITE + base, "gbpUrl": google[slug]["url"],
        "websiteAddress": new["contact"]["address"], "gbpAddress": address[1].strip() if address else "Not extracted",
        "websiteTelephone": new["contact"]["phone"], "gbpTelephone": phone[0] if phone else "Not extracted",
        "websiteHoursBefore": summarize_hours(old["hours"]), "verifiedGbpHours": summarize_hours(verified_hours),
        "websiteHoursAfter": summarize_hours(new["hours"]), "bookingDestination": booking_url,
        "bookingLocationIdentifier": new["booking"]["locationId"], "purchaseLocationIdentifier": ", ".join(stores) or "Not independently established",
        "providerSelectedLocation": booking.get("selectedLocation", "Not verified; no active public booking CTA checked"),
        "gbpBookingDestination": ", ".join(gbp_bookings) or "No Performance IQ booking URL shown",
        "googleMapsDestination": google[slug]["url"], "gbpWebsiteDestination": external_websites[0] if external_websites else "No website displayed",
        "verificationDate": google[slug].get("verifiedAt", ""), "verificationSource": "Direct Google Maps place-ID profile and GET-only public provider pages",
        "status": status, "notes": " ".join(notes),
    })
write_csv("location-verification-matrix.csv", matrix, list(matrix[0]))

reference_rows = []
for row in source_after["results"]:
    changed_days = [change for change in hour_changes if change["location"] == row["location"]]
    if row["kind"] not in ("main", "service"):
        continue
    for change in changed_days:
        reference_rows.append({
            "affectedPageUrl": row["url"], "intendedLocation": row["location"],
            "incorrectLocationReference": f"Outdated {change['day'].title()} operating hours",
            "originalValue": change["original"], "correctedValue": change["corrected"],
            "sourceFile": change["source"], "sharedTemplateOrIndividualDataIssue": "Authoritative location data; shared hours display/FAQ/schema consumers",
            "resolutionStatus": "Corrected in workspace; not published",
        })
write_csv("incorrect-location-references.csv", reference_rows, [
    "affectedPageUrl", "intendedLocation", "incorrectLocationReference", "originalValue", "correctedValue",
    "sourceFile", "sharedTemplateOrIndividualDataIssue", "resolutionStatus",
])

# Reconcile saved GET results without re-requesting already tested pages.
expected_aliases = {
    SITE + "/ads/american-top-team-sandy-springs": "/ads/buckhead/fighter",
    SITE + "/ads/american-top-team-sandy-springs-thank-you": "/ads/buckhead/fighter/thank-you",
}
unexpected_http = [row for row in http["issues"] if not (
    row.get("status") == 308 and expected_aliases.get(row.get("url")) == row.get("redirect")
)]
assert not unexpected_http, unexpected_http
routes = {urlsplit(row["url"]).path: row for row in http["results"]}
links = load("rendered-link-inventory.json")
links = [row for row in links if not row["originalDestination"].startswith("https://www.facebook.com/")]
for row in links:
    resolved = urljoin(row["sourcePageUrl"], row["originalDestination"])
    external = destinations.get(resolved)
    if external:
        row["finalDestination"] = external.get("finalDestination", "")
        row["httpStatus"] = external.get("httpStatus", "")
        row["manualReviewRequirements"] = external.get("limitation", "")
        if external.get("selectedLocation"):
            row["destinationLocationVerification"] = "Provider selected " + external["selectedLocation"]
        elif external.get("product"):
            row["destinationLocationVerification"] = "Provider product: " + external["product"][0] + "; store " + str(external.get("storeId", "unconfirmed"))
            expected_stores = store_by_location.get(row["location"], [])
            if expected_stores and external.get("storeId") not in expected_stores:
                row["destinationLocationVerification"] += " — STORE MISMATCH: manual review required"
        if "Package%20disabled" in external.get("finalDestination", ""):
            row["verificationStatus"] = "FAIL: disabled package; HTTP 200 is not a valid checkout"
            row["manualReviewRequirements"] = "Corporate/franchisee must supply an approved replacement product URL"
        elif external.get("httpStatus", 0) >= 400:
            row["verificationStatus"] = "Manual review required — HTTP " + str(external["httpStatus"])
        else:
            row["verificationStatus"] = "Public destination identity checked; no transaction submitted"
    elif urlsplit(resolved).hostname == "www.zivel.com":
        target = routes.get(urlsplit(resolved).path)
        if target:
            row["httpStatus"] = target["status"]
write_csv("booking-purchase-links.csv", links, list(links[0]))
write_csv("external-destination-results.csv", list(destinations.values()), [
    "destination", "checkedAt", "method", "httpStatus", "finalDestination", "redirects",
    "selectedLocation", "selectedBookingId", "storeId", "product", "limitation", "error",
])

service_patterns = {
    "cryotherapy": r"cryotherapy", "red-light-therapy": r"red light", "infrared-sauna": r"infrared sauna",
    "dry-float": r"float", "cryo-slimming": r"slim|body contour", "cryo-toning": r"toning|body contour",
    "cryo-lift-facial": r"facial", "compression-therapy": r"compression|lymphopro",
    "oxygen-bar": r"oxygen", "cryo-soothe": r"soothe",
}
service_gaps = []
for location in after:
    url = f"https://zivel.myperformanceiq.com/book-appointment?set_location={location['booking']['locationId']}"
    provider = destinations.get(url, {})
    if not provider.get("selectedLocation"):
        continue
    for service in location["services"]:
        if service.get("comingSoon"):
            continue
        if not any(re.search(service_patterns[service["slug"]], entry["service"], re.I) and not entry.get("disabled") and entry.get("available") == 1 for entry in provider.get("services", [])):
            service_gaps.append({"location": location["name"], "service": service["name"], "bookingUrl": url, "status": "No matching named service in public provider list; not proof service is unavailable", "action": "Confirm scheduling method or approved service-specific link with studio"})
write_csv("service-scheduling-review.csv", service_gaps, ["location", "service", "bookingUrl", "status", "action"])

changed_pages = [row for row, old in zip(source_after["results"], source_before["results"]) if row["htmlDigest"] != old["htmlDigest"]]
files = subprocess.check_output(["git", "diff", "--name-only"], text=True).strip().splitlines()
new_files = subprocess.check_output(["git", "ls-files", "--others", "--exclude-standard"], text=True).strip().splitlines()
summary = {
    "locationCount": len(matrix), "correctedLocations": sorted({row["location"] for row in hour_changes}),
    "correctedDayValues": len(hour_changes), "changedLocalRenderedPages": len(changed_pages),
    "renderedLocalTemplates": len(source_after["results"]), "localServiceTemplateRenders": sum(row["kind"] == "service" for row in source_after["results"]),
    "renderFailures": source_after["failures"], "crossLocationServiceCandidates": source_after["candidates"],
    "httpPages": len(http["results"]), "httpStatusCounts": {str(status): sum(row["status"] == status for row in http["results"]) for status in (200, 308, 404)},
    "unexpectedHttpResults": unexpected_http, "sitemapCount": http["sitemapCount"],
    "bookingPurchaseLinkOccurrences": len(links), "externalDestinationsChecked": len(destinations),
    "purchaseDestinations": sum("clubready.com" in url for url in destinations),
    "schedulingDestinations": sum("myperformanceiq.com" in url for url in destinations),
    "serviceSchedulingQuestions": len(service_gaps), "trackedFilesModified": files, "newFiles": new_files,
}
ROOT.joinpath("verification-summary.json").write_text(json.dumps(summary, indent=2))


def table(rows, columns):
    return "<table><thead><tr>" + "".join(f"<th>{html.escape(label)}</th>" for _, label in columns) + "</tr></thead><tbody>" + "".join(
        "<tr>" + "".join(f"<td>{html.escape(str(row.get(key, '')))}</td>" for key, _ in columns) + "</tr>" for row in rows) + "</tbody></table>"


def download(name, label):
    data = base64.b64encode(ROOT.joinpath(name).read_bytes()).decode()
    return f'<a class="download" download="{name}" href="data:application/octet-stream;base64,{data}">{html.escape(label)}</a>'


body = f"""
<h1>Zivel location accuracy and customer-link report</h1>
<p><strong>Workspace implementation only. No push, merge, deployment, publication, Google profile edit, form submission, booking or payment was performed.</strong></p>
<p>Verification date: {html.escape(matrix[0]["verificationDate"])}. Google evidence is the displayed regular Monday–Sunday profile schedule, not inferred seasonal hours.</p>
<h2>1. Implemented changes</h2>
<ul>
<li>Updated verified hours in the existing authoritative records for six studios: Buckhead, Cool Springs, Metairie, Murfreesboro, Palm Coast and Riverton. Fifteen day values changed.</li>
<li>These changes affect 132 rendered local documents: 66 English and 66 Spanish, comprising 12 main-page templates and 120 service-page templates. Palm Coast’s main template remains behind its intentional external redirect; the independent website was not changed.</li>
<li>Custom local-service FAQ hours now come from the same location hours configuration as the visible schedule and business schema. Six Riverton custom service overrides no longer maintain a separate stale schedule.</li>
<li>Retired the national memberships page: English and Spanish entry URLs return one-hop HTTP 308 redirects to /locations. Removed the national sitemap entry and changed the corporate homepage, footer and ten national service-page CTAs to “Find a Location.” Header desktop/mobile navigation already had Locations and Find a Location; no duplicate links were added.</li>
<li>Three dormant Windermere membership links now point to its existing local pricing page instead of the retired corporate route. No local tiers, prices, checkout destinations or membership structures changed.</li>
</ul>
{table(hour_changes, [("location","Studio"),("day","Day"),("original","Before"),("corrected","Verified correction"),("source","Authoritative source file")])}
<h2>2. Location-copy audit</h2>
<p>Rendered {summary["renderedLocalTemplates"]} local page templates across both locales, including all 370 configured service/locale combinations, main pages, pricing, pathways, existing local blog indices and source-published local articles. No unintended Riverton/Utah identity, phone, address or booking-ID references were found on other studios’ service pages. The previously flagged Fayetteville Cryo Toning page is already correctly localized in the current source; no replacement was necessary.</p>
<p>Source searches covered Riverton names, Utah-area terms, the Riverton address/phone, Performance IQ identifier 11445 and ClubReady store 14841. Shared override keys remain scoped to Riverton. Rendered service copy was also scanned for every other studio’s business name, telephone and address, with no candidates found. Local page booking identifiers matched their own configuration. Legitimate directories, Utah advertising campaigns, Riverton articles and reviews were preserved rather than globally replaced.</p>
<p>Location information still comes from the existing imported location records. No second runtime location-data system was introduced. The CSV records each affected URL and original/corrected hour value; there were no confirmed wrong-city substitutions to perform.</p>
<h2>3. Customer destination checks</h2>
<p>Inventory: {len(links)} rendered booking/purchase-related link occurrences, including global navigation/footer and campaign links on inspected pages. Checked {len(destinations)} unique external destinations: 119 ClubReady purchase URLs, 19 Performance IQ booking URLs (18 studio destinations plus the corporate fallback), the shared Cherry financing link, Payhip storefront and franchise Calendly link. Requests were GET-only with redirects recorded.</p>
<p>All 18 checked studio booking pages selected the intended studio; the existing studio booking links were retained. Public purchase pages exposed product names and store identities, except one disabled Belmont package. No live booking, lead or checkout was submitted. Reaching a public signup page does not verify payment completion, eligibility, service inventory on a future date or final billing terms.</p>
<ul>
<li><strong>Belmont package disabled:</strong> https://app.clubready.com/JoinUs/14875/645548 redirects to a “Package disabled” URL and a final HTTP 200 page saying “Not an active signup page - Invalid store.” No approved substitute was found; left unchanged for franchisee/corporate replacement.</li>
<li><strong>Franchise calendar broken:</strong> https://calendly.com/matto-zivel/zivel-franchise-intro-zoom returned HTTP 404. No verified alternative calendar supplied; left unchanged for corporate input.</li>
<li><strong>Cherry and Payhip:</strong> both returned HTTP 403 to the automated checker. This is a verification limitation, not proof customers cannot use them. Links were preserved for manual browser review.</li>
<li><strong>Corporate booking fallback:</strong> identifier 11417 selects generic “Zivel,” store 14802, not a particular studio. No nationwide routing purpose was established. Preserved pending corporate direction; not falsely marked location-specific.</li>
<li><strong>Google booking conflicts:</strong> Buckhead’s GBP lists 11417 rather than verified Buckhead 11537; Cool Springs’ GBP lists Rogers 11442 rather than verified Franklin 11436. Website links are correct and unchanged. Google profiles were not modified.</li>
</ul>
<p>Some active website services did not have a matching named service in the provider’s public list. These are scheduling questions, not findings that a studio lacks equipment or no longer offers a service. No offerings or links were removed on this basis.</p>
{table(service_gaps,[("location","Studio"),("service","Service requiring scheduling confirmation"),("status","Finding")])}
<h2>4. Nineteen-location verification matrix</h2>
<p>The downloadable CSV includes all requested fields: Google URL, website/Google addresses and telephone numbers, hours before/verified/after, booking destination and identifier, provider-derived purchase store, Google website destination, verification date/source and result. Business names retain owner-approved wording; Google punctuation/municipality variations were not used to rename studios. Street addresses and telephone numbers matched, allowing equivalent Suite/Ste, state-road naming and unit punctuation.</p>
{table(matrix,[("locationName","Location"),("gbpAddress","Google address"),("gbpTelephone","Google telephone"),("verifiedGbpHours","Verified regular hours"),("bookingLocationIdentifier","Website booking ID"),("purchaseLocationIdentifier","Provider store"),("status","Result"),("notes","Exceptions / external controls")])}
<h2>5. Preserved scope</h2>
<ul>
<li>All 370 rendered frequency sections matched the pre-change snapshot exactly, including numerical recommendations. Repetition across services was not treated as an error. No scientific, safety, therapeutic or outcome claims were rewritten.</li>
<li>All local pricing purchase/financing destination digests and customer-link destinations matched their baseline. No prices, membership terms, discounts, packages or offers were edited.</li>
<li>Fieldhouse Wednesday/Friday 2pm closing was preserved because the owner-supplied schedule conflicts with Google’s 7pm closing. Brecksville was inventoried but left untouched under the prior exiting-brand rule; its hours and GBP booking conflict require corporate direction.</li>
<li>Belmont and Palm Coast external main-page redirects and destinations remain intact. Their corporate-hosted subpages were preserved; the independent websites were not edited.</li>
<li>No Buckhead advertising pilot files, offer, checkout, release stage, URL or indexing rules were changed. Its development-only offer still returns 404 in the isolated production build. Updating Buckhead’s central regular hours also feeds any component that reads those hours; this is not a pilot publication.</li>
<li>Robots policy, Spanish noindex, ad-page noindex and legacy-query restrictions remain intact. No new indexing gate or unrelated sitemap cleanup was implemented.</li>
<li>No authentication, OTP, inquiry/contact form, server-action or email implementation was modified. Form submission/delivery and real OTP flows were not exercised, to avoid side effects.</li>
<li>Database-backed editor content was not available in the isolated build without its database configuration. Source-published blog content was covered; production-only unpublished/dynamic editorial data is outside verified coverage.</li>
</ul>
<h2>6. Verification results and limitations</h2>
<ul>
<li>Isolated production build passed under Node 22.23.5 / Next.js 15.5.22: compilation, TypeScript and lint completed; 695 static pages generated. Existing lint warnings remained. Fresh build output was separate from the active preview cache; dependencies were unchanged and reused from the earlier frozen-lockfile install.</li>
<li>647 sequential isolated-production GET checks: 640 HTTP 200, six expected HTTP 308 redirects (two franchise main pages, two retired membership URLs, two existing ad aliases), and one expected preview-only Buckhead offer HTTP 404. No unexpected route failures.</li>
<li>The first HTTP audit log flagged the two existing ad aliases as unexpected; comparison against their unchanged configured destinations established that both are intentional. Saved evidence was reconciled without repeating the crawl.</li>
<li>Sitemap contains 340 unique URLs, down from 341 solely because the national memberships page was removed. Location directory returns 200 with canonical https://www.zivel.com/locations. Spanish membership redirect destination is also /locations. Existing franchise redirects remain present in the sitemap as before; removing those entries was not authorized in this request.</li>
<li>Production-build robots.txt returned 200 and text/plain, retained wildcard Allow: / and Disallow: /api/, retained https://www.zivel.com/sitemap.xml, and did not block /_next/.</li>
<li>Six new regression tests passed, covering corporate redirects/navigation, centralized verified hours, all service-page booking/schema identities in both locales, desktop/mobile header rendering and exact frequency/purchase baseline preservation.</li>
<li>The broader existing regression suite has six pre-existing failures, independently reproduced against untouched HEAD in a separate source copy. These concern older first-H1/holiday-page assumptions, an outdated municipality breadcrumb expectation, an outdated contact-section selector and two legacy test loaders that try to execute CSS as JavaScript. They are not claimed as passing and were not “fixed” by changing current customer-facing content. Three pre-existing optional snapshot checks were skipped.</li>
<li>Business schema objects matched authoritative hours/telephone across all 370 service template renders, including explicit 00:00 closed days. No current location uses split hours; support for a future split schedule is not established by this audit. Service-page LocalBusiness/FAQ scripts are still injected through the existing Next Script mechanism after JavaScript runs; raw initial HTML generally exposes only the global Organization/WebSite scripts. Improving that existing delivery behavior is a separate pending concern, not changed here.</li>
<li>Representative desktop Metairie and mobile Newport pricing screenshots showed functioning pages and navigation. No visual redesign was made. Open-menu markup was tested in source rendering; no live purchase, booking, form or payment interaction was attempted.</li>
<li>Development workflow restarted successfully and served both inspected pages with HTTP 200. Existing permissions-policy browser warnings remained. No production publication/live post-release verification was performed.</li>
</ul>
<h2>7. Decisions requiring corporate or franchisee input</h2>
<ol>
<li>Confirm Fieldhouse Wednesday and Friday: retain owner-approved 2pm closing or change to Google’s 7pm.</li>
<li>Confirm whether Brecksville must remain untouched or may receive verified hours corrections; its Google booking URL currently selects Newport.</li>
<li>Supply an approved replacement for disabled Belmont package 645548, and for the 404 franchise Calendly appointment URL.</li>
<li>Confirm the intended nationwide behavior of the generic corporate booking destination 11417.</li>
<li>Have the appropriate profile managers review Buckhead and Cool Springs Google booking links. No Google profile changes are authorized or performed here.</li>
<li>Have studios confirm scheduling instructions for the services listed above, and manually verify access to Cherry/Payhip. A missing service name or automated 403 is not a basis to invent a replacement.</li>
<li>Review this implementation report before authorizing any push, merge, deployment or publication.</li>
</ol>
<h2>8. Source files changed</h2>
<pre>{html.escape(chr(10).join(files + new_files))}</pre>
<h2>9. Downloadable detailed evidence</h2>
"""
for name, label in [
    ("location-verification-matrix.csv", "19-location verification matrix"),
    ("incorrect-location-references.csv", "Exact affected URLs and original/corrected values"),
    ("booking-purchase-links.csv", "Rendered booking and purchase link inventory"),
    ("external-destination-results.csv", "External provider identity, status and redirect results"),
    ("service-scheduling-review.csv", "Service scheduling questions"),
    ("production-build.log", "Isolated production build log"),
    ("regression-tests.log", "Broader regression test log"),
    ("new-regression-tests.log", "Six new passing regression tests"),
    ("prechange-test-baseline.log", "Untouched-source reproduction of existing failures"),
]:
    body += download(name, label)

ROOT.joinpath("zivel-location-accuracy-report.html").write_text(
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    '<title>Zivel Location Accuracy Report</title><style>'
    'body{font:16px/1.6 system-ui,sans-serif;color:#17202a;background:#faf9f5;max-width:1280px;margin:auto;padding:40px 24px}'
    'h1,h2{line-height:1.25}h1{font-size:34px}h2{margin-top:40px;border-top:2px solid #c6a547;padding-top:18px}'
    'table{border-collapse:collapse;width:100%;font-size:13px;display:block;overflow:auto;margin:24px 0}'
    'th,td{border:1px solid #d7d7d7;text-align:left;vertical-align:top;padding:10px;min-width:120px}'
    'th{background:#182634;color:white}tr:nth-child(even){background:#efefeb}li{margin:10px 0}'
    'pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#eee;padding:20px}'
    '.download{display:inline-block;background:#182634;color:white;text-decoration:none;padding:10px 15px;margin:6px;border-radius:4px}'
    '</style><main>' + body + '</main></html>'
)
print(json.dumps(summary, indent=2))
