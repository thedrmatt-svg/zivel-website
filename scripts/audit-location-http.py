"""Execution location: Replit Workspace Shell; GET-only isolated build audit."""
import csv
import json
import re
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit

ROOT = Path("generated-artifacts/location-accuracy")
ORIGIN = "http://localhost:5100"
SITE = "https://www.zivel.com"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


opener = urllib.request.build_opener(NoRedirect)


def request(path):
    req = urllib.request.Request(ORIGIN + path, headers={"User-Agent": "ZivelWorkspaceAudit/1.0"})
    try:
        response = opener.open(req, timeout=60)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        return response.status, dict(response.headers), response.read().decode("utf-8", errors="replace")


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links, self.anchor, self.hidden = [], None, 0
        self.robots, self.canonicals, self.jsonld, self.script = [], [], [], None
        self.visible = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ("script", "style"):
            self.hidden += 1
        if tag == "script" and attrs.get("type") == "application/ld+json":
            self.script = []
        if tag == "a":
            self.anchor = {"href": attrs.get("href", ""), "text": []}
        if tag == "meta" and attrs.get("name", "").lower() in ("robots", "googlebot"):
            self.robots.append({"name": attrs["name"], "content": attrs.get("content", "")})
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href"))

    def handle_data(self, text):
        if self.anchor is not None:
            self.anchor["text"].append(text)
        if self.script is not None:
            self.script.append(text)
        if not self.hidden:
            self.visible.append(text)

    def handle_endtag(self, tag):
        if tag == "a" and self.anchor is not None:
            self.links.append({"href": self.anchor["href"], "text": re.sub(r"\s+", " ", "".join(self.anchor["text"])).strip()})
            self.anchor = None
        if tag == "script" and self.script is not None:
            try:
                self.jsonld.append(json.loads("".join(self.script)))
            except ValueError:
                self.jsonld.append({"parseError": True})
            self.script = None
        if tag in ("script", "style"):
            self.hidden = max(0, self.hidden - 1)


def main():
    for attempt in range(40):
        try:
            status, _, sitemap = request("/sitemap.xml")
            if status == 200:
                break
        except OSError:
            pass
        time.sleep(1)
    else:
        raise RuntimeError("Isolated production server did not become ready")
    ROOT.joinpath("sitemap-after.xml").write_text(sitemap)
    sitemap_urls = [node.text for node in ET.fromstring(sitemap).findall("{*}url/{*}loc")]
    assert SITE + "/memberships" not in sitemap_urls
    paths = dict.fromkeys(urlsplit(url).path or "/" for url in sitemap_urls)
    source = json.loads(ROOT.joinpath("source-after.json").read_text())
    paths.update(dict.fromkeys(urlsplit(row["url"]).path for row in source["results"]))
    for page in Path("src/app/ads").rglob("page.tsx"):
        if not any(part.startswith("_") for part in page.parts):
            paths["/" + str(page.parent.relative_to("src/app"))] = None
    paths.update(dict.fromkeys([
        "/memberships", "/es/memberships", "/es", "/es/services", "/es/locations",
        "/es/about", "/es/contact", "/es/pathways", "/es/science", "/es/research",
        "/es/blog", "/es/privacy-policy", "/es/terms-and-conditions",
        "/locations/arkansas/fayetteville/cryo-toning?route=old",
        "/locations/georgia/buckhead/offers/red-light-therapy",
    ]))
    results, links, issues = [], [], []
    destinations = {row["destination"]: row for row in json.loads(ROOT.joinpath("destination-results.json").read_text())}
    location_data = json.loads(ROOT.joinpath("locations-before.json").read_text())
    location_paths = {f"/locations/{row['stateSlug']}/{row['citySlug']}": row for row in location_data}
    for path in paths:
        status, headers, html = request(path)
        if status in (502, 503, 504):
            raise RuntimeError(f"Server unavailable; stopped at {path}: {status}")
        page = Page()
        page.feed(html)
        xrobots = next((value for key, value in headers.items() if key.lower() == "x-robots-tag"), "")
        redirect = next((value for key, value in headers.items() if key.lower() == "location"), "")
        row = {"url": SITE + path, "status": status, "redirect": redirect,
               "robots": page.robots, "xRobotsTag": xrobots, "canonicals": page.canonicals,
               "jsonldCount": len(page.jsonld)}
        results.append(row)
        expected_404 = path == "/locations/georgia/buckhead/offers/red-light-therapy"
        if status != (404 if expected_404 else 200) and not (status == 308 and (
            path in ("/memberships", "/es/memberships") or
            (path == "/ads/american-top-team-sandy-springs" and redirect == "/ads/buckhead/fighter") or
            (path == "/ads/american-top-team-sandy-springs-thank-you" and redirect == "/ads/buckhead/fighter/thank-you") or
            path in ("/locations/north-carolina/belmont", "/locations/florida/palm-coast"))):
            issues.append(row)
        if any(schema.get("parseError") for schema in page.jsonld if isinstance(schema, dict)):
            issues.append({"url": SITE + path, "issue": "Unparseable JSON-LD"})
        local_path = re.sub(r"^/es(?=/)", "", path)
        location = next((loc for base, loc in location_paths.items() if local_path == base or local_path.startswith(base + "/")), None)
        for anchor in page.links:
            href, text = anchor["href"], anchor["text"]
            if not (re.search(r"book|schedul|consult|buy|purchase|enroll|join|gift|membership|pricing", text, re.I) or
                    re.search(r"book-appointment|/JoinUs/|/memberships|/pricing|/book(?:[/?#]|$)|pay\.withcherry|payhip", href, re.I)):
                continue
            resolved = urljoin(SITE + path, href)
            target = destinations.get(resolved, {})
            is_local = urlsplit(resolved).hostname == "www.zivel.com"
            store_id = re.search(r"/JoinUs/(\d+)/", resolved, re.I)
            booking_id = re.search(r"[?&]set_location=(\d+)", resolved)
            verification = "Internal target; see route results" if is_local else "Manual review required"
            if target.get("selectedLocation"):
                verification = "Provider-selected location: " + target["selectedLocation"]
            elif target.get("product"):
                verification = "Provider product: " + target["product"][0]
            if "Package%20disabled" in target.get("finalDestination", ""):
                verification = "FAIL: provider reports disabled package despite HTTP 200"
            elif target.get("httpStatus") == 403:
                verification = "HTTP 403 to automated check; requires manual browser verification"
            links.append({
                "sourcePageUrl": SITE + path, "location": location["name"] if location else "Corporate / campaign",
                "serviceOrProduct": path.rsplit("/", 1)[-1] or "Home",
                "linkText": text, "originalDestination": href,
                "finalDestination": target.get("finalDestination", resolved if is_local else ""),
                "httpStatus": target.get("httpStatus", ""), "bookingId": booking_id[1] if booking_id else "",
                "purchaseId": store_id[1] if store_id else "", "destinationLocationVerification": verification,
                "correctedDestination": "", "verificationStatus": "GET-only; no transaction submitted",
                "manualReviewRequirements": target.get("limitation", "") if not is_local else "",
            })
        if path in ("/locations/louisiana/metairie", "/locations/louisiana/metairie/cryotherapy", "/locations/kentucky/newport/pricing", "/locations"):
            ROOT.joinpath("rendered-" + path.strip("/").replace("/", "-") + ".html").write_text(html)
        print(status, path, flush=True)
    by_path = {urlsplit(row["url"]).path: row for row in results}
    for link in links:
        resolved = urljoin(link["sourcePageUrl"], link["originalDestination"])
        if urlsplit(resolved).hostname == "www.zivel.com":
            target = by_path.get(urlsplit(resolved).path)
            if target:
                link["httpStatus"] = target["status"]
                if target["redirect"]:
                    link["finalDestination"] = urljoin(resolved, target["redirect"])
            if urlsplit(resolved).path in ("/memberships", "/es/memberships"):
                issues.append({"url": link["sourcePageUrl"], "issue": "Retired membership link still rendered"})
    ROOT.joinpath("http-results.json").write_text(json.dumps({"results": results, "issues": issues, "sitemapCount": len(sitemap_urls)}, indent=2))
    ROOT.joinpath("rendered-link-inventory.json").write_text(json.dumps(links, indent=2))
    with ROOT.joinpath("booking-purchase-links.csv").open("w", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(links[0]))
        writer.writeheader()
        writer.writerows(links)
    status, headers, robots = request("/robots.txt")
    ROOT.joinpath("robots-after.txt").write_text(robots)
    assert status == 200 and "/_next/" not in robots and "Disallow: /api/" in robots
    assert "Sitemap: https://www.zivel.com/sitemap.xml" in robots
    assert any(key.lower() == "content-type" and value.startswith("text/plain") for key, value in headers.items())
    assert by_path["/memberships"]["status"] == 308
    assert by_path["/es/memberships"]["status"] == 308
    assert urlsplit(urljoin(ORIGIN, by_path["/memberships"]["redirect"])).path == "/locations"
    assert by_path["/locations"]["status"] == 200
    assert by_path["/locations"]["canonicals"] == [SITE + "/locations"]
    print(json.dumps({"httpPages": len(results), "linkOccurrences": len(links), "sitemapCount": len(sitemap_urls), "issues": issues}, indent=2))
    if issues:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
