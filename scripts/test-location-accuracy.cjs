// Execution location: Replit Workspace Shell.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { test } = require("node:test");
const { createLocationRenderer } = require("./lib/location-renderer.cjs");
const r = createLocationRenderer();
const { locations } = r.source("src/lib/data/locations");
const { buildOpeningHoursSpec } = r.source("src/lib/location-business-schema");
const { getLocationBookingHref } = r.source("src/lib/location-booking");
const { getServiceScheduling } = r.source("src/lib/service-scheduling");
const servicePage = "src/app/[locale]/locations/[state]/[city]/[service]/page";
const config = fs.readFileSync("next.config.ts", "utf8");
const hoursCorrections = {
  buckhead: { tuesday: "8am – 7pm", thursday: "8am – 7pm" },
  "cool-springs": { sunday: "Closed" },
  metairie: { friday: "9am – 5pm", sunday: "Closed" },
  murfreesboro: { monday: "10am – 5:30pm", tuesday: "10am – 5:30pm", wednesday: "10am – 5:30pm", thursday: "10am – 5:30pm", friday: "10am – 5:30pm", saturday: "Closed", sunday: "Closed" },
  "palm-coast": { monday: "10am – 7pm", sunday: "Closed" },
  riverton: { sunday: "10am – 3pm" },
};
const schemas = doc => doc.querySelectorAll('script[type="application/ld+json"]').map(n => JSON.parse(n.innerHTML));

test("retired corporate membership routes redirect permanently without changing franchise redirects", () => {
  assert(config.includes('{ source: "/memberships", destination: "/locations", permanent: true }'));
  assert(config.includes('{ source: "/es/memberships", destination: "/locations", permanent: true }'));
  assert.match(config, /source: "\/locations\/north-carolina\/belmont\{\/\}\?".*destination: "https:\/\/www\.belmontzivel\.com"/);
  assert.match(config, /source: "\/locations\/florida\/palm-coast\{\/\}\?".*destination: "https:\/\/www\.palmcoastzivel\.com"/);
  assert.match(fs.readFileSync("src/app/[locale]/memberships/page.tsx", "utf8"), /permanentRedirect\("\/locations"\)/);
});

test("no corporate membership links remain in source content, footer or sitemap", () => {
  const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`]);
  for (const file of walk("src").filter(file => /\.(ts|tsx|json)$/.test(file))) {
    assert.doesNotMatch(fs.readFileSync(file, "utf8"), /href[:=]\s*["']\/(?:es\/)?memberships(?:["'#?])/i, file);
  }
  assert.doesNotMatch(fs.readFileSync("src/app/sitemap.ts", "utf8"), /\$\{SITE_URL\}\/memberships/);
  const services = r.source("src/lib/data/services").services;
  for (const service of services) {
    assert.equal(service.finalCTA.secondaryCTA.label, "Find a Location");
    assert.equal(service.finalCTA.secondaryCTA.href, "/locations");
  }
});

test("verified regular hours corrections are centralized and closed days are explicit in schema", () => {
  assert.equal(locations.length, 19);
  for (const [slug, expected] of Object.entries(hoursCorrections)) {
    const location = locations.find(l => l.citySlug === slug);
    for (const [day, time] of Object.entries(expected)) assert.equal(location.hours[day], time, `${slug}/${day}`);
    const spec = buildOpeningHoursSpec(location.hours);
    for (const day of spec) if (location.hours[day.dayOfWeek.toLowerCase()] === "Closed") {
      assert.equal(day.opens, "00:00");
      assert.equal(day.closes, "00:00");
    }
  }
  const fieldhouse = locations.find(l => l.citySlug === "fieldhouse");
  assert.equal(fieldhouse.hours.wednesday, "10am – 2pm", "owner-supplied hours retained pending conflict resolution");
  assert.equal(fieldhouse.hours.friday, "10am – 2pm");
});

test("every location service page has its own booking identity and matching business hours in both locales", async () => {
  for (const location of locations) for (const service of location.services) for (const locale of ["en", "es"]) {
    const params = { state: location.stateSlug, city: location.citySlug, service: service.slug, locale };
    const doc = await r.render(servicePage, params);
    const jsonld = schemas(doc);
    const business = jsonld.find(s => [].concat(s["@type"]).includes("LocalBusiness"));
    assert.deepEqual(business.openingHoursSpecification, buildOpeningHoursSpec(location.hours));
    assert.equal(business.telephone, location.contact.phone);
    if (location.citySlug !== "brecksville" && !service.comingSoon) {
      const bookings = doc.querySelectorAll("a[href]").filter(a => /book-appointment/.test(a.getAttribute("href")));
      const scheduling = getServiceScheduling(location, service.slug, locale);
      if (scheduling.mode !== "online") {
        assert.equal(bookings.length, 0);
        assert(doc.querySelectorAll("a[href]").some(a => a.getAttribute("href") === scheduling.href && a.text === scheduling.label));
      } else {
        assert(bookings.length > 0);
        for (const anchor of bookings) assert.equal(anchor.getAttribute("href"), getLocationBookingHref(location));
      }
    }
    const faqs = jsonld.find(s => s["@type"] === "FAQPage").mainEntity;
    const hours = faqs.find(faq => /\bhours\b/i.test(faq.name));
    if (hours) for (const value of Object.values(location.hours)) assert(hours.acceptedAnswer.text.includes(value), `${location.name}/${service.slug}/${locale}`);
    if (location.citySlug !== "riverton") assert.doesNotMatch(doc.toString(), /Riverton|South Jordan|Herriman|2722 W 12600|14841|11445/i);
  }
});

test("desktop and mobile retain location-specific navigation and no retired membership link", () => {
  const actions = r.source("src/lib/location-booking").buildLocationBookingActions(locations);
  const locationNav = r.source("src/lib/data/locationNav").getLocationNav({ featuredCount: 4 });
  for (const location of locations) for (const mobile of [false, true]) {
    const doc = r.header(`/locations/${location.stateSlug}/${location.citySlug}/pricing`, mobile, { bookingActions: actions, locationNav });
    assert(!doc.querySelector('a[href="/memberships"]'));
    const find = doc.querySelectorAll('a[href="/locations"]').filter(a => a.text.trim() === "Find a Location");
    assert.equal(find.length, mobile ? 2 : 1);
  }
});

test("audit baseline preserves every frequency recommendation and every local purchase link", { skip: !fs.existsSync("generated-artifacts/location-accuracy/source-before.json") }, () => {
  const before = JSON.parse(fs.readFileSync("generated-artifacts/location-accuracy/source-before.json", "utf8"));
  const after = JSON.parse(fs.readFileSync("generated-artifacts/location-accuracy/source-after.json", "utf8"));
  assert.deepEqual(after.failures, []);
  assert.equal(after.results.length, before.results.length);
  assert.deepEqual(after.candidates, []);
  const prior = new Map(before.results.map(row => [row.url, row]));
  for (const row of after.results) {
    assert.deepEqual(row.frequencies, prior.get(row.url).frequencies, row.url);
    if (row.kind === "pricing") assert.equal(row.pricingDigest, prior.get(row.url).pricingDigest, row.url);
  }
  const customerLinks = rows => rows.filter(l => !/^https:\/\/www\.facebook\.com\//.test(l.originalDestination))
    .map(l => [l.sourcePageUrl, l.linkText, l.originalDestination]);
  assert.deepEqual(customerLinks(after.links), customerLinks(before.links));
});
