"""Execution location: Replit Workspace Shell; assemble existing verification evidence."""
import base64
import collections
import csv
import html
import io
import json
import re
import subprocess
from pathlib import Path

ROOT = Path("generated-artifacts/location-accuracy")
raw = json.loads((ROOT / "corporate-http-results.json").read_text())
assert not raw["errors"]
tests = (ROOT / "corporate-final-tests.log").read_text()
assert "# pass 98\n" in tests and "# fail 6\n" in tests and "# skipped 3\n" in tests


def failures(text):
    return sorted(Path(name).name if "/scripts/test-" in name else name
                  for name in re.findall(r"^not ok \d+ - (.+)$", text, re.M))


assert failures(tests) == failures((ROOT / "prechange-test-baseline.log").read_text())
before = json.loads((ROOT / "source-corporate-before.json").read_text())
after = json.loads((ROOT / "source-corporate-after.json").read_text())
assert not after["failures"]


def csv_file(name, rows):
    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=list(rows[0]))
    writer.writeheader()
    writer.writerows(rows)
    (ROOT / name).write_text(buffer.getvalue())


def esc(value):
    return html.escape(str(value))


def table(rows, columns):
    return "<div class='scroll'><table><thead><tr>" + "".join("<th>" + esc(label) + "</th>" for _, label in columns) + \
        "</tr></thead><tbody>" + "".join("<tr>" + "".join("<td>" + esc(row.get(key, "")) + "</td>" for key, _ in columns) + "</tr>" for row in rows) + "</tbody></table></div>"


national = ["cryotherapy", "red-light-therapy", "infrared-sauna", "dry-float", "compression-therapy",
            "oxygen-bar", "cryo-slimming", "cryo-toning", "cryo-lift-facial", "cryo-soothe"]
ctas = []
for prefix in ["", "/es"]:
    for slug in national:
        for position in ["Hero", "Middle location-selection section", "Final CTA"]:
            ctas.append({"url": "https://www.zivel.com" + prefix + "/services/" + slug,
                         "position": position, "label": "Find a Location", "destination": "/locations",
                         "source": "src/app/[locale]/services/[slug]/page.tsx + src/content/services/" + slug + ".ts"})
    for suffix, positions in [("", ["Hero", "Middle location-selection section", "Final CTA"]), ("/services", ["Intro CTA"])]:
        for position in positions:
            ctas.append({"url": "https://www.zivel.com" + prefix + suffix, "position": position,
                         "label": "Find a Location", "destination": "/locations",
                         "source": "src/app/[locale]/" + ("services/" if suffix else "") + "page.tsx"})
for position in ["Desktop header", "Mobile-menu header"]:
    ctas.append({"url": "All corporate routes; local routes retain studio/service-aware actions", "position": position,
                 "label": "Find a Location", "destination": "/locations", "source": "src/components/layout/Header.tsx; src/lib/location-booking.ts"})
csv_file("corporate-national-cta-inventory.csv", ctas)

http_rows = [{"url": row["url"], "status": row["status"], "canonical": row.get("canonical", ""),
              "xRobotsTag": row.get("xRobotsTag", ""), "schemaTypes": "; ".join(row.get("schemaTypes", {})),
              "redirect": row.get("location", ""), "result": row.get("expected", "passed")}
             for row in raw["results"]]
csv_file("corporate-raw-html-verification.csv", http_rows)

tracked = subprocess.check_output(["git", "diff", "--name-only"], text=True).splitlines()
untracked = subprocess.check_output(["git", "ls-files", "--others", "--exclude-standard", "src", "scripts", "docs", ".agents/memory"], text=True).splitlines()
files = sorted(set(tracked + untracked))
csv_file("corporate-modified-files.csv", [{"file": name} for name in files])

remaining = []
for name in ["src/lib/location-booking.ts", "src/components/booking/BookingWidget.tsx"]:
    for line, text in enumerate(Path(name).read_text().splitlines(), 1):
        if "11417" in text:
            remaining.append({"file": name, "line": line, "reference": text.strip(),
                              "reason": "Explicit rejection guard; not a destination or fallback"})
csv_file("corporate-generic-booking-guards.csv", remaining)

overrides = []
for city, slugs in {"bentonville": ["cryo-slimming", "cryo-toning", "cryo-soothe"],
                   "highlands-ranch": ["cryo-slimming", "cryo-toning", "cryo-soothe"],
                   "parker": ["cryo-toning"], "rogers": ["cryo-slimming", "cryo-toning", "cryo-soothe"],
                   "metairie": ["oxygen-bar"], "riverton": ["oxygen-bar"]}.items():
    for slug in slugs:
        row = next(r for r in after["results"] if r.get("service") == slug and f"/{city}/" in r["url"] and r["locale"] == "en")
        business = next(s for s in row["jsonld"] if "LocalBusiness" in s.get("@type", []))
        overrides.append({"location": row["location"], "service": slug, "mode": "Contact only" if slug == "oxygen-bar" else "Consultation required",
                          "telephone": business["telephone"], "url": row["url"]})
csv_file("corporate-service-scheduling.csv", overrides)

schema_types = sorted({kind for row in raw["results"] for kind in row.get("schemaTypes", {})})
summary = {"rawHtmlPages": raw["pagesChecked"], "httpChecksIncludingRedirectsAndPilot": len(raw["results"]),
           "httpStatuses": dict(collections.Counter(row["status"] for row in raw["results"])),
           "sourceTemplates": len(after["results"]), "frequencySections": sum(len(row["frequencies"]) for row in after["results"]),
           "testsPassed": 98, "preexistingFailures": 6, "skipped": 3, "newTestsPassed": 9,
           "sitemapUrls": 340, "modifiedFiles": len(files), "genericBookingDestinations": 0,
           "genericBookingRejectionGuards": len(remaining), "schemaTypesObserved": schema_types,
           "payhipActivePages": raw["payhip"], "publication": "Not authorized; workspace only"}
(ROOT / "corporate-verification-summary.json").write_text(json.dumps(summary, indent=2))

downloads = []
for filename, label in [
    ("corporate-national-cta-inventory.csv", "All updated national CTAs"),
    ("corporate-service-scheduling.csv", "All 12 service scheduling overrides"),
    ("corporate-raw-html-verification.csv", "Raw HTML, indexing and redirect results"),
    ("corporate-modified-files.csv", "Every modified source/document/test file"),
    ("corporate-generic-booking-guards.csv", "Remaining prohibited-ID rejection guards"),
    ("corporate-verification-summary.json", "Machine-readable final summary"),
    ("corporate-production-build.log", "Final isolated production build"),
    ("corporate-final-tests.log", "Final 107-test regression run"),
    ("prechange-test-baseline.log", "Unchanged-code reproduction of six older failures"),
    ("corporate-http.log", "Initial-response inspection log"),
]:
    content = base64.b64encode((ROOT / filename).read_bytes()).decode()
    downloads.append(f'<li><a download="{esc(filename)}" href="data:application/octet-stream;base64,{content}">{esc(label)}</a></li>')

notes = Path("docs/corporate-approved-location-corrections.md").read_text()
report = f"""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Zivel — Final corporate-approved corrections</title>
<style>
body{{margin:0;background:#f5f5f2;color:#202020;font:16px/1.6 system-ui,sans-serif}}main{{max-width:1160px;margin:auto;padding:40px 24px 80px}}
header{{background:#111;color:white;padding:28px;border-top:5px solid #d4af37}}h1{{font-size:30px;line-height:1.25}}h2{{margin-top:36px}}
section{{background:white;padding:24px;margin:22px 0;border:1px solid #ddd}}.notice{{border-left:5px solid #d4af37;padding:16px;background:#fff5d1}}
table{{border-collapse:collapse;width:100%;font-size:13px}}th,td{{border-bottom:1px solid #ddd;text-align:left;padding:10px;vertical-align:top;overflow-wrap:anywhere}}
th{{background:#eee}}.scroll{{overflow:auto}}a{{color:#684b00}}code{{overflow-wrap:anywhere}}pre.notes{{white-space:pre-wrap;font:15px/1.7 system-ui,sans-serif}}
.stats{{display:flex;gap:24px;flex-wrap:wrap}}.stats b{{font-size:26px;display:block}}li{{margin:8px 0}}
</style><main><header><p>Corporate review · Workspace implementation only</p><h1>Zivel — Final corporate-approved corrections</h1>
<p>Scoped follow-up to the location audit. No push, merge, deployment or publication. No transactions or lead submissions.</p></header>
<p class="notice"><strong>Action required:</strong> review the implementation and decide the future of the still-active Spanish Belmont Payhip card. Deferred exceptions were preserved.</p>
<section><h2>1. Completed changes</h2><ul>
<li>All ten national service pages: hero, middle and final CTAs now say <strong>Find a Location</strong> and go directly to /locations. Removed duplicate hero location buttons and old scroll-to-booking behavior.</li>
<li>Homepage, services index and corporate desktop/mobile header booking follow the same location-selection flow. Correct local booking remains location-specific.</li>
<li>Ten premium consultation requirements and two Oxygen Bar contact-scheduling cases use the correct studio phone, including the header and shared sticky mobile bar.</li>
<li>Existing local-service LocalBusiness, FAQPage and BreadcrumbList are now actual JSON-LD in the initial server HTML. Existing raw schemas use safe serialization without new facts or duplicate injection.</li></ul>
<div class="stats"><span><b>{raw["pagesChecked"]}</b>HTML pages passed</span><span><b>{len(after["results"])}</b>source templates compared</span>
<span><b>98</b>regression tests passed</span><span><b>0</b>generic booking destinations</span></div></section>
<section><h2>2. National CTA inventory</h2><p>The English and Spanish URLs below identify the updated controls. These are URL inventories, not a claim the workspace changes are live. Corporate footer Find a Location was already correct from the prior approval. No separate national sticky booking CTA exists.</p>
{table(ctas,[("url","URL / scope"),("position","Control"),("label","Label"),("destination","Destination")])}</section>
<section><h2>3. Service scheduling</h2><p>Each consultation case shows Consultation Required, Contact Location for Scheduling and the correct phone. Metairie/Riverton Oxygen Bar have contact scheduling, not a consultation requirement. Spanish equivalents are translated. General studio booking, services, prices, purchases and financing remain.</p>
{table(overrides,[("location","Studio"),("service","Service"),("mode","Scheduling"),("telephone","Telephone")])}</section>
<section><h2>4. Generic booking removed and safe fallbacks</h2><p>Removed ten national default IDs, three homepage destinations, the services-index destination and the corporate-header generic fallback. The widget no longer invents a default ID. Missing local IDs use an existing telephone or location-page fallback. Three remaining executable references reject the prohibited ID:</p>
{table(remaining,[("file","Source"),("line","Line"),("reference","Guard"),("reason","Why retained")])}</section>
<section><h2>5. Server-rendered structured data</h2><p>Moved the three local-service JSON-LD objects out of next/script and into normal server-rendered script tags. Existing Organization, WebSite, Service, article/research and author objects were retained and safely serialized. Observed top-level types: {esc(", ".join(schema_types))}.</p>
<p>No standalone BlogPosting was present in the inspected templates; no new type or author was invented. Existing author objects remained nested within their article schema. No inspected existing schema required a larger architectural migration. All decoded non-FAQ schema values matched the source baseline; restricted-service FAQs changed only for approved scheduling instructions.</p>
<p>Raw-response parsing confirmed valid JSON, no repeated JSON-LD IDs/types, expected studio identity, phone/address/hours and unchanged canonical/indexing directives. Existing closed days remain 00:00–00:00. This checks syntax, authoritative values and delivery, not Google rich-result eligibility certification.</p></section>
<section><h2>6. Payhip — corporate decision required</h2><p><code>https://payhip.com/ZIVEL</code></p><ul>
<li>Only literal application source: <code>src/content/locations/belmont-north-carolina.ts</code>, rendered by the shared location main-page link-card section.</li>
<li>Card: <strong>Gift Cards &amp; Products</strong>; description: “Give the gift of wellness — for any occasion.”; button: <strong>Buy Now</strong>.</li>
<li>English Belmont main page redirects externally, so its source card is dormant on that normal navigation route.</li>
<li><strong>Active served page:</strong> https://www.zivel.com/es/locations/north-carolina/belmont. It returns 200 and still includes Payhip. It is accessible by direct URL despite noindex; normal English navigation points to the external Belmont site instead.</li>
<li>The link was introduced on 2026-03-18 in a change described as adding service and gift-card sections. This documents apparent gift-card/products intent, not current ownership or product availability.</li>
<li>No other customer page in the existing full-site inventory contained it. The scoped initial-HTML check reconfirmed its Spanish-page exposure. Earlier automated HTTP 403 prevents independent verification of the storefront catalog.</li>
<li>No link, card or Belmont configuration was changed. Corporate should confirm whether to retain or separately authorize removal/replacement.</li></ul></section>
<section><h2>7. Tests and build</h2><ul>
<li>Final clean isolated production build passed on Node 22.23.5 / Next.js 15.5.22: compilation, type validation, lint and 695 generated static pages. Existing warnings remain. No active preview cache was used.</li>
<li>{len(raw["results"])} scoped HTTP checks: {raw["pagesChecked"]} HTTP 200 pages, four unchanged expected permanent redirects, one expected held-pilot HTTP 404. Zero unexpected results. Robots and the 340-entry sitemap were preserved.</li>
<li>All nine new tests passed. Final regression run: <strong>98 passed, six pre-existing failures, three skipped</strong>. The six failure names match the earlier untouched-code reproduction exactly.</li>
<li>Older failures concern obsolete holiday-heading/breadcrumb/contact-selector assumptions and two legacy CSS loaders. No customer content was changed to satisfy them.</li>
<li>Compared 548 source-rendered local documents across both locales, preserving all 370 service-frequency outputs, canonical metadata, non-FAQ schema, existing purchase/financing destinations and prices surrounding purchase links.</li>
<li>Desktop Bentonville consultation page and mobile Spanish Metairie Oxygen Bar page rendered without runtime errors. Header and sticky-bar links were tested for both languages; scroll visibility and real phone/financing interactions were not exercised.</li>
<li>Database-backed editor content was not configured in the isolated build. Source-published blog pages were included. No bookings, purchases, financing applications, OTP or lead submissions were attempted.</li></ul></section>
<section><h2>8. Preserved decisions and deferred work</h2><ul>
<li>Current corporate hours retained: Buckhead Tuesday/Thursday 8am–7pm; Fieldhouse Wednesday/Friday 10am–2pm; Murfreesboro Monday–Friday 10am–5:30pm and closed weekends. No hours were changed in this phase.</li>
<li>Belmont disabled package 645548 acknowledged/deferred; external redirect and operating configuration untouched. Cool Springs configuration and Oxygen Bar unchanged. Brecksville untouched. Owner-reported Google booking corrections retained.</li>
<li>Cherry popup, eligibility destination, financing buttons/terms, configuration and mobile offset behavior preserved. Automated 403 was not treated as a customer failure.</li>
<li>Franchise redirect, forms and calendar left alone. A separate deferred franchise initiative was recorded in docs/website-optimization-plan.md, covering SEO/GEO/AEO, recruitment conversion, inquiries and appointment scheduling.</li>
<li>Founder frequency guidance, claims, prices, memberships, offers, Buckhead pilot files/release status, Belmont/Palm Coast external redirects, Spanish/ad indexing, forms, OTP, corporate memberships retirement and robots preserved.</li></ul></section>
<section><h2>9. Service-aware directory — audit only</h2><p>The directory currently browses by state. Homepage search supports ZIP-distance and city/state/name matching, not service filtering. Existing service arrays supply the necessary availability data, but the search props would need service slugs. A small-to-moderate separate enhancement would add a client-side filter, define coming-soon/external-studio behavior and include accessibility/regression checks. No filter or indexable query-string page was built.</p></section>
<section><h2>10. Every modified file</h2>{table([{"file": f} for f in files],[("file","Workspace source / test / documentation")])}</section>
<section><h2>11. Evidence downloads</h2><ul>{''.join(downloads)}</ul></section>
<section><h2>12. Detailed implementation notes</h2><pre class="notes">{esc(notes)}</pre></section>
</main></html>"""
(ROOT / "corporate-approved-corrections-report.html").write_text(report)
print(json.dumps(summary, indent=2))
