// Execution location: Replit Workspace Shell.
// GET-only checks of public scheduling/purchase pages. No form interaction.
const fs = require("node:fs");
const { createLocationRenderer } = require("./lib/location-renderer.cjs");
const r = createLocationRenderer();
const root = "generated-artifacts/location-accuracy";
const source = JSON.parse(fs.readFileSync(`${root}/source-before.json`, "utf8"));
const existing = fs.existsSync(`${root}/destination-results.json`)
  ? JSON.parse(fs.readFileSync(`${root}/destination-results.json`, "utf8")) : [];
const results = new Map(existing.map(row => [row.destination, row]));
const renderedLinks = fs.existsSync(`${root}/rendered-link-inventory.json`)
  ? JSON.parse(fs.readFileSync(`${root}/rendered-link-inventory.json`, "utf8")) : [];
const destinations = [...new Set([...source.links, ...renderedLinks].map(row => row.originalDestination)
  .filter(url => /^https:\/\/(?:zivel\.myperformanceiq\.com\/book-appointment|(?:app|www)\.clubready\.com\/JoinUs\/|pay\.withcherry\.com\/|payhip\.com\/|calendly\.com\/)/.test(url)))];
// Include the global booking fallback, and conflicting GBP destinations, for identity only.
destinations.push("https://zivel.myperformanceiq.com/book-appointment?set_location=11417");

async function check(destination) {
  if (results.has(destination)) return;
  const row = { destination, checkedAt: new Date().toISOString(), redirects: [], method: "GET" };
  try {
    let current = destination, response;
    for (let hop = 0; hop < 8; hop++) {
      response = await fetch(current, { redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (compatible; ZivelLinkAudit/1.0)" }, signal: AbortSignal.timeout(25000) });
      if (response.status >= 300 && response.status < 400 && response.headers.get("location")) {
        const next = new URL(response.headers.get("location"), current);
        row.redirects.push({ from: current, status: response.status, to: next.href });
        await response.body?.cancel();
        if (next.protocol !== "https:") throw new Error("Stopped before non-HTTPS redirect");
        if (!["app.clubready.com", "www.clubready.com", "clubready.com", "zivel.myperformanceiq.com", "pay.withcherry.com", "payhip.com", "www.payhip.com", "calendly.com", "www.calendly.com"].includes(next.hostname)) {
          row.finalDestination = next.href;
          row.httpStatus = response.status;
          row.limitation = "External-domain redirect requires human review";
          break;
        }
        current = next.href;
        continue;
      }
      row.finalDestination = current;
      row.httpStatus = response.status;
      const html = await response.text();
      const doc = r.parse(html);
      row.title = doc.querySelector("title")?.text;
      if (current.includes("myperformanceiq.com")) {
        row.selectedLocation = doc.querySelector("select#locationFilter option[selected]")?.text;
        row.selectedBookingId = doc.querySelector("select#locationFilter option[selected]")?.getAttribute("value");
        const raw = html.match(/var services = (\[[^\n]*\]);/);
        if (raw) {
          try {
            row.services = JSON.parse(raw[1]).map(service => ({
              service: service.service_name, bookingId: service.location_id,
              purchaseId: service.external_location_id, location: service.location_name,
              available: service.is_booking_available, disabled: service.disabled,
            }));
          } catch { row.limitation = "Could not parse provider service data"; }
        }
        row.limitation ??= "Scheduling availability and completion require interaction; not attempted";
      } else if (current.includes("clubready.com")) {
        row.storeId = html.match(/(?:globalThis\.)?StoreId\s*=\s*['"](\d+)['"]/)?.[1]
          ?? current.match(/\/JoinUs\/(\d+)\//i)?.[1];
        row.product = doc.querySelectorAll("strong").map(node => node.text.trim()).filter(Boolean).slice(0, 6);
        for (const node of doc.querySelectorAll("script,style,noscript")) node.remove();
        row.publicCheckoutExcerpt = doc.text.replace(/\s+/g, " ").trim().slice(0, 1900);
        row.limitation = "Public product identity checked only; eligibility, payment and completed checkout not tested";
      } else {
        row.limitation = current.includes("calendly.com")
          ? "Corporate franchise scheduling page accessible only; calendar availability and booking not attempted"
          : "Shared financing/storefront destination; store-specific product verification requires human review";
      }
      break;
    }
    if (!row.httpStatus) row.limitation = "Redirect limit reached";
  } catch (error) {
    row.error = error.message;
    row.limitation = "Unable to establish public destination; manual review required";
  }
  results.set(destination, row);
  fs.writeFileSync(`${root}/destination-results.json`, JSON.stringify([...results.values()], null, 2));
  console.log(row.httpStatus ?? "ERROR", destination, row.selectedLocation ?? row.product?.join(" / ") ?? row.error ?? "");
}

(async () => {
  for (let i = 0; i < destinations.length; i += 3) {
    await Promise.all(destinations.slice(i, i + 3).map(check));
  }
  console.log(`Checked ${results.size} unique destinations without form submissions.`);
})().catch(error => { console.error(error); process.exitCode = 1; });
