"""Workspace Shell: python scripts/audit-indexing.py --origin http://127.0.0.1:5100

Read-only production-server inventory. Never follows external redirects, submits
forms, invokes server actions, or changes page-specific indexing controls.
"""
import argparse
import csv
import html
from html.parser import HTMLParser
import json
from pathlib import Path
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET


class PageHead(HTMLParser):
    def __init__(self):
        super().__init__()
        self.meta = {}
        self.canonicals = []
        self.assets = []
        self.alternates = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        name = attrs.get("name", "").lower()
        if tag == "meta" and name in ("robots", "googlebot", "bingbot"):
            self.meta.setdefault(name, []).append(attrs.get("content", ""))
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href", ""))
        if tag == "link" and attrs.get("rel") == "alternate":
            self.alternates.append({
                "language": attrs.get("hreflang"), "href": attrs.get("href"),
            })
        if tag in ("link", "script", "img"):
            self.assets.append(attrs.get("src") or attrs.get("href", ""))


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--origin", required=True)
    parser.add_argument("--output", default="generated-artifacts/indexing-verification")
    parser.add_argument("--mode", choices=("production", "development"), default="production")
    parser.add_argument("--full", action="store_true")
    args = parser.parse_args()
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    opener = urllib.request.build_opener(NoRedirect)
    results = []
    documents = {}

    def read(path, group, agent="Googlebot"):
        started = time.monotonic()
        request = urllib.request.Request(args.origin.rstrip("/") + path, headers={
            "User-Agent": agent,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        })
        try:
            response = opener.open(request, timeout=75)
        except urllib.error.HTTPError as error:
            response = error
        body = response.read().decode("utf-8", "replace")
        if response.status in (502, 503, 504):
            raise RuntimeError("Stopped on infrastructure failure: " + path)
        head = PageHead()
        if "text/html" in response.headers.get("Content-Type", ""):
            head.feed(body)
        row = {
            "path": path, "group": group, "agent": agent,
            "status": response.status,
            "contentType": response.headers.get("Content-Type"),
            "xRobotsTag": " | ".join(response.headers.get_all("X-Robots-Tag", [])) or None,
            "robotsMeta": " | ".join(head.meta.get("robots", [])) or None,
            "googlebotMeta": " | ".join(head.meta.get("googlebot", [])) or None,
            "canonical": head.canonicals,
            "redirect": response.headers.get("Location"),
            "alternates": head.alternates,
            "seconds": round(time.monotonic() - started, 3),
        }
        results.append(row)
        documents[path] = (row, head, body)
        print(json.dumps({key: row[key] for key in ("path", "group", "status", "xRobotsTag", "robotsMeta")}), flush=True)
        return row, head, body

    robot_row, _, robots = read("/robots.txt", "robots")
    (output / f"{args.mode}-robots.txt").write_text(robots)
    _, _, sitemap = read("/sitemap.xml", "sitemap")
    (output / f"{args.mode}-sitemap.xml").write_text(sitemap)
    root = ET.fromstring(sitemap)
    urls = [item.text for item in root.findall("{http://www.sitemaps.org/schemas/sitemap/0.9}url/{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
    sitemap_paths = {urllib.parse.urlsplit(url).path or "/" for url in urls}

    public = sorted(sitemap_paths) if args.full else [
        "/", "/services/red-light-therapy", "/locations/georgia/buckhead",
        "/locations/georgia/buckhead/red-light-therapy",
        "/locations/colorado/parker/pricing", "/contact", "/blog",
    ]
    # Brecksville is exiting the brand. Respect the standing no-targeted-tests
    # instruction and explicitly exclude it from pass/fail counts.
    skipped = [path for path in public if "/brecksville" in path]
    public = [path for path in public if path not in skipped]
    for path in public:
        read(path, "sitemap-public")

    # Every Spanish mirror of the sitemap is enumerated. HTTP probes cover each
    # route family; the /es/:path* header covers all actual Spanish responses.
    spanish = ["/es" if path == "/" else "/es" + path for path in sorted(sitemap_paths)]
    (output / "spanish-url-inventory.txt").write_text("\n".join("https://www.zivel.com" + path for path in spanish) + "\n")
    for path in [
        "/es", "/es/services", "/es/services/red-light-therapy",
        "/es/locations", "/es/locations/georgia", "/es/locations/georgia/buckhead",
        "/es/locations/georgia/buckhead/red-light-therapy",
        "/es/locations/colorado/parker/pricing", "/es/locations/georgia/buckhead/pathways",
        "/es/blog", "/es/about", "/es/franchise", "/es/press",
        "/es/research", "/es/science", "/es/pathways", "/es/contact",
        "/es/privacy-policy", "/es/terms-and-conditions", "/es/memberships",
    ]:
        read(path, "spanish")
    # Add content-detail examples from their real, current sitemap slugs.
    for prefix in ("/blog/", "/science/", "/research/", "/pathways/"):
        match = next((path for path in public if path.startswith(prefix)), None)
        if match:
            read("/es" + match, "spanish-detail")
    for marker in ("/blog/",):
        match = next((path for path in public if path.startswith("/locations/") and marker in path), None)
        if match:
            read("/es" + match, "spanish-local-blog")
            read("/es" + match.split(marker)[0] + "/blog", "spanish-local-blog")

    exact = set()
    for file in Path("src/app").rglob("page.tsx"):
        route = "/" + str(file.parent.relative_to("src/app"))
        if "[" not in route and (
            route.startswith("/ads/") or route.startswith("/mock")
            or route.startswith("/admin/") or route == "/riverton-google-thank-you"
        ):
            exact.add(route)
    exact.update([
        "/admin/sign-in", "/admin/sign-up",
        "/sunsetchiro", "/sunsetchiro/thank-you",
        "/es/sunsetchiro", "/es/sunsetchiro/thank-you",
        "/api/blog-editor",
        "/locations/georgia/buckhead/offers/red-light-therapy",
        "/es/locations/georgia/buckhead/offers/red-light-therapy",
        "/locations/louisiana/metairie/offers/red-light-therapy",
        "/locations/georgia/buckhead/offers/red-light-therapy/test-campaign",
        "/riverton-ads", "/riverton-google",
    ])
    for path in sorted(exact):
        read(path, "restricted-or-special")

    for path in [
        "/?route=contact", "/?route=", "/?route=%20",
        "/?route=&route=contact", "/?Route=contact",
        "/locations/georgia/buckhead?route=old",
        "/locations/georgia/buckhead?utm_source=indexing-audit",
        "/es/about?route=old", "/ads/riverton?route=old",
        "/mock?route=old",
    ]:
        read(path, "query-variant")

    ads = [
        "/ads/buckhead/fighter",
        "/ads/coral-gables/rillion-gracie",
        "/ads/coral-gables/beautiful-violence",
        "/ads/riverton", "/ads/riverton-google",
        "/ads/fanx", "/ads/real-salt-lake",
        "/ads/salt-lake-bees", "/ads/utah-royals",
    ]
    for agent in ("AdsBot-Google", "AdsBot-Google-Mobile", "facebookexternalhit/1.1"):
        for path in ads:
            read(path, "advertising-review", agent)

    # Check actual production-generated render dependencies without executing JS.
    # Discover fonts from both HTML preload tags and emitted CSS.
    if "/" in documents:
        import re
        assets = documents["/"][1].assets
        css_bodies = []
        for suffix in (".js", ".css", ".woff2"):
            match = next((value for value in assets if value.startswith("/_next/") and suffix in value), None)
            if match:
                _, _, content = read(match, "render-resource")
                if suffix == ".css":
                    css_bodies.append((match, content))
        if not any(".woff2" in value for value in assets):
            for css_path, content in css_bodies:
                font = re.search(r"url\([\"']?([^)'\"\s]+\.woff2)", content)
                if font:
                    read(urllib.parse.urljoin(css_path, font.group(1)), "render-resource")
                    break
        read("/_next/image?url=%2Fimages%2Fhome%2Fservice-redlight.jpg&w=640&q=75", "render-resource")

    for row in results:
        row["inSitemap"] = row["path"] in sitemap_paths
        row["effectiveNoindex"] = any("noindex" in (row.get(key) or "").lower()
                                      for key in ("xRobotsTag", "robotsMeta", "googlebotMeta"))
    conflicts = [{
        "path": row["path"], "problem": "Sitemap entry returns noindex",
    } for row in results if row["inSitemap"] and row["effectiveNoindex"]]
    sitemap_non_200 = [row for row in results if row["group"] == "sitemap-public" and row["status"] != 200]
    sitemap_nonself_canonical = [row for row in results if row["group"] == "sitemap-public"
                                and row["status"] == 200 and row["canonical"]
                                and row["canonical"] != ["https://www.zivel.com" + row["path"]]
                                and not (row["path"] == "/" and row["canonical"] == ["https://www.zivel.com"])]
    summary = {
        "mode": args.mode, "origin": args.origin,
        "sitemapURLs": len(urls), "uniqueSitemapURLs": len(set(urls)),
        "spanishURLsEnumerated": len(spanish), "httpRequests": len(results),
        "robotsStatus": robot_row["status"], "robotsContentType": robot_row["contentType"],
        "sitemapNoindexConflicts": conflicts, "sitemapNon200": sitemap_non_200,
        "sitemapNonSelfCanonical": sitemap_nonself_canonical,
        "advertisingReviewFailures": [row for row in results
                                      if row["group"] == "advertising-review" and row["status"] != 200],
        "skippedBrecksville": skipped,
    }
    (output / f"{args.mode}-inventory.json").write_text(json.dumps({
        "summary": summary, "results": results, "sitemapURLs": urls,
    }, indent=2))
    fields = ["path", "group", "agent", "status", "contentType", "xRobotsTag",
              "robotsMeta", "googlebotMeta", "canonical", "redirect", "inSitemap", "effectiveNoindex"]
    with (output / f"{args.mode}-inventory.csv").open("w", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        for row in results:
            writer.writerow({**row, "canonical": " | ".join(row["canonical"])})
    (output / f"{args.mode}-summary.json").write_text(json.dumps(summary, indent=2))
    print("SUMMARY\n" + json.dumps(summary, indent=2), flush=True)


if __name__ == "__main__":
    main()
