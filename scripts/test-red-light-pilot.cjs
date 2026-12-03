// Workspace Shell: node --test scripts/test-red-light-pilot.cjs
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const crypto = require("node:crypto");
const { createLocationRenderer } = require("./lib/location-renderer.cjs");
const primaryRoute = "src/app/[locale]/locations/[state]/[city]/[service]/page";
const route = "src/app/[locale]/locations/[state]/[city]/offers/[service]/page";
const configFile = "src/lib/data/red-light-pilots";
const modelFile = "src/lib/red-light-pilot";
const params = { state: "georgia", city: "buckhead", service: "red-light-therapy", locale: "en" };
function setup(environment = "development") {
  const r = createLocationRenderer();
  const config = r.source(configFile);
  r.wrappers["@/lib/data/red-light-pilots"] = {
    ...config,
    getRedLightPilotConfig: (location, service) => config.getRedLightPilotConfig(location, service, environment),
  };
  // Server rendering tests use the real FAQ, action, and schema components.
  // Client-side form behavior and sticky bar are covered separately in-browser.
  r.wrappers["@/components/location/ContactForm"] = props =>
    r.React.createElement("form", { "data-location": props.locationSlug, "aria-label": "Existing inquiry form" });
  r.wrappers["./PilotMobileBar"] = () => null;
  const location = r.source("src/lib/data/locations").getLocationByPath("georgia", "buckhead");
  const configValue = config.RED_LIGHT_PILOTS["georgia/buckhead"];
  return {r, config, location, configValue, tools: r.source(modelFile)};
}

test("pilot is Buckhead red-light only, excludes unavailable services and production", () => {
  const {r, config, location, configValue} = setup();
  assert.equal(config.getRedLightPilotConfig(location,"red-light-therapy","development"), configValue);
  assert.equal(config.getRedLightPilotConfig(location,"red-light-therapy","production"), undefined);
  assert.equal(config.getRedLightPilotConfig(location,"cryotherapy","development"), undefined);
  for (const [state,city] of [["louisiana","metairie"],["florida","coral-gables"]]) {
    assert.equal(config.getRedLightPilotConfig(r.source("src/lib/data/locations").getLocationByPath(state,city),"red-light-therapy","development"),undefined);
  }
  assert.equal(config.getRedLightPilotConfig({...location,services:location.services.filter(s=>s.slug!=="compression-therapy")},"red-light-therapy","development"),undefined);
  assert.equal(configValue.offer.price,47);
  assert.deepEqual(configValue.offer.includedServices,["red-light-therapy","compression-therapy"]);
  for (const field of ["startsAt","endsAt","eligibility","regularPrice"]) assert.equal(configValue.offer[field],undefined);
});

test("optional start/end boundaries are consistent and invalid dates fail closed", () => {
  const {config,configValue}=setup();
  const dated={...configValue,offer:{...configValue.offer,startsAt:"2027-01-01T00:00:00Z",endsAt:"2027-02-01T00:00:00Z"}};
  for (const [when,active] of [["2026-12-31T23:59:59Z",false],["2027-01-01T00:00:00Z",true],["2027-02-01T00:00:00Z",false]]) {
    assert.equal(config.isPilotOfferActive(dated,new Date(when)),active);
  }
  assert.equal(config.isPilotOfferActive({...dated,offer:{...dated.offer,endsAt:"bad-date"}}),false);
});

test("SSR contains offer, single-session distinction, complete FAQ and real local details", async () => {
  const {r,location,configValue,tools}=setup();
  const page=await r.render(route,params);
  assert.equal(page.querySelectorAll("h1").length,1);
  assert.equal(page.querySelector("h1").text,"Red Light Therapy in Buckhead, Atlanta");
  const text=page.text;
  for (const wanted of ["The Recovery Duo","Two Experiences. One Visit.","$47","$30",location.contact.address,"combined-service experience","not the price of a red-light-only session"]) assert(text.includes(wanted),wanted);
  assert(!text.includes("Zivel Zivel"));
  assert(!/body scan|vibration plate|Jordan M\.|Taylor R\.|Alex P\./i.test(text));
  const model=tools.buildRedLightPilotModel(location,configValue,"en");
  assert.equal(page.querySelectorAll("#faqs details").length,model.faqs.length);
  for (const faq of model.faqs) assert(text.includes(faq.answer));
  assert(page.querySelector('a[href="/terms-and-conditions"]'));
  assert(page.querySelector('a[href="https://zivel.myperformanceiq.com/book-appointment?set_location=11537"]'));
  assert(page.querySelector('form[data-location="buckhead"]'));
  assert(page.querySelector('iframe[loading="lazy"]'));
  for (const photo of Object.values(model.imagery)) assert(fs.existsSync(`public${photo.src}`));
});

test("pending checkout never uses an unrelated purchase link or false confirmation", async () => {
  const {r}=setup();
  const page=await r.render(route,params);
  assert(page.querySelectorAll("button[disabled]").length>=3);
  assert(page.text.includes("Online checkout link pending"));
  assert.equal(page.querySelectorAll('a[href*="clubready"]').length,0);
  assert.equal(page.querySelectorAll('a[href="#inquiry"]').some(a=>/purchase/i.test(a.text)),false);
});

test("schema matches visible FAQ and separates bundle from the red-light service", async () => {
  const {r,location,configValue,tools}=setup();
  const model=tools.buildRedLightPilotModel(location,configValue,"en");
  const page=await r.render(route,params);
  const graph=JSON.parse(page.querySelector("#schema-red-light-pilot").innerHTML)["@graph"];
  assert.equal(graph.filter(n=>n["@type"]==="HealthAndBeautyBusiness").length,1);
  assert.equal(graph.filter(n=>n["@type"]==="Organization").length,0);
  const bundle=graph.find(n=>n.name==="The Recovery Duo");
  assert.equal(bundle.offers.price,47);
  assert.equal(bundle.offers.priceCurrency,"USD");
  assert.equal(bundle.offers.availability,undefined);
  assert.equal(bundle.offers.url,`${model.canonical}#recovery-duo`);
  assert.equal(bundle.provider["@id"],graph[0]["@id"]);
  assert.equal(graph.find(n=>n.serviceType==="Red Light Therapy").offers,undefined);
  assert.deepEqual(graph.find(n=>n["@type"]==="FAQPage").mainEntity.map(n=>n.acceptedAnswer.text),model.faqs.map(f=>f.answer));
  assert.equal(graph.some(n=>n["@type"]==="AggregateRating"||n["@type"]==="Product"||n["@type"]==="MedicalClinic"),false);
  const connected={...configValue,offer:{...configValue.offer,purchaseUrl:"https://app.clubready.com/JoinUs/14900/test-only"}};
  const connectedModel=tools.buildRedLightPilotModel(location,connected,"en");
  const offer=tools.buildRedLightPilotSchema(location,connectedModel)["@graph"].find(n=>n.name==="The Recovery Duo").offers;
  assert.equal(offer.url,connected.offer.purchaseUrl);
  assert.equal(offer.availability,"https://schema.org/InStock");
});

test("metadata retains clean canonicals and locale alternatives", async () => {
  const {r}=setup();
  for (const locale of ["en","es"]) {
    const metadata=await r.source(route).generateMetadata({params:Promise.resolve({...params,locale})});
    const expected=`https://www.zivel.com${locale==="es"?"/es":""}/locations/georgia/buckhead/offers/red-light-therapy`;
    assert.equal(metadata.alternates.canonical,expected);
    assert.equal(metadata.openGraph.url,expected);
    assert(!expected.includes("?"));
    assert(metadata.title.absolute.includes("$47"));
    assert.equal(metadata.robots.index, false);
    assert.equal(metadata.robots.googleBot.index, false);
    assert.equal(metadata.robots.follow, true);
  }
});

test("primary and unrelated routes are independent of the pilot release environment", async () => {
  const file="/tmp/red-light-pilot-baselines.json";
  const baseline=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,"utf8")):{};
  for (const key of [
    "georgia/buckhead/red-light-therapy","georgia/buckhead/cryotherapy",
    "louisiana/metairie/red-light-therapy","florida/coral-gables/red-light-therapy",
  ]) {
    const [state,city,service]=key.split("/");
    const hashes=[];
    for(const env of ["development","production"]) {
      const {r}=setup(env);
      const page=await r.render(primaryRoute,{state,city,service,locale:"en"});
      assert(!page.querySelector("#schema-red-light-pilot"),key);
      hashes.push(crypto.createHash("sha256").update(page.toString()).digest("hex"));
    }
    assert.equal(hashes[0],hashes[1],key);
    if(baseline[key]) assert.equal(hashes[0],baseline[key],key);
  }
});

test("primary Buckhead route keeps its original presentation and SEO in development", async () => {
  const {r}=setup();
  const page=await r.render(primaryRoute,params);
  assert.equal(page.querySelector("#schema-red-light-pilot"),null);
  assert.equal(page.text.includes("The Recovery Duo"),false);
  assert(page.querySelector("#schema-local-business"));
  const meta=await r.source(primaryRoute).generateMetadata({params:Promise.resolve(params)});
  assert.equal(meta.alternates.canonical,"https://www.zivel.com/locations/georgia/buckhead/red-light-therapy");
  assert(!JSON.stringify(meta).includes("$47"));
  assert(!fs.readFileSync(`${primaryRoute}.tsx`,"utf8").includes("getRedLightPilotConfig"));
});

test("offer schema points to primary service identity and its own combined experience", () => {
  const {location,configValue,tools}=setup();
  const model=tools.buildRedLightPilotModel(location,configValue,"en");
  const graph=tools.buildRedLightPilotSchema(location,model)["@graph"];
  const service=graph.find(n=>n.serviceType==="Red Light Therapy");
  assert.equal(service.url,"https://www.zivel.com/locations/georgia/buckhead/red-light-therapy");
  assert(!service.url.includes("/offers/"));
  assert.equal(graph.find(n=>n["@type"]==="WebPage").mainEntity["@id"],`${model.canonical}#recovery-duo`);
  assert.equal(tools.redLightPilotMetadata({...model,indexable:true}).robots.index,true);
});

test("campaign fields are allowlisted, bounded and preserve existing booking parameters", () => {
  const {r}=setup();
  const tools=r.source("src/lib/offer-attribution");
  const input={utm_source:"meta",utm_campaign:"duo-december",fbclid:"fb-test",gclid:"google-test",email:"secret@example.com",unknown:"bad",utm_term:"<script>",utm_content:"x".repeat(201)};
  const clean=tools.sanitizeOfferAttribution(input);
  assert.deepEqual(clean,{utm_source:"meta",utm_campaign:"duo-december",fbclid:"fb-test",gclid:"google-test"});
  const href=tools.attributedOfferHref("https://zivel.myperformanceiq.com/book-appointment?set_location=11537",clean);
  const url=new URL(href);
  assert.equal(url.searchParams.get("set_location"),"11537");
  assert.equal(url.searchParams.get("gclid"),"google-test");
  assert.equal(url.searchParams.get("email"),null);
  assert.equal(tools.attributedOfferHref("#inquiry",clean),"#inquiry");
  assert.equal(tools.attributedOfferHref("/terms-and-conditions",clean),"/terms-and-conditions");
  assert.deepEqual(tools.getConsentedOfferAttribution(),{});
});

test("public navigation does not link to offers and production crawler rules allow review", () => {
  const {r}=setup();
  for(const file of [
    "src/components/layout/Header.tsx","src/components/layout/Footer.tsx",
    `${primaryRoute}.tsx`, "src/app/[locale]/locations/[state]/[city]/page.tsx",
  ]) {
    assert(!/href[^\n]*\/offers\//.test(fs.readFileSync(file,"utf8")),file);
  }
  const previousNodeEnv=process.env.NODE_ENV;
  const previousVercelEnv=process.env.VERCEL_ENV;
  let robots;
  try {
    process.env.NODE_ENV="production";
    process.env.VERCEL_ENV="production";
    robots=r.source("src/app/robots").default();
  } finally {
    if(previousNodeEnv===undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV=previousNodeEnv;
    if(previousVercelEnv===undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV=previousVercelEnv;
  }
  const rules=Array.isArray(robots.rules)?robots.rules:[robots.rules];
  assert(rules.some(rule=>rule.userAgent==="*" && rule.allow==="/"));
  assert(!JSON.stringify(robots).includes("/offers"));
  const sitemap=fs.readFileSync("src/app/sitemap.ts","utf8");
  assert(sitemap.includes("if (!config?.indexable) return []"));
  assert(sitemap.includes("...localServicePages"));
});
