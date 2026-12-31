// Execution location: Replit Workspace Shell. Rendering only; no submissions.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { test } = require("node:test");
const { createLocationRenderer } = require("./lib/location-renderer.cjs");
const r = createLocationRenderer();
const { locations } = r.source("src/lib/data/locations");
const { services } = r.source("src/lib/data/services");
const booking = r.source("src/lib/location-booking");
const { getServiceScheduling } = r.source("src/lib/service-scheduling");
const { serializeJsonLd } = r.source("src/lib/structured-data");
const base = "src/app/[locale]/locations/[state]/[city]/";
const expected = {
  bentonville: ["cryo-slimming", "cryo-toning", "cryo-soothe"],
  "highlands-ranch": ["cryo-slimming", "cryo-toning", "cryo-soothe"],
  parker: ["cryo-toning"],
  rogers: ["cryo-slimming", "cryo-toning", "cryo-soothe"],
};
const schemas = doc => doc.querySelectorAll('script[type="application/ld+json"]').map(n => JSON.parse(n.innerHTML));
const params = (location, locale, service) => ({ state: location.stateSlug, city: location.citySlug, locale, service });

test("safe JSON-LD preserves values and cannot terminate the script element", () => {
  const input = { text: '</script><script>alert("x")</script>& \u2028 \u2029', title: "Zivel" };
  const output = serializeJsonLd(input);
  assert(!output.includes("<"));
  assert(!output.includes("\u2028"));
  assert.deepEqual(JSON.parse(output), input);
});

test("exactly ten premium and two oxygen scheduling overrides use existing location data", () => {
  const consultation = locations.flatMap(l => l.services.filter(s => s.scheduling === "consultation").map(s => `${l.citySlug}/${s.slug}`)).sort();
  assert.deepEqual(consultation, Object.entries(expected).flatMap(([city, slugs]) => slugs.map(slug => `${city}/${slug}`)).sort());
  assert.deepEqual(locations.flatMap(l => l.services.filter(s => s.scheduling === "contact").map(s => `${l.citySlug}/${s.slug}`)).sort(), ["metairie/oxygen-bar", "riverton/oxygen-bar"]);
  for (const city of ["belmont", "cool-springs", "brecksville"]) assert(!locations.find(l => l.citySlug === city).services.some(s => s.scheduling));
});

test("all ten national service heroes, middle and final CTAs go straight to locations in both locales", async () => {
  assert.equal(services.length, 10);
  for (const service of services) for (const locale of ["en", "es"]) {
    const doc = await r.render("src/app/[locale]/services/[slug]/page", { slug: service.slug, locale });
    const links = doc.querySelectorAll("a[href]");
    assert(!links.some(a => /11417|^#book$/.test(a.getAttribute("href"))), service.slug);
    assert.equal(links.filter(a => a.text === "Find a Location" && a.getAttribute("href") === "/locations").length, 3);
    assert.equal(doc.querySelector("section").querySelectorAll('a[href="/locations"]').length, 1);
    assert(schemas(doc).some(s => s["@type"] === "Service"));
  }
});

test("missing or prohibited generic booking configuration never becomes a customer destination", () => {
  const studio = locations.find(l => l.citySlug === "parker");
  for (const id of [null, 0, -1, 11417, NaN]) {
    const action = booking.getLocationBookingAction({ ...studio, booking: { locationId: id } });
    assert(action.href.startsWith("tel:"), String(id));
  }
  assert.equal(booking.getHeaderBookingAction("/services/cryotherapy", {}).href, "/locations");
  const Widget = r.source("src/components/booking/BookingWidget").default;
  for (const props of [{}, { locationId: 11417 }, { bookingUrl: "https://zivel.myperformanceiq.com/book-appointment?set_location=11417" }]) {
    const html = require("react-dom/server").renderToStaticMarkup(r.React.createElement(Widget, props));
    assert(html.includes('href="/locations"')); assert(!html.includes("11417"));
  }
});

test("restricted local service CTAs, FAQ instructions and header actions are telephone-based in both languages", async () => {
  const actions = booking.buildLocationBookingActions(locations);
  for (const location of locations) for (const service of location.services.filter(s => s.scheduling && s.scheduling !== "online")) for (const locale of ["en", "es"]) {
    const p = params(location, locale, service.slug);
    const doc = await r.render(base + "[service]/page", p);
    const a = getServiceScheduling(location, service.slug, locale);
    assert(!doc.querySelectorAll("a[href]").some(n => /book-appointment/.test(n.getAttribute("href"))));
    assert(doc.querySelectorAll(`a[href="${a.href}"]`).filter(n => n.text === a.label).length >= 3);
    assert(doc.text.includes(a.phone));
    if (service.scheduling === "consultation") assert(doc.text.includes(a.notice));
    else assert(!doc.querySelector('[data-service-scheduling="consultation"]'));
    const faq = schemas(doc).find(s => s["@type"] === "FAQPage");
    assert(faq.mainEntity.some(q => q.acceptedAnswer.text.includes(a.label)));
    const path = (locale === "es" ? "/es" : "") + `/locations/${location.stateSlug}/${location.citySlug}/${service.slug}`;
    assert.equal(booking.getHeaderBookingAction(path, actions).href, a.href);
    for (const mobile of [false, true]) {
      const nav = r.source("src/lib/data/locationNav").getLocationNav({ featuredCount: 4 });
      const header = r.header(path, mobile, { bookingActions: actions, locationNav: nav });
      assert(!header.querySelectorAll("a[href]").some(n => /book-appointment/.test(n.getAttribute("href"))));
      assert(header.querySelector(`a[href="${a.href}"]`));
    }
  }
});

test("main pages, pricing and applicable pathways disclose restrictions without changing general studio booking", async () => {
  for (const location of locations.filter(l => l.services.some(s => s.scheduling))) for (const locale of ["en", "es"]) {
    for (const page of ["page", "pricing/page", "pathways/page"]) {
      const doc = await r.render(base + page, params(location, locale));
      const href = booking.getLocationBookingHref(location);
      assert(doc.querySelectorAll("a[href]").some(a => a.getAttribute("href") === href));
      // Owner asked for the consultation notice to be removed from Parker's main and pricing pages.
      const ownerExempt = page !== "pathways/page" && location.stateSlug === "colorado" && location.citySlug === "parker";
      if (page !== "pathways/page" && !ownerExempt) {
        for (const service of location.services.filter(s => s.scheduling)) {
          const a = getServiceScheduling(location, service.slug, locale);
          assert(doc.querySelectorAll("a[href]").some(n => n.getAttribute("href") === a.href && n.text === a.label));
        }
      }
    }
  }
});

test("corporate desktop/mobile navigation contains no generic or redundant booking button", () => {
  const nav = r.source("src/lib/data/locationNav").getLocationNav({ featuredCount: 4 });
  const actions = booking.buildLocationBookingActions(locations);
  for (const mobile of [false, true]) {
    const doc = r.header("/services/cryotherapy", mobile, { bookingActions: actions, locationNav: nav });
    assert(!doc.toString().includes("11417"));
    assert.equal(doc.querySelectorAll("a").filter(a => a.text === "Find a Location").length, mobile ? 2 : 1);
  }
});

test("the shared sticky mobile bar respects service contact rules and preserves unrelated booking", () => {
  const Mobile = r.source("src/components/location/LocationMobileActions").default;
  const render = require("react-dom/server").renderToStaticMarkup;
  const copyFor = r.source("src/lib/location-enhancement-copy").getLocationEnhancementCopy;
  for (const location of locations) for (const service of location.services.filter(s => s.scheduling)) for (const locale of ["en", "es"]) {
    const basePath = `/locations/${location.stateSlug}/${location.citySlug}`;
    const servicePath = `${basePath}/${service.slug}`;
    const action = getServiceScheduling(location, service.slug, locale);
    const props = { basePath, bookingUrl: booking.getLocationBookingHref(location), phone: location.contact.phone,
      copy: copyFor(locale), serviceActions: { [servicePath]: action } };
    r.state.pathname = (locale === "es" ? "/es" : "") + servicePath;
    const html = render(r.React.createElement(Mobile, props));
    assert(!html.includes("book-appointment"), servicePath);
    assert(html.includes(action.href) && html.includes(action.label), servicePath);
    if (service.scheduling === "consultation") assert(html.includes(action.notice));
    r.state.pathname = basePath + "/cryotherapy";
    assert(render(r.React.createElement(Mobile, props)).includes("book-appointment"));
  }
});

test("existing schema values, frequency recommendations, prices and purchase/financing links are preserved", { skip: !fs.existsSync("generated-artifacts/location-accuracy/source-corporate-after.json") }, () => {
  const folder = "generated-artifacts/location-accuracy/";
  const before = JSON.parse(fs.readFileSync(folder + "source-corporate-before.json"));
  const after = JSON.parse(fs.readFileSync(folder + "source-corporate-after.json"));
  assert.deepEqual(after.failures, []);
  assert.equal(after.results.length, before.results.length);
  const prior = new Map(before.results.map(row => [row.url, row]));
  for (const row of after.results) {
    const old = prior.get(row.url);
    assert.deepEqual(row.frequencies, old.frequencies, row.url);
    if (row.kind === "pricing") assert.equal(row.pricingDigest, old.pricingDigest, row.url);
    assert.deepEqual(row.metadata, old.metadata, row.url);
    const notFaq = schemas => schemas.filter(s => s["@type"] !== "FAQPage");
    assert.deepEqual(notFaq(row.jsonld), notFaq(old.jsonld), row.url);
  }
  const transactions = rows => rows.filter(l => /clubready|withcherry|payhip/i.test(l.originalDestination))
    .map(l => [l.sourcePageUrl, l.linkText, l.originalDestination,
      (l.sourceOfferText ?? "").match(/\$\s*[\d,]+(?:\.\d{2})?/g) ?? []]);
  assert.deepEqual(transactions(after.links), transactions(before.links));
});
