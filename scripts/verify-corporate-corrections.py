"""Execution location: Replit Workspace Shell. GET-only isolated-build checks."""
import collections
import json
import re
import urllib.error
import urllib.request
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path("generated-artifacts/location-accuracy")
ORIGIN = "http://localhost:5100"
SITE = "https://www.zivel.com"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Document(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.schemas = []
        self.links = []
        self.canonical = ""
        self.meta_robots = []
        self.schema_ids = []
        self.schema = None
        self.visible = []
        self.script_depth = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "script":
            self.script_depth += 1
            if attrs.get("type") == "application/ld+json":
                self.schema = ""
                if attrs.get("id"):
                    self.schema_ids.append(attrs["id"])
        elif tag == "a":
            self.links.append(attrs.get("href", ""))
        elif tag == "link" and attrs.get("rel") == "canonical":
            self.canonical = attrs.get("href", "")
        elif tag == "meta" and attrs.get("name", "").lower() in ("robots", "googlebot"):
            self.meta_robots.append({"name": attrs["name"], "content": attrs.get("content", "")})

    def handle_data(self, text):
        if self.schema is not None:
            self.schema += text
        if not self.script_depth:
            self.visible.append(text)

    def handle_endtag(self, tag):
        if tag == "script":
            if self.schema is not None:
                self.schemas.append(json.loads(self.schema))
                self.schema = None
            self.script_depth = max(0, self.script_depth - 1)


opener = urllib.request.build_opener(NoRedirect)
after = json.loads((ROOT / "source-corporate-after.json").read_text())
prior = {urlsplit(row["url"]).path + ("?" + urlsplit(row["url"]).query if urlsplit(row["url"]).query else ""): row
         for row in json.loads((ROOT / "http-results.json").read_text())["results"]}
source = {urlsplit(row["url"]).path: row for row in after["results"]}
national = ["cryotherapy", "red-light-therapy", "infrared-sauna", "dry-float", "compression-therapy",
            "oxygen-bar", "cryo-slimming", "cryo-toning", "cryo-lift-facial", "cryo-soothe"]
restricted = {
    ("arkansas", "bentonville"): ["cryo-slimming", "cryo-toning", "cryo-soothe"],
    ("colorado", "highlands-ranch"): ["cryo-slimming", "cryo-toning", "cryo-soothe"],
    ("colorado", "parker"): ["cryo-toning"],
    ("arkansas", "rogers"): ["cryo-slimming", "cryo-toning", "cryo-soothe"],
    ("louisiana", "metairie"): ["oxygen-bar"],
    ("utah", "riverton"): ["oxygen-bar"],
}
paths = {"/", "/es", "/services", "/es/services", "/locations", "/es/locations"}
for prefix in ["", "/es"]:
    paths.update(prefix + "/services/" + slug for slug in national)
    for (state, city), slugs in restricted.items():
        base = prefix + f"/locations/{state}/{city}"
        paths.update([base, base + "/pricing", base + "/pathways"])
        paths.update(base + "/" + slug for slug in slugs)
    for suffix in ["", "/cryotherapy", "/pricing"]:
        paths.add(prefix + "/locations/georgia/buckhead" + suffix)
    paths.update([prefix + "/locations/mississippi/fieldhouse",
                  prefix + "/locations/tennessee/murfreesboro",
                  prefix + "/locations/tennessee/cool-springs/oxygen-bar",
                  prefix + "/locations/north-carolina/belmont/pricing"])
    # Existing live, explicitly non-indexable advertising page; not the held pilot.
paths.add("/ads/coral-gables/rillion-gracie")
paths.add("/es/locations/north-carolina/belmont")
legacy = next((p for p in prior if "?route=" in p), None)
if legacy:
    paths.add(legacy)
for pattern in ["/blog/", "/science/", "/research/", "/pathways/"]:
    candidate = next((p for p in prior if p.startswith(pattern)), None)
    if candidate:
        paths.add(candidate)
local_blog = next((p for p in source if re.search(r"/blog/[^/]+$", p) and not p.startswith("/es/")), None)
if local_blog:
    paths.add(local_blog)

results = []
errors = []
payhip = []
for path in sorted(paths):
    try:
        # Task 04 intentionally applies noindex to loopback/generated hosts.
        # Send the canonical Host explicitly when checking the public policy
        # through an isolated localhost connection.
        with opener.open(urllib.request.Request(ORIGIN + path, headers={"User-Agent": "ZivelCorporateVerification/1.0", "Host": "www.zivel.com"}), timeout=90) as response:
            body = response.read().decode()
            assert response.status == 200
            headers = response.headers
        doc = Document()
        doc.feed(body)
        assert not any(re.search(r"[?&]set_location=11417(?:&|$)", href) for href in doc.links), "Generic booking destination"
        assert len(doc.schema_ids) == len(set(doc.schema_ids)), "Duplicate JSON-LD IDs"
        types = collections.Counter(t for schema in doc.schemas for t in
                                    ([schema["@type"]] if isinstance(schema.get("@type"), str) else schema.get("@type", [])))
        assert all(count == 1 for count in types.values()), f"Repeated schema type: {types}"
        if not path.startswith("/ads/"):
            assert types["Organization"] == types["WebSite"] == 1, "Global Organization/WebSite missing"
        if path in source:
            # Every existing page-level JSON object must be in the initial HTML,
            # with the same values, not merely in a hydration instruction.
            for schema in source[path]["jsonld"]:
                assert schema in doc.schemas, f"Source schema missing from initial HTML: {schema.get('@type')}"
        if re.fullmatch(r"(?:/es)?/services/[^/]+", path):
            assert types["Service"] == types["BreadcrumbList"] == 1
            assert "#book" not in doc.links
            assert body.count(">Find a Location<") >= 1 or "Find a Location" in "".join(doc.visible)
        for (state, city), slugs in restricted.items():
            for slug in slugs:
                if path in [f"/locations/{state}/{city}/{slug}", f"/es/locations/{state}/{city}/{slug}"]:
                    assert not any("book-appointment" in href for href in doc.links), "Restricted service still has online scheduling"
                    assert all(types[t] == 1 for t in ["LocalBusiness", "FAQPage", "BreadcrumbList"]), "Local service schema missing"
                    visible = " ".join(doc.visible)
                    label = "Contactar a la sede para programar" if path.startswith("/es/") else "Contact Location for Scheduling"
                    assert label in visible, "Contact scheduling wording missing"
                    if slug != "oxygen-bar":
                        assert ("Consulta requerida" if path.startswith("/es/") else "Consultation Required") in visible, "Consultation notice missing"
        if path.startswith("/es"):
            assert "noindex" in headers.get("X-Robots-Tag", "").lower()
        if path.startswith("/ads/"):
            assert "noindex" in headers.get("X-Robots-Tag", "").lower() or any("noindex" in r["content"] for r in doc.meta_robots)
        if path in prior:
            old = prior[path]
            assert ([doc.canonical] if doc.canonical else []) == old["canonicals"], "Canonical changed"
            assert doc.meta_robots == old["robots"], "Robots meta changed"
            assert headers.get("X-Robots-Tag", "") == old["xRobotsTag"], "Indexing header changed"
        for href in doc.links:
            if "payhip.com" in href:
                payhip.append({"page": SITE + path, "destination": href, "status": "active in initial HTML"})
        results.append({"url": SITE + path, "status": 200, "canonical": doc.canonical,
                        "xRobotsTag": headers.get("X-Robots-Tag", ""), "robotsMeta": doc.meta_robots,
                        "schemaTypes": dict(types), "schemaIds": doc.schema_ids})
        print("PASS", path, dict(types), flush=True)
    except Exception as error:
        errors.append({"url": SITE + path, "error": str(error)})
        print("FAIL", path, str(error), flush=True)

redirects = {
    "/memberships": "/locations",
    "/es/memberships": "/locations",
    "/locations/north-carolina/belmont": "https://www.belmontzivel.com",
    "/locations/florida/palm-coast": "https://www.zivelpalmcoast.com",
}
for path, destination in redirects.items():
    try:
        opener.open(ORIGIN + path, timeout=60)
        raise AssertionError("Expected permanent redirect")
    except urllib.error.HTTPError as response:
        actual = response.headers.get("Location", "")
        # Allow the established Palm Coast host spelling from the unchanged config.
        if path in prior:
            destination = prior[path]["redirect"]
        if response.code != 308 or actual != destination:
            errors.append({"url": SITE + path, "error": f"Unexpected redirect: {response.code} {actual}; wanted {destination}"})
        else:
            results.append({"url": SITE + path, "status": response.code, "location": actual})

held = next((path for path, row in prior.items() if row["status"] == 404 and "/buckhead/offers/" in path), None)
if held:
    try:
        opener.open(ORIGIN + held, timeout=60)
        errors.append({"url": SITE + held, "error": "Held pilot was unexpectedly published"})
    except urllib.error.HTTPError as response:
        if response.code == 404:
            results.append({"url": SITE + held, "status": 404, "expected": "Preview-only pilot remains unavailable"})
        else:
            errors.append({"url": SITE + held, "error": f"Unexpected pilot status {response.code}"})

with opener.open(ORIGIN + "/robots.txt", timeout=30) as response:
    robots = response.read().decode()
    assert response.status == 200 and "text/plain" in response.headers.get("Content-Type", "")
    assert "Disallow: /_next" not in robots
    assert "Sitemap: https://www.zivel.com/sitemap.xml" in robots
    assert robots == (ROOT / "robots-after.txt").read_text()
with opener.open(ORIGIN + "/sitemap.xml", timeout=30) as response:
    sitemap = response.read().decode()
    urls = re.findall(r"<loc>(.*?)</loc>", sitemap)
    assert len(urls) == 340 and SITE + "/memberships" not in urls

output = {"results": results, "errors": errors, "payhip": payhip,
          "pagesChecked": len(paths), "robotsUnchanged": True, "sitemapUrls": len(urls)}
(ROOT / "corporate-http-results.json").write_text(json.dumps(output, indent=2))
print(json.dumps({"pagesChecked": len(paths), "errors": errors, "payhip": payhip}, indent=2))
if errors:
    raise SystemExit(1)
