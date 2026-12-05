// Execution location: Replit Workspace Shell.
// Read-only source rendering; never submits forms or transactions.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { createLocationRenderer } = require("./lib/location-renderer.cjs");
const r = createLocationRenderer();
const { locations } = r.source("src/lib/data/locations");
const { getLocationBlogSlugs } = r.source("src/lib/data/locationBlog");
const output = "generated-artifacts/location-accuracy";
const phase = process.argv[2] ?? "after";
const site = "https://www.zivel.com";
const results = [], links = [], candidates = [], failures = [];
const digest = value => crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex");
const csv = (rows, columns) => [columns, ...rows.map(row => columns.map(c => row[c] ?? ""))]
  .map(row => row.map(cell => `"${String(typeof cell === "object" ? JSON.stringify(cell) : cell).replaceAll('"', '""')}"`).join(",")).join("\n") + "\n";

async function inspect(location, locale, kind, service) {
  const base = `/locations/${location.stateSlug}/${location.citySlug}`;
  const prefix = locale === "es" ? "/es" : "";
  const suffix = kind === "main" ? "" : kind === "service" ? `/${service}` : `/${kind}`;
  const url = site + prefix + base + suffix;
  const relative = "src/app/[locale]/locations/[state]/[city]/"
    + (kind === "main" ? "page" : kind === "service" ? "[service]/page" : kind.startsWith("blog/") ? "blog/[slug]/page" : `${kind}/page`);
  const params = { locale, state: location.stateSlug, city: location.citySlug, service, slug: kind.split("/")[1] };
  try {
    const doc = await r.render(relative, params);
    const metadata = await r.source(relative).generateMetadata?.({ params: Promise.resolve(params) });
    const jsonld = doc.querySelectorAll('script[type="application/ld+json"]').map(n => JSON.parse(n.innerHTML));
    const sections = doc.querySelectorAll("section");
    const frequencies = sections.filter(n => /How Often|Planning Future .* Sessions/.test(n.querySelector("h2")?.text ?? "")).map(n => n.text);
    results.push({
      url, location: location.name, locale, kind, service, source: relative + ".tsx",
      h1: doc.querySelector("h1")?.text, metadata, jsonld, frequencies,
      pricingDigest: kind === "pricing" ? digest(doc.querySelectorAll("a").filter(n => /clubready|withcherry/.test(n.getAttribute("href") ?? "")).map(n => [n.text, n.getAttribute("href")])) : undefined,
      htmlDigest: digest(doc.toString()),
    });
    for (const anchor of doc.querySelectorAll("a[href]")) {
      const href = anchor.getAttribute("href"), text = anchor.text.trim().replace(/\s+/g, " ");
      if (!/book|schedul|consult|buy|purchase|enroll|join|gift|membership|pricing/i.test(text)
        && !/book-appointment|\/JoinUs\/|\/memberships|\/pricing|\/book(?:[/?#]|$)|pay\.withcherry|payhip/i.test(href)) continue;
      let node = anchor.parentNode, context = "", offerText = "";
      for (let i = 0; node && i < 5; i++, node = node.parentNode) {
        const heading = node.querySelector?.("h2,h3,h4");
        if (heading) {
          context = heading.text.trim();
          offerText = node.text.trim().replace(/\s+/g, " ").slice(0, 1100);
          break;
        }
      }
      const absolute = new URL(href || url, url);
      const bookingId = absolute.searchParams.get("set_location");
      const purchaseId = absolute.pathname.match(/\/JoinUs\/(\d+)\//i)?.[1];
      const mismatch = bookingId && Number(bookingId) !== location.booking?.locationId;
      links.push({
        sourcePageUrl: url, location: location.name, serviceOrProduct: context || service || kind,
        linkText: text, sourceOfferText: offerText, originalDestination: href, finalDestination: "", httpStatus: "",
        bookingId: bookingId ?? "", purchaseId: purchaseId ?? "",
        destinationLocationVerification: mismatch ? "Different configured booking identifier — inspect context" : bookingId ? "Matches existing authoritative location booking identifier; external identity check pending" : purchaseId ? "ClubReady store identified; product verification pending" : "Internal destination, financing, or non-store link",
        correctedDestination: "", verificationStatus: "Source rendered; HTTP verification pending",
        manualReviewRequirements: mismatch ? "Determine whether a legitimate nearby-location reference" : "",
      });
    }
    if (kind === "service" && location.citySlug !== "riverton") {
      const texts = doc.querySelectorAll("h1,h2,h3,p,summary,img").map(n => n.tagName === "IMG" ? n.getAttribute("alt") ?? "" : n.text);
      for (const text of [...texts, JSON.stringify(metadata), ...jsonld.map(x => JSON.stringify(x))]) {
        if (/\b(?:Riverton|Herriman|Bluffdale|South Jordan|Wasatch)\b|2722 W 12600|385.?443.?8778|14841|11445/i.test(text)) {
          candidates.push({ affectedPageUrl: url, intendedLocation: location.name, incorrectLocationReference: "Utah/Riverton reference candidate — not assumed incorrect", originalValue: text, correctedValue: "", sourceFile: relative + ".tsx", issueType: "Rendered service content", resolutionStatus: "Corporate review required unless verified coding error" });
        }
      }
    }
    if (kind === "service") {
      const copy = doc.querySelectorAll("h1,h2,h3,p,summary,img").map(n => n.tagName === "IMG" ? n.getAttribute("alt") ?? "" : n.text);
      for (const other of locations.filter(other => other.citySlug !== location.citySlug && other.citySlug !== "riverton")) {
        const phone = other.contact?.phone;
        const address = other.contact?.address;
        const name = new RegExp(`\\b${other.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
        for (const text of copy) {
          if (name.test(text) || (phone && text.includes(phone)) || (address && text.includes(address))) {
            candidates.push({ affectedPageUrl: url, intendedLocation: location.name, incorrectLocationReference: `Other studio identity candidate: ${other.name}`, originalValue: text, correctedValue: "", sourceFile: relative + ".tsx", issueType: "Rendered service content", resolutionStatus: "Review context; not automatically classified as an error" });
          }
        }
      }
    }
  } catch (error) {
    failures.push({ url, source: relative, message: error.message });
  }
}

(async () => {
  fs.mkdirSync(output, { recursive: true });
  for (const location of locations) {
    for (const locale of ["en", "es"]) {
      for (const kind of ["main", "pricing", "pathways"]) await inspect(location, locale, kind);
      for (const service of location.services) await inspect(location, locale, "service", service.slug);
      const slugs = getLocationBlogSlugs(location.citySlug);
      if (slugs.length) {
        await inspect(location, locale, "blog");
        for (const slug of slugs) await inspect(location, locale, `blog/${slug}`);
      }
    }
    console.log(`Rendered ${location.name}`);
  }
  fs.writeFileSync(path.join(output, `source-${phase}.json`), JSON.stringify({ results, links, candidates, failures }, null, 2));
  fs.writeFileSync(path.join(output, `link-inventory-${phase}.csv`), csv(links, Object.keys(links[0] ?? {})));
  fs.writeFileSync(path.join(output, `reference-candidates-${phase}.csv`), csv(candidates, ["affectedPageUrl", "intendedLocation", "incorrectLocationReference", "originalValue", "correctedValue", "sourceFile", "issueType", "resolutionStatus"]));
  console.log(JSON.stringify({ phase, rendered: results.length, linkOccurrences: links.length, referenceCandidates: candidates.length, failures }, null, 2));
  if (failures.length) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
