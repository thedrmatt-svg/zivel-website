// Replit workspace Shell: node --test scripts/test-buckhead-holiday.cjs
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const { createLocationRenderer } = require("./lib/location-renderer.cjs");

const mainFile = "src/app/[locale]/locations/[state]/[city]/page";
const pricingFile = "src/app/[locale]/locations/[state]/[city]/pricing/page";
const params = { state: "georgia", city: "buckhead", locale: "en" };
const styles = new Proxy({}, {
  get: (_, key) => key === "__esModule" ? false : String(key),
});
function renderer(standard = false) {
  const r = createLocationRenderer();
  for (const name of [
    "@/components/location/holiday/HolidayLocation.module.css",
    "@/components/location/holiday/HolidayPricingPresentation.module.css",
    "./HolidayLocation.module.css", "./HolidayPricingPresentation.module.css",
    "./HollywoodHolidayHero.module.css", "./HollywoodMockPricing.module.css",
  ]) r.wrappers[name] = styles;
  if (standard) r.wrappers["@/components/location/holiday/holiday-location-config"] = {
    isHolidayLocation: () => false,
  };
  r.gates = [];
  r.wrappers["@/components/location/PricingGateModal"] = props => {
    r.gates.push({ citySlug: props.citySlug, bypass: props.bypass });
    return props.children;
  };
  return r;
}
const schema = page => page.querySelectorAll('script[type="application/ld+json"]')
  .map(element => JSON.parse(element.innerHTML));
const links = element => element.querySelectorAll("a")
  .map(a => a.getAttribute("href")).sort();

test("only the approved studios are holiday-enabled; other studios stay standard", async () => {
  const r = renderer(), standard = renderer(true);
  const { locations } = r.source("src/lib/data/locations");
  const config = r.source("src/components/location/holiday/holiday-location-config");
  for (const location of locations) {
    const enabled = (location.stateSlug === "georgia" && ["buckhead", "windermere"].includes(location.citySlug)) ||
      (location.stateSlug === "florida" && ["coral-gables", "hollywood"].includes(location.citySlug)) ||
      (location.stateSlug === "colorado" && ["parker", "briargate", "highlands-ranch"].includes(location.citySlug)) ||
      (location.stateSlug === "utah" && location.citySlug === "riverton") ||
      (location.stateSlug === "louisiana" && location.citySlug === "metairie") ||
      (location.stateSlug === "kentucky" && location.citySlug === "newport") ||
      (location.stateSlug === "arkansas" && ["rogers", "bentonville", "fayetteville"].includes(location.citySlug));
    assert.equal(config.isHolidayLocation(location.stateSlug, location.citySlug), enabled);
    if (enabled) continue;
    for (const file of [mainFile, pricingFile]) {
      const p = { state: location.stateSlug, city: location.citySlug, locale: "en" };
      assert.equal((await r.render(file, p)).toString(), (await standard.render(file, p)).toString(),
        `${location.name}: holiday switch cannot alter this route`);
    }
  }
});

test("Highlands Ranch shows approved holiday prices, credits, and checkout links", async () => {
  const r = renderer(), standard = renderer(true);
  const p = { state: "colorado", city: "highlands-ranch", locale: "en" };
  const localHref = "/locations/colorado/highlands-ranch/pricing";
  const recoveryHref = "https://app.clubready.com/JoinUs/14827/657911";
  const contouringHref = "https://app.clubready.com/JoinUs/14827/657912";
  const sootheHref = "https://app.clubready.com/JoinUs/14827/657913";
  const redLightHref = "https://app.clubready.com/JoinUs/14827/657914";
  const facialHref = "https://app.clubready.com/JoinUs/14827/657915";
  const fiftyGiftCardHref = "https://app.clubready.com/JoinUs/14827/657916";
  const hundredGiftCardHref = "https://app.clubready.com/JoinUs/14827/657917";
  const twoHundredGiftCardHref = "https://app.clubready.com/JoinUs/14827/657918";
  const data = r.source("src/components/location/holiday/holiday-offers");
  for (const file of [mainFile, pricingFile]) {
    const isMain = file === mainFile;
    const page = await r.render(file, p), before = await standard.render(file, p);
    const configured = (isMain ? data.getHolidayOffers : data.getHolidayPricingOffers)(p.state, p.city);
    const offers = page.querySelector('section[aria-label="Holiday offers"]');
    assert(offers);
    assert.equal(offers.querySelectorAll("article").length, isMain ? 3 : 8);
    assert.equal(offers.querySelectorAll("button[disabled]").length, 0);
    assert.deepEqual(links(offers), isMain ? [localHref, recoveryHref, facialHref]
      : [recoveryHref, contouringHref, sootheHref, redLightHref, facialHref, fiftyGiftCardHref, hundredGiftCardHref, twoHundredGiftCardHref]);
    const cards = offers.querySelectorAll("article");
    const recovery = cards.find(card => card.getAttribute("data-offer-id") === "highlands-ranch-recovery-special");
    const facial = cards.find(card => card.getAttribute("data-offer-id") === "highlands-ranch-facial-special");
    assert.equal(recovery.querySelector("h2").text, "Recovery");
    assert.equal(recovery.querySelector(".price").text, "$99");
    assert.equal(recovery.querySelector(".description").text, "6 Recovery Sessions");
    assert.equal(recovery.querySelector("a").getAttribute("href"), recoveryHref);
    assert(recovery.querySelector("a").text.includes("Buy Now"));
    assert.equal(recovery.querySelector("img").getAttribute("src"), isMain
      ? "/images/home/service-redlight.jpg"
      : "/locations/highlands-ranch/services/cryotherapy.jpg");
    assert.equal(facial.querySelector("h2").text, "BOGO CryoFacial");
    assert.equal(facial.querySelector(".price").text, "$199");
    assert.equal(facial.querySelector(".description").text, "Buy One, Get/Give One");
    assert.equal(facial.querySelector("a").getAttribute("href"), facialHref);
    assert(facial.querySelector("a").text.includes("Buy Now"));
    assert(configured.every(offer => !offer.secondaryAction));
    assert(configured.every(offer => !/dry-float|red-light-therapy/.test(offer.image)));
    assert(configured.every(offer => fs.existsSync(`public${offer.image}`)));
    assert(offers.querySelector('img[src="/images/locations/highlands-ranch/sauna-card.jpg"]'));
    assert(offers.querySelector('img[src="/images/locations/highlands-ranch/facial-card.jpg"]'));
    assert.deepEqual(schema(page), schema(before));
    assert.deepEqual(
      await r.source(file).generateMetadata({ params: Promise.resolve(p) }),
      await standard.source(file).generateMetadata({ params: Promise.resolve(p) }));
    if (isMain) {
      assert.equal(page.querySelector("h1").text, "HOLIDAY SPECIALS");
      assert.equal(offers.querySelector('[data-offer-id="highlands-ranch-red-light-five-pack"]'), null);
      assert.equal(cards[2].querySelector(".price").text, "$50+");
      assert(page.text.includes("9325 Dorchester St ste f121"));
      assert(links(page).includes("tel:+17208276311"));
      const bookingUrl = links(before).find(link => link.includes("11431"));
      assert(bookingUrl);
      assert(links(page).includes(bookingUrl));
    } else {
      assert.deepEqual(cards.slice(0, 3).map(card => [
        card.querySelector(".price").text,
        card.querySelector(".description")?.text,
      ]), [["$50", undefined], ["$100", "Spend $100, receive $25 in credit"], ["$200", "Spend $200, receive $50 in credit"]]);
      assert.equal(cards[0].querySelector("a").getAttribute("href"), fiftyGiftCardHref);
      assert(cards[0].querySelector("a").text.includes("Buy Now"));
      assert.equal(cards[1].querySelector("a").getAttribute("href"), hundredGiftCardHref);
      assert(cards[1].querySelector("a").text.includes("Buy Now"));
      assert.equal(cards[2].querySelector("img").getAttribute("src"), "/images/home/service-slimming.jpg");
      assert.equal(cards[2].querySelector("a").getAttribute("href"), twoHundredGiftCardHref);
      assert(cards[2].querySelector("a").text.includes("Buy Now"));
      const redLight = offers.querySelector('[data-offer-id="highlands-ranch-red-light-five-pack"]');
      assert.equal(redLight.querySelector("h2").text, "Red Light Therapy");
      assert.equal(redLight.querySelector(".price").text, "$145");
      assert.equal(redLight.querySelector(".description").text, "5 Red Light Sessions");
      assert.equal(redLight.querySelector("a").getAttribute("href"), redLightHref);
      assert(redLight.querySelector("a").text.includes("Buy Now"));
      assert(!redLight.text.toLowerCase().includes("coming soon"));
      const soothe = offers.querySelector('[data-offer-id="highlands-ranch-cryo-soothe-two-pack"]');
      assert.deepEqual(cards.slice(3, 7), [recovery, soothe, redLight, facial]);
      assert.equal(soothe.querySelector("h2").text, "BOGO CryoSoothe");
      assert.equal(soothe.querySelector(".price").text, "$69");
      assert.equal(soothe.querySelector(".description").text, "Buy One Get/Give One.");
      assert.equal(soothe.querySelector("a").getAttribute("href"), sootheHref);
      assert(soothe.querySelector("a").text.includes("Buy Now"));
      assert.doesNotMatch(page.toString(), /highlands-ranch-advanced-skin-services|Advanced Skin Services/i);
      assert.match(page.querySelector("section.contentSurface").getAttribute("class"), /\bpt-6 md:pt-8\b/);
      const contouring = offers.querySelector('[data-offer-id="highlands-ranch-body-contouring-bogo"]');
      assert.equal(contouring.querySelector("h2").text, "BOGO Body Contouring");
      assert.equal(contouring.querySelector(".description").text, "CryoSlimming • CryoToning • CryoShape");
      assert.equal(contouring.querySelector("a").getAttribute("href"), contouringHref);
      assert(contouring.querySelector("a").text.includes("Buy Now"));
      assert.equal(contouring.querySelector(".price").text, "$350");
      assert.deepEqual(links(page.querySelector('nav[aria-label="Pricing sections"]')),
        ["#memberships", "#packages", "#services", "#specials"]);
      assert(page.toString().indexOf('id="specials"') < page.toString().indexOf('id="memberships"'));
      for (const id of ["memberships", "services", "packages"]) {
        assert.equal(page.querySelector(`#${id}`).innerHTML, before.querySelector(`#${id}`).innerHTML);
      }
    }
  }
  assert.deepEqual(r.gates, [{ citySlug: "highlands-ranch", bypass: true }]);
});

test("Briargate stages holiday pages without inventing offers or changing business data", async () => {
  const r = renderer(), standard = renderer(true);
  const p = { state: "colorado", city: "briargate", locale: "en" };
  const data = r.source("src/components/location/holiday/holiday-offers");
  const giftLinks = [657241, 657242, 657243].map(id => `https://app.clubready.com/JoinUs/15196/${id}`);
  const giftCards = data.getHolidayPricingOffers(p.state, p.city).slice(0, 3);
  const recoveryLink = "https://app.clubready.com/JoinUs/15196/647159";
  const facialLink = "https://app.clubready.com/JoinUs/15196/657325";
  const slimmingLink = "https://app.clubready.com/JoinUs/15196/657339";
  const slimming = data.getHolidayPricingOffers(p.state, p.city).at(-1);
  assert.equal(slimming.title, "Cryo Slimming");
  assert.equal(slimming.price, "$159");
  assert.equal(slimming.purchaseUrl, slimmingLink);
  assert.equal(slimming.image, r.source("src/lib/data/location-service-images").getLocationServiceImage("briargate", "cryo-slimming"));
  assert.deepEqual(giftCards.map(offer => offer.price), ["$50", "$100", "$200"]);
  assert.deepEqual(giftCards.map(offer => offer.purchaseUrl), giftLinks);
  for (const getter of ["getHolidayOffers", "getHolidayPricingOffers"]) {
    const offers = data[getter](p.state, p.city);
    assert.equal(offers.length, getter === "getHolidayOffers" ? 3 : 6);
    for (const offer of offers) {
      assert(offer.id.startsWith("briargate-"));
      if (offer.id === "briargate-recovery-special") {
        assert.equal(offer.price, "$59");
        assert.equal(offer.description, "Day Pass - 3 Services");
        assert.equal(offer.purchaseUrl, recoveryLink);
      } else if (offer.id === "briargate-facial-special") {
        assert.equal(offer.price, "$99");
        assert.equal(offer.purchaseUrl, facialLink);
      } else if (offer.id === "briargate-additional-special") {
        assert.equal(offer.price, "$159");
      } else if (!offer.id.startsWith("briargate-gift-card-")) assert.equal(offer.price, undefined);
      assert(!offer.purchaseUrl || offer.purchaseUrl === "/locations/colorado/briargate/pricing" ||
        giftLinks.includes(offer.purchaseUrl) || [recoveryLink, facialLink, slimmingLink].includes(offer.purchaseUrl));
      assert(fs.existsSync(`public${offer.image}`));
      assert(!/oxygen|dry.float/i.test(JSON.stringify(offer)));
    }
  }
  for (const file of [mainFile, pricingFile]) {
    const page = await r.render(file, p), before = await standard.render(file, p);
    assert.deepEqual(schema(page), schema(before));
    assert.deepEqual(
      await r.source(file).generateMetadata({ params: Promise.resolve(p) }),
      await standard.source(file).generateMetadata({ params: Promise.resolve(p) }));
    const offers = page.querySelector('section[aria-label="Holiday offers"]');
    assert.equal(offers.querySelectorAll("article").length, file === mainFile ? 3 : 6);
    assert.equal(offers.querySelectorAll("button[disabled]").length, 0);
    assert.deepEqual(links(offers).filter(link => link.includes("clubready")),
      (file === mainFile ? [recoveryLink, facialLink] : [...giftLinks, recoveryLink, facialLink, slimmingLink]).sort());
    assert.equal(offers.querySelector('[data-offer-id="briargate-facial-special"] .price').text, "$99");
    const recovery = offers.querySelector('[data-offer-id="briargate-recovery-special"]');
    assert.equal(recovery.querySelector(".price").text, "$59");
    assert.equal(recovery.querySelector(".description").text, "Day Pass - 3 Services");
    assert.equal(offers.querySelector(".disclaimer").text, data.HOLIDAY_OFFER_DISCLAIMER);
    assert(!/oxygen bar/i.test(page.text));
    assert(page.text.includes("Zivel Briargate"));
    assert(!page.text.includes("Zivel Buckhead") && !page.text.includes("Zivel Hollywood"));
    if (file === pricingFile) {
      const membershipLinks = links(page.querySelector("#memberships"));
      assert(membershipLinks.includes("https://app.clubready.com/JoinUs/15196/647719"));
      assert(membershipLinks.includes("https://app.clubready.com/JoinUs/15196/647718"));
      assert.equal(page.querySelector("h1").text, "Holiday Specials, Pricing & Memberships");
      for (const id of ["memberships", "services", "packages"]) {
        assert.equal(page.querySelector(`#${id}`).innerHTML, before.querySelector(`#${id}`).innerHTML);
      }
    } else {
      assert.equal(page.querySelector("h1").text, "HOLIDAY SPECIALS");
      assert(page.text.includes("460 Chapel Hills Dr Ste 120"));
      assert(links(page).includes("tel:+17195001638"));
      assert(links(page).some(link => link.includes("set_location=11779")));
    }
  }
  assert.deepEqual(r.gates, [{ citySlug: "briargate", bypass: true }]);
  const ungated = renderer();
  delete ungated.wrappers["@/components/location/PricingGateModal"];
  assert.equal((await ungated.render(pricingFile, p)).querySelector("#pg-firstName"), null);
});

test("Windermere uses the Buckhead layout with only its approved offers and pending checkout links", async () => {
  const r = renderer(), standard = renderer(true);
  const p = { state: "georgia", city: "windermere", locale: "en" };
  const data = r.source("src/components/location/holiday/holiday-offers");
  const mainOffers = data.getHolidayOffers(p.state, p.city);
  const pricingOffers = data.getHolidayPricingOffers(p.state, p.city);
  assert.equal(mainOffers.length, 3);
  assert.equal(pricingOffers.length, 5);
  assert.deepEqual(pricingOffers.slice(0, 3).map(o => o.price), ["$50", "$100", "$200"]);
  const giftLinks = [644563, 644566, 644567].map(id => `https://app.clubready.com/JoinUs/14944/${id}`);
  assert.deepEqual(pricingOffers.slice(0, 3).map(o => o.purchaseUrl), giftLinks);
  assert.equal(mainOffers[0].title, "6 Recovery Services");
  assert.equal(mainOffers[0].price, "$99");
  assert.equal(mainOffers[1].title, "BOGO Cryo Ultra-Lift & Firming Facials & Chin");
  assert.equal(mainOffers[1].price, "$150");
  const facialLink = "https://app.clubready.com/JoinUs/14944/657222";
  const recoveryLink = "https://app.clubready.com/JoinUs/14944/657223";
  assert.equal(mainOffers[0].purchaseUrl, recoveryLink);
  assert.equal(mainOffers[1].purchaseUrl, facialLink);
  for (const offer of [...mainOffers, ...pricingOffers]) {
    assert(fs.existsSync(`public${offer.image}`));
    assert(!offer.purchaseUrl || offer.purchaseUrl === "/locations/georgia/windermere/pricing" ||
      giftLinks.includes(offer.purchaseUrl) || [facialLink, recoveryLink].includes(offer.purchaseUrl));
  }
  for (const file of [mainFile, pricingFile]) {
    const page = await r.render(file, p), before = await standard.render(file, p);
    assert.deepEqual(schema(page), schema(before));
    assert.deepEqual(
      await r.source(file).generateMetadata({ params: Promise.resolve(p) }),
      await standard.source(file).generateMetadata({ params: Promise.resolve(p) }));
    const offers = page.querySelector('section[aria-label="Holiday offers"]');
    assert.equal(offers.querySelectorAll("article").length, file === mainFile ? 3 : 5);
    assert.equal(offers.querySelectorAll("button[disabled]").length, 0);
    assert.deepEqual(links(offers).filter(link => link.includes("clubready")),
      (file === mainFile ? [facialLink, recoveryLink] : [...giftLinks, facialLink, recoveryLink]).sort());
    assert.equal(offers.querySelector('[data-offer-id="windermere-facial-special"] .price').text, "$150");
    assert.equal(offers.querySelector(".disclaimer").text, data.HOLIDAY_OFFER_DISCLAIMER);
    assert(page.text.includes("Zivel Windermere"));
    if (file === pricingFile) {
      assert.equal(page.querySelector("h1").text, "Holiday Specials, Pricing & Memberships");
      for (const id of ["memberships", "services", "packages"]) {
        assert.equal(page.querySelector(`#${id}`).innerHTML, before.querySelector(`#${id}`).innerHTML);
      }
    } else {
      assert.equal(page.querySelector("h1").text, "HOLIDAY SPECIALS");
    }
  }
});

test("Metairie stages the approved holiday layout while retaining its own pricing and identity", async () => {
  const r = renderer(), standard = renderer(true);
  const p = { state: "louisiana", city: "metairie", locale: "en" };
  const data = r.source("src/components/location/holiday/holiday-offers");
  for (const getter of ["getHolidayOffers", "getHolidayPricingOffers"]) {
    const offers = data[getter](p.state, p.city);
    assert.equal(offers.length, getter === "getHolidayOffers" ? 3 : 6);
    for (const offer of offers) {
      assert(offer.id.startsWith("metairie-"));
      const isFiftyGiftCard = offer.id === "metairie-gift-card-1";
      const isHundredGiftCard = offer.id === "metairie-gift-card-2";
      const isTwoHundredGiftCard = offer.id === "metairie-gift-card-3";
      const isDayPass = offer.id === "metairie-recovery-special";
      const isSlimmingFacial = offer.id === "metairie-facial-special";
      const isHolidayMembership = offer.id === "metairie-additional-special";
      if (isHolidayMembership) {
        assert.equal(offer.title, "Holiday Membership Special");
        assert.equal(offer.description, "$99 first month, $150 after.");
        assert.equal(offer.additionalDescription, "Unlimited Recovery Services per Month.");
        assert.equal(offer.purchaseUrl, "https://app.clubready.com/JoinUs/14831/657535");
      }
      if (isSlimmingFacial) {
        assert.equal(offer.title, "Cryo Slimming & mini-Facial");
        assert.equal(offer.image,
          r.source("src/lib/data/location-service-images").getLocationServiceImage("metairie", "cryo-slimming"));
        assert.equal(offer.imageAlt, "Cryo slimming treatment at Zivel Metairie");
      }
      if (isDayPass) {
        assert.equal(offer.title, "Day Pass");
        assert.equal(offer.description, "3 Recovery Sessions");
      }
      if (isFiftyGiftCard || isHundredGiftCard || isTwoHundredGiftCard) {
        const spend = isFiftyGiftCard ? 50 : isHundredGiftCard ? 100 : 200;
        assert.equal(offer.description, `Spend $${spend} & get $${spend / 2} Promotional Holiday In-Store Credit`);
      }
      assert.equal(offer.price, isFiftyGiftCard ? "$50" : isHundredGiftCard ? "$100" : isTwoHundredGiftCard ? "$200" : isDayPass ? "$59" : isSlimmingFacial ? "$199" : isHolidayMembership ? "$99" : undefined);
      assert(!offer.purchaseUrl || offer.purchaseUrl === "/locations/louisiana/metairie/pricing" ||
        (isFiftyGiftCard && offer.purchaseUrl === "https://app.clubready.com/JoinUs/14831/657205") ||
        (isHundredGiftCard && offer.purchaseUrl === "https://app.clubready.com/JoinUs/14831/657526") ||
        (isTwoHundredGiftCard && offer.purchaseUrl === "https://app.clubready.com/JoinUs/14831/657527") ||
        (isDayPass && offer.purchaseUrl === "https://app.clubready.com/JoinUs/14831/640981") ||
        (isSlimmingFacial && offer.purchaseUrl === "https://app.clubready.com/JoinUs/14831/641166") ||
        (isHolidayMembership && offer.purchaseUrl === "https://app.clubready.com/JoinUs/14831/657535"));
      assert(fs.existsSync(`public${offer.image}`));
    }
  }
  for (const file of [mainFile, pricingFile]) {
    const page = await r.render(file, p), before = await standard.render(file, p);
    assert.deepEqual(schema(page), schema(before));
    assert.deepEqual(
      await r.source(file).generateMetadata({ params: Promise.resolve(p) }),
      await standard.source(file).generateMetadata({ params: Promise.resolve(p) }));
    const offers = page.querySelector('section[aria-label="Holiday offers"]');
    assert.equal(offers.querySelectorAll("article").length, file === mainFile ? 3 : 6);
    assert.equal(offers.querySelectorAll("button[disabled]").length, 0);
    const slimmingFacial = offers.querySelector('[data-offer-id="metairie-facial-special"]');
    assert(slimmingFacial.text.includes("Cryo Slimming & mini-Facial"));
    assert.equal(slimmingFacial.querySelector(".price").text, "$199");
    const dayPass = offers.querySelector('[data-offer-id="metairie-recovery-special"]');
    assert(dayPass.text.includes("Day Pass"));
    assert(dayPass.text.includes("3 Recovery Sessions"));
    assert.equal(dayPass.querySelector(".price").text, "$59");
    if (file === pricingFile) {
      const membership = offers.querySelector('[data-offer-id="metairie-additional-special"]');
      assert(membership.text.includes("$99 first month, $150 after."));
      assert(membership.text.includes("Unlimited Recovery Services per Month."));
      for (const spend of [50, 100, 200]) {
        assert(offers.text.includes(`Spend $${spend} & get $${spend / 2} Promotional Holiday In-Store Credit`));
      }
    }
    assert.deepEqual(links(offers).filter(link => link.includes("clubready")),
      file === mainFile ? ["https://app.clubready.com/JoinUs/14831/640981",
        "https://app.clubready.com/JoinUs/14831/641166"] : ["https://app.clubready.com/JoinUs/14831/640981",
        "https://app.clubready.com/JoinUs/14831/641166",
        "https://app.clubready.com/JoinUs/14831/657205",
        "https://app.clubready.com/JoinUs/14831/657526",
        "https://app.clubready.com/JoinUs/14831/657527",
        "https://app.clubready.com/JoinUs/14831/657535"]);
    assert.equal(offers.querySelector(".disclaimer").text, data.HOLIDAY_OFFER_DISCLAIMER);
    assert(!page.text.includes("Zivel Hollywood") && !page.text.includes("Zivel Buckhead"));
    if (file === mainFile) {
      assert.equal(page.querySelector("h1").text, "HOLIDAY SPECIALS");
      assert(page.text.includes("Zivel Metairie"));
      assert(page.text.includes("701 Metairie Rd suite 1b 201, Metairie, LA 70005"));
      assert(links(page).includes("tel:+15045197154"));
      assert(links(page).some(link => link.includes("set_location=11435")));
      assert(links(offers).includes("/locations/louisiana/metairie/pricing"));
    } else {
      assert.equal(page.querySelector("h1").text, "Holiday Specials, Pricing & Memberships");
      assert.equal(offers.querySelector(".price").text, "$50");
      assert(page.querySelector(".snowfall"));
      for (const id of ["memberships", "services", "packages"]) {
        assert.equal(page.querySelector(`#${id}`).innerHTML, before.querySelector(`#${id}`).innerHTML);
      }
      assert.deepEqual(page.querySelector('nav[aria-label="Pricing sections"]').querySelectorAll("a")
        .map(a => a.getAttribute("href")), ["#specials", "#memberships", "#services", "#packages"]);
    }
  }
  assert.deepEqual(r.gates, [{ citySlug: "metairie", bypass: true }]);
  const ungated = renderer();
  delete ungated.wrappers["@/components/location/PricingGateModal"];
  const pricing = await ungated.render(pricingFile, p);
  assert.equal(pricing.querySelector(".blur-xl"), null);
  assert.equal(pricing.querySelector("#pg-firstName"), null);
});

test("Hollywood stages holiday pages without borrowed offers or changes to regular business data", async () => {
  const r = renderer(), standard = renderer(true);
  const p = { state: "florida", city: "hollywood", locale: "en" };
  const data = r.source("src/components/location/holiday/holiday-offers");
  for (const getter of ["getHolidayOffers", "getHolidayPricingOffers"]) {
    const offers = data[getter](p.state, p.city);
    assert.equal(offers.length, getter === "getHolidayOffers" ? 3 : 6);
    for (const offer of offers) {
      assert(offer.id.startsWith("hollywood-"));
      const isFiftyGiftCard = offer.id === "hollywood-gift-card-1";
      const isHundredGiftCard = offer.id === "hollywood-gift-card-2";
      const isTwoHundredGiftCard = offer.id === "hollywood-gift-card-3";
      const isRecovery = offer.id === "hollywood-recovery-special";
      const isFacial = offer.id === "hollywood-facial-special";
      const isFacialPackage = offer.id === "hollywood-cryofacial-package";
      if (isRecovery) assert.equal(offer.title, "8 Is Great");
      if (isFacial) assert.equal(offer.title, "CryoFacial Deal");
      assert.equal(offer.price, isFiftyGiftCard ? "$50" : isHundredGiftCard ? "$100" : isTwoHundredGiftCard ? "$200" : isRecovery ? "$99" : isFacial ? "$159" : isFacialPackage ? "$625" : undefined);
      assert.equal(offer.description, getter === "getHolidayOffers" && offer.id === "hollywood-gift-cards"
        ? "Gift Cards • Premium Packages • Holiday Offers" : isRecovery ? "8 Recovery Services" : isFacial ? "CryoFacial session and 1 Day Pass" : isFacialPackage ? "Buy 5 Get 1 Free" : undefined);
      assert(!offer.purchaseUrl || offer.purchaseUrl === "/locations/florida/hollywood/pricing" ||
        (isFiftyGiftCard && offer.purchaseUrl === "https://app.clubready.com/JoinUs/14829/657202") ||
        (isHundredGiftCard && offer.purchaseUrl === "https://app.clubready.com/JoinUs/14829/657203") ||
        (isTwoHundredGiftCard && offer.purchaseUrl === "https://app.clubready.com/JoinUs/14829/657204") ||
        (isRecovery && offer.purchaseUrl === "https://app.clubready.com/JoinUs/14829/656726") ||
        (isFacial && offer.purchaseUrl === "https://app.clubready.com/JoinUs/14829/656834") ||
        (isFacialPackage && offer.purchaseUrl === "https://app.clubready.com/JoinUs/14829/656833"));
      assert(fs.existsSync(`public${offer.image}`));
    }
  }
  for (const file of [mainFile, pricingFile]) {
    const page = await r.render(file, p), before = await standard.render(file, p);
    assert.deepEqual(schema(page), schema(before));
    assert.deepEqual(
      await r.source(file).generateMetadata({ params: Promise.resolve(p) }),
      await standard.source(file).generateMetadata({ params: Promise.resolve(p) }));
    const offers = page.querySelector('section[aria-label="Holiday offers"]');
    assert.equal(offers.querySelectorAll("article").length, file === mainFile ? 3 : 6);
    assert.equal(offers.querySelectorAll("button[disabled]").length, 0);
    assert.deepEqual(links(offers).filter(link => link.includes("clubready")),
      file === mainFile ? ["https://app.clubready.com/JoinUs/14829/656726",
        "https://app.clubready.com/JoinUs/14829/656834"] : [
        "https://app.clubready.com/JoinUs/14829/656726",
        "https://app.clubready.com/JoinUs/14829/656833",
        "https://app.clubready.com/JoinUs/14829/656834",
        "https://app.clubready.com/JoinUs/14829/657202",
        "https://app.clubready.com/JoinUs/14829/657203",
        "https://app.clubready.com/JoinUs/14829/657204"]);
    assert.equal(offers.querySelector(".disclaimer").text, data.HOLIDAY_OFFER_DISCLAIMER);
    assert(!page.text.includes("Zivel Buckhead"));
    const recovery = offers.querySelector('[data-offer-id="hollywood-recovery-special"]');
    assert.equal(recovery.querySelector("h2").text, "8 Is Great");
    assert.equal(recovery.querySelector(".price").text, "$99");
    assert.equal(recovery.querySelector(".description").text, "8 Recovery Services");
    assert.equal(recovery.querySelector("a").getAttribute("href"),
      "https://app.clubready.com/JoinUs/14829/656726");
    const facial = offers.querySelector('[data-offer-id="hollywood-facial-special"]');
    assert.equal(facial.querySelector("h2").text, "CryoFacial Deal");
    assert.equal(facial.querySelector(".price").text, "$159");
    assert.equal(facial.querySelector(".description").text, "CryoFacial session and 1 Day Pass");
    assert.equal(facial.querySelector("a").getAttribute("href"),
      "https://app.clubready.com/JoinUs/14829/656834");
    if (file === mainFile) {
      assert.equal(page.querySelector("h1").text, "HOLIDAY SPECIALS");
      assert(page.text.includes("3361 Sheridan St, Hollywood, FL 33021"));
      assert(links(page).includes("tel:+17542178177"));
      assert(links(page).some(link => link.includes("set_location=11433")));
      assert(links(offers).includes("/locations/florida/hollywood/pricing"));
    } else {
      assert.equal(page.querySelector("h1").text, "Holiday Specials, Pricing & Memberships");
      const facialPackage = offers.querySelector('[data-offer-id="hollywood-cryofacial-package"]');
      assert.equal(facialPackage.querySelector("h2").text, "CryoFacial Special");
      assert.equal(facialPackage.querySelector(".price").text, "$625");
      assert.equal(facialPackage.querySelector(".description").text, "Buy 5 Get 1 Free");
      assert.equal(facialPackage.querySelector("a").getAttribute("href"),
        "https://app.clubready.com/JoinUs/14829/656833");
      assert.equal(facialPackage.querySelector("img").getAttribute("src"),
        data.HOLLYWOOD_HOLIDAY_OFFERS[1].image);
      assert.equal(offers.querySelector(".price").text, "$50");
      assert.equal(offers.querySelectorAll(".price")[1].text, "$100");
      assert.equal(offers.querySelectorAll(".price")[2].text, "$200");
      assert(page.querySelector(".snowfall"));
      for (const id of ["memberships", "services", "packages"]) {
        assert.equal(page.querySelector(`#${id}`).innerHTML, before.querySelector(`#${id}`).innerHTML);
      }
      assert.deepEqual(page.querySelector('nav[aria-label="Pricing sections"]').querySelectorAll("a")
        .map(a => a.getAttribute("href")), ["#specials", "#memberships", "#services", "#packages"]);
    }
  }
  assert.deepEqual(r.gates, [{ citySlug: "hollywood", bypass: true }]);
  const ungated = renderer();
  delete ungated.wrappers["@/components/location/PricingGateModal"];
  const pricing = await ungated.render(pricingFile, p);
  assert.equal(pricing.querySelector(".blur-xl"), null);
  assert.equal(pricing.querySelector("#pg-firstName"), null);
});

test("Fayetteville stages the standard holiday layout without unapproved prices or purchase links", async () => {
  const r = renderer(), standard = renderer(true);
  const p = { state: "arkansas", city: "fayetteville", locale: "en" };
  const data = r.source("src/components/location/holiday/holiday-offers");
  for (const getter of ["getHolidayOffers", "getHolidayPricingOffers"]) {
    const offers = data[getter](p.state, p.city);
    assert.equal(offers.length, getter === "getHolidayOffers" ? 3 : 6);
    assert(!offers.some(offer => offer.id === "fayetteville-additional-special"));
    for (const offer of offers) {
      assert(offer.id.startsWith("fayetteville-"));
      const suppliedGiftCards = {
        "fayetteville-gift-card-1": ["$50", "https://app.clubready.com/JoinUs/14943/657179"],
        "fayetteville-gift-card-2": ["$100", "https://app.clubready.com/JoinUs/14943/657180"],
        "fayetteville-gift-card-3": ["$200", "https://app.clubready.com/JoinUs/14943/657181"],
        "fayetteville-recovery-special": ["$99", "https://app.clubready.com/JoinUs/14943/657182"],
        "fayetteville-soothe-special": ["$99", "https://app.clubready.com/JoinUs/14943/657183"],
        "fayetteville-bogo-cryofacial": ["$150", "https://app.clubready.com/JoinUs/14943/657201"],
      };
      const supplied = suppliedGiftCards[offer.id];
      assert.equal(offer.price, supplied?.[0]);
      if (offer.id === "fayetteville-recovery-special") assert.equal(offer.description, "6 Recovery Services");
      if (offer.id === "fayetteville-bogo-cryofacial") {
        assert.equal(offer.title, "BOGO CryoFacial");
        assert.equal(offer.description, "Buy One/Give One");
        assert.equal(offer.image, r.source("src/lib/data/location-service-images")
          .getLocationServiceImage("fayetteville", "cryo-lift-facial"));
      }
      if (offer.id === "fayetteville-soothe-special") {
        assert.equal(offer.title, "Cryo Soothe Special");
        assert.equal(offer.description, "3 Cryo Soothe Sessions");
        assert.equal(offer.image, r.source("src/lib/data/location-service-images")
          .getLocationServiceImage("fayetteville", "cryo-soothe"));
        assert.equal(offer.imageAlt, "Cryo Soothe treatment at Zivel Fayetteville");
      }
      assert(!offer.purchaseUrl || offer.purchaseUrl === "/locations/arkansas/fayetteville/pricing" ||
        offer.purchaseUrl === supplied?.[1]);
      assert(fs.existsSync(`public${offer.image}`));
      assert(!offer.image.includes("dryfloat"));
      if (["fayetteville-gift-card-1", "fayetteville-gift-cards", "fayetteville-recovery-special"].includes(offer.id)) {
        const isGiftCard = offer.id !== "fayetteville-recovery-special";
        assert.equal(offer.image, r.source("src/lib/data/location-service-images")
          .getLocationServiceImage("fayetteville", isGiftCard ? "red-light-therapy" : "infrared-sauna"));
        assert.equal(offer.imageAlt, `${isGiftCard ? "Red light therapy" : "Infrared sauna"} at Zivel Fayetteville`);
      }
    }
  }
  for (const file of [mainFile, pricingFile]) {
    const page = await r.render(file, p), before = await standard.render(file, p);
    assert.deepEqual(schema(page), schema(before));
    assert.deepEqual(
      await r.source(file).generateMetadata({ params: Promise.resolve(p) }),
      await standard.source(file).generateMetadata({ params: Promise.resolve(p) }));
    const offers = page.querySelector('section[aria-label="Holiday offers"]');
    assert.equal(offers.querySelectorAll("article").length, file === mainFile ? 3 : 6);
    assert.equal(offers.querySelectorAll("button[disabled]").length, 0);
    assert.deepEqual(links(offers).filter(link => link.includes("clubready")),
      file === mainFile ? ["https://app.clubready.com/JoinUs/14943/657182",
        "https://app.clubready.com/JoinUs/14943/657183"] : ["https://app.clubready.com/JoinUs/14943/657179",
        "https://app.clubready.com/JoinUs/14943/657180",
        "https://app.clubready.com/JoinUs/14943/657181",
        "https://app.clubready.com/JoinUs/14943/657182",
        "https://app.clubready.com/JoinUs/14943/657183",
        "https://app.clubready.com/JoinUs/14943/657201"]);
    if (file === mainFile) assert.equal(offers.querySelector(".price").text, "$99");
    else {
      assert.equal(offers.querySelector(".price").text, "$50");
      assert.deepEqual(offers.querySelectorAll(".price").map(price => price.text), ["$50", "$100", "$200", "$99", "$99", "$150"]);
    }
    assert.equal(offers.querySelectorAll(".disclaimer").length, 1);
    assert.equal(offers.querySelector(".disclaimer").text, data.HOLIDAY_OFFER_DISCLAIMER);
    if (file === mainFile) {
      assert.equal(page.querySelector("h1").text, "HOLIDAY SPECIALS");
      assert(page.text.includes("Zivel Fayetteville"));
      assert(page.text.includes("3484 W Wedington Dr Suite 5, Fayetteville, AR 72704"));
      assert(links(page).includes("tel:+14798004443"));
      assert(links(page).some(link => link.includes("set_location=11616")));
      assert(links(offers).includes("/locations/arkansas/fayetteville/pricing"));
    } else {
      assert.equal(page.querySelector("h1").text, "Holiday Specials, Pricing & Memberships");
      assert(page.querySelector(".snowfall"));
      for (const id of ["memberships", "services", "packages"]) {
        assert.equal(page.querySelector(`#${id}`).innerHTML, before.querySelector(`#${id}`).innerHTML);
      }
      assert.deepEqual(page.querySelector('nav[aria-label="Pricing sections"]').querySelectorAll("a")
        .map(a => a.getAttribute("href")), ["#specials", "#memberships", "#services", "#packages"]);
    }
  }
  assert.deepEqual(r.gates, [{ citySlug: "fayetteville", bypass: true }]);
  const ungated = renderer();
  delete ungated.wrappers["@/components/location/PricingGateModal"];
  const pricing = await ungated.render(pricingFile, p);
  assert.equal(pricing.querySelector(".blur-xl"), null);
  assert.equal(pricing.querySelector("#pg-firstName"), null);
});

test("All holiday gift cards show usage copy without replacing existing descriptions", async () => {
  const r = renderer();
  const { locations } = r.source("src/lib/data/locations");
  const { isHolidayLocation } = r.source("src/components/location/holiday/holiday-location-config");
  const data = r.source("src/components/location/holiday/holiday-offers");
  let count = 0;
  for (const { stateSlug: state, citySlug: city } of locations) {
    if (!isHolidayLocation(state, city)) continue;
    const page = await r.render(pricingFile, { state, city, locale: "en" });
    const cards = page.querySelector('section[aria-label="Holiday offers"]').querySelectorAll("article");
    for (const offer of data.getHolidayPricingOffers(state, city)) {
      const card = cards.find(c => c.getAttribute("data-offer-id") === offer.id);
      const usage = card.querySelector(".giftCardUsage");
      if (offer.title.toLowerCase() !== "gift card") {
        assert(!usage, offer.id);
        continue;
      }
      assert.equal(usage?.text, "For any Recovery or Premium service or package.", offer.id);
      if (offer.description) assert(card.querySelector(".description").text.includes(offer.description));
      if (offer.additionalDescription) assert(card.querySelector(".description").text.includes(offer.additionalDescription));
      count++;
    }
  }
  assert.equal(count, 39);
});

test("Holiday financing appears only on eligible facial and slimming packages", async () => {
  const r = renderer();
  const { locations } = r.source("src/lib/data/locations");
  const { isHolidayLocation } = r.source("src/components/location/holiday/holiday-location-config");
  const data = r.source("src/components/location/holiday/holiday-offers");
  const expectedIds = [
    "hollywood-cryofacial-package", "riverton-body-contouring-five-pack",
    "newport-cryofacial-3-sessions", "newport-cryofacial-6-sessions", "newport-cryofacial-10-sessions",
    "newport-slimming-special-1", "newport-slimming-special-2", "newport-slimming-special-3",
  ];
  const seen = [];
  for (const location of locations) {
    const { stateSlug: state, citySlug: city } = location;
    if (!isHolidayLocation(state, city)) continue;
    assert(data.getHolidayOffers(state, city).every(o => !o.secondaryAction), `${city} main page unchanged`);
    const configured = data.getHolidayPricingOffers(state, city);
    for (const offer of configured) {
      assert.equal(Boolean(offer.secondaryAction), expectedIds.includes(offer.id), offer.id);
    }
    const page = await r.render(pricingFile, { state, city, locale: "en" });
    for (const card of page.querySelector('section[aria-label="Holiday offers"]').querySelectorAll("article")) {
      const id = card.getAttribute("data-offer-id");
      const cherry = card.querySelectorAll("a").find(a => a.getAttribute("href").startsWith("https://pay.withcherry.com/"));
      assert.equal(Boolean(cherry), expectedIds.includes(id), id);
      if (!cherry) continue;
      assert(cherry.text.includes("Buy Now Pay Later"));
      assert.equal(cherry.getAttribute("href"), "https://pay.withcherry.com/zivel?utm_source=merchant&utm_medium=website_floating_estimator");
      assert.equal(cherry.getAttribute("target"), "_blank");
      assert(cherry.getAttribute("rel").includes("noopener"));
      assert(card.querySelectorAll("a").some(a => a.getAttribute("href").includes("clubready")));
      seen.push(id);
    }
  }
  assert.deepEqual(seen.sort(), expectedIds.sort());
});

test("All holiday location overview cards use the approved gifts copy and their own pricing links", async () => {
  const r = renderer();
  const { locations } = r.source("src/lib/data/locations");
  const { isHolidayLocation, hasEvergreenMainPage } = r.source("src/components/location/holiday/holiday-location-config");
  let count = 0;
  for (const location of locations) {
    if (!isHolidayLocation(location.stateSlug, location.citySlug)) continue;
    if (hasEvergreenMainPage(location.stateSlug, location.citySlug)) continue;
    const page = await r.render(mainFile, { state: location.stateSlug, city: location.citySlug, locale: "en" });
    const card = page.querySelector('section[aria-label="Holiday offers"]').querySelectorAll("article")[2];
    assert.equal(card.querySelector("h2").text, "GIFTS & EXCLUSIVE DEALS", location.citySlug);
    assert.equal(card.querySelector(".description").text, "Gift Cards • Premium Packages • Holiday Offers", location.citySlug);
    assert(card.querySelector("a").text.includes("Explore Holiday Gifts"), location.citySlug);
    assert.equal(card.querySelector("a").getAttribute("href"), `/locations/${location.stateSlug}/${location.citySlug}/pricing`);
    count++;
  }
  assert.equal(count, 10);
});

test("Newport restores its saved grouped holiday pages without changing regular pricing", async () => {
  const r = renderer(), standard = renderer(true);
  const p = { state: "kentucky", city: "newport", locale: "en" };
  const data = r.source("src/components/location/holiday/holiday-offers");
  const savedLinks = ["645666", "645670", "645672", "645674", "645675", "645679", "656490", "657057", "657058", "657705", "657707", "657759"]
    .map(id => `https://app.clubready.com/JoinUs/14833/${id}`);
  const pricingOffers = data.getHolidayPricingOffers(p.state, p.city);
  assert.equal(pricingOffers.length, 12);
  assert.deepEqual(pricingOffers.slice(0, 3).map(o => o.price), ["$50", "$100", "$200"]);
  assert(pricingOffers.slice(0, 3).every(o => !o.description));
  assert.equal(pricingOffers[4].title, "Recovery Special");
  assert.equal(pricingOffers[4].description, "5 Services");
  assert.equal(pricingOffers[4].price, "$149");
  assert.equal(pricingOffers[4].image, pricingOffers[0].image, "Use Newport's sauna image");
  assert.equal(pricingOffers[5].title, "Recovery Special");
  assert.equal(pricingOffers[5].description, "8 Services");
  assert.equal(pricingOffers[5].image, pricingOffers[1].image, "Use Newport's float image");
  assert.equal(pricingOffers[5].imageAlt, "Dry float recovery at Zivel Newport");
  assert.equal(pricingOffers[5].purchaseUrl, "https://app.clubready.com/JoinUs/14833/657759");
  assert.equal(pricingOffers[5].price, "$199");
  assert.deepEqual(pricingOffers.slice(6, 9).map(o => o.title),
    ["CRYOFACIAL", "CRYOFACIAL", "CRYOFACIAL"]);
  assert.deepEqual(pricingOffers.slice(6, 9).map(o => o.description),
    ["3 Sessions", "6 Sessions", "10 Sessions"]);
  assert.deepEqual(pricingOffers.slice(6, 9).map(o => o.price), ["$405", "$720", "$990"]);
  assert.deepEqual(pricingOffers.slice(6, 9).map(o => o.regularPrice), ["$450", "$900", "$1,500"]);
  assert.deepEqual(pricingOffers.slice(9).map(o => o.regularPrice), ["$1,050", "$2,100", "$3,500"]);
  assert.equal(pricingOffers[9].title, "Cryo Slimming Special");
  assert.equal(pricingOffers[9].description, "3 Cryo Slimming Sessions");
  assert.equal(pricingOffers[9].price, "$840");
  assert.equal(pricingOffers[9].purchaseUrl, "https://app.clubready.com/JoinUs/14833/645666");
  assert.equal(pricingOffers[10].title, "Cryo Slimming Special");
  assert.equal(pricingOffers[10].description, "6 Cryo Slimming Sessions");
  assert.equal(pricingOffers[10].price, "$1,410");
  assert.equal(pricingOffers[10].purchaseUrl, "https://app.clubready.com/JoinUs/14833/645674");
  assert.equal(pricingOffers[11].title, "Cryo Slimming Special");
  assert.equal(pricingOffers[11].description, "10 Cryo Slimming Sessions");
  assert.equal(pricingOffers[11].price, "$1,990");
  assert.equal(pricingOffers[11].purchaseUrl, "https://app.clubready.com/JoinUs/14833/645675");
  assert(pricingOffers.slice(9).every(o => o.image === pricingOffers[2].image));
  assert(pricingOffers.every(o => fs.existsSync(`public${o.image}`)));
  for (const file of [mainFile, pricingFile]) {
    const page = await r.render(file, p), before = await standard.render(file, p);
    const offers = page.querySelector('section[aria-label="Holiday offers"]');
    assert.equal(offers.querySelectorAll("article").length, file === mainFile ? 3 : 12);
    assert.deepEqual(offers.querySelectorAll(".regularPrice del").map(el => el.text),
      file === pricingFile ? ["$450", "$900", "$1,500", "$1,050", "$2,100", "$3,500"] : []);
    assert.equal(offers.querySelectorAll("button[disabled]").length, 0);
    const cherryUrl = "https://pay.withcherry.com/zivel?utm_source=merchant&utm_medium=website_floating_estimator";
    const cherryButtons = offers.querySelectorAll("a").filter(a => a.getAttribute("href") === cherryUrl);
    assert.equal(cherryButtons.length, file === pricingFile ? 6 : 0);
    if (file === pricingFile) {
      for (const [index, card] of offers.querySelectorAll("article").entries()) {
        const cherry = card.querySelectorAll("a").find(a => a.getAttribute("href") === cherryUrl);
        assert.equal(Boolean(cherry), index >= 6);
        if (cherry) {
          assert(cherry.text.includes("Buy Now Pay Later"));
          assert.equal(cherry.getAttribute("target"), "_blank");
          assert(cherry.getAttribute("rel").includes("noopener"));
          assert(card.querySelectorAll("a").some(a => a.getAttribute("href").includes("clubready")));
        }
      }
    }
    assert.deepEqual(links(offers).filter(link => link.includes("clubready")),
      file === mainFile ? ["https://app.clubready.com/JoinUs/14833/652095", "https://app.clubready.com/JoinUs/14833/657705"] : savedLinks);
    const slimming = offers.querySelectorAll("article")[file === mainFile ? 1 : 5];
    assert.equal(slimming.querySelector("h2").text, file === mainFile ? "Cryo Slimming" : "Recovery Special");
    assert.equal(slimming.text.includes("8 Services"), file === pricingFile);
    assert(slimming.querySelector(`a[href="https://app.clubready.com/JoinUs/14833/${file === mainFile ? "652095" : "657759"}"]`));
    assert(slimming.text.includes("$199"));
    assert.equal(slimming.querySelector("img").getAttribute("src"), pricingOffers[file === mainFile ? 2 : 5].image);
    assert(!slimming.text.toLowerCase().includes("facial"));
    assert(!offers.text.includes("Single Slimming and Facial"));
    assert(!offers.text.includes("BOGO Cryo Facial/Double Chin"));
    const recovery = offers.querySelectorAll("article")[file === mainFile ? 0 : 3];
    assert.equal(recovery.querySelector("h2").text, "Recovery Special");
    assert(recovery.text.includes("3 Recovery Services"));
    assert(recovery.text.includes("$99"));
    assert(!offers.text.includes("Riverton"));
    if (file === pricingFile) {
      assert.deepEqual(offers.querySelectorAll(".groupHeading").map(h => h.text),
        ["Gift Cards", "Service Specials", "Holiday Specials for Facials & Slimmings"]);
      assert(!offers.text.includes("Membership Specials"));
      assert.equal(offers.querySelector(".groupDescription"), null);
      for (const id of ["memberships", "services", "packages"]) {
        assert.equal(page.querySelector(`#${id}`).innerHTML, before.querySelector(`#${id}`).innerHTML);
      }
    } else {
      assert(!offers.text.includes("$149"));
      assert(page.text.includes("Zivel Newport"));
      assert(links(offers).includes("/locations/kentucky/newport/pricing"));
    }
    assert.deepEqual(schema(page), schema(before), "Preserve Newport's existing schema");
    const meta = await r.source(file).generateMetadata({ params: Promise.resolve(p) });
    const standardMeta = await standard.source(file).generateMetadata({ params: Promise.resolve(p) });
    assert.deepEqual(meta, standardMeta, "Preserve Newport metadata");
  }
  assert.deepEqual(r.gates, [{ citySlug: "newport", bypass: true }]);
});

test("Riverton uses approved holiday offers and preserves local data", async () => {
  const r = renderer(), standard = renderer(true);
  const p = { state: "utah", city: "riverton", locale: "en" };
  const data = r.source("src/components/location/holiday/holiday-offers");
  const fields = offers => offers.map(({ title, price, description, action }) =>
    ({ title, price, description, action }));
  for (const getter of ["getHolidayOffers", "getHolidayPricingOffers"]) {
    const expected = fields(data[getter]("georgia", "buckhead"));
    expected[getter === "getHolidayOffers" ? 0 : 3].title = "Black Friday Great Eight";
    expected[getter === "getHolidayOffers" ? 0 : 3].description = "8 Recovery Services";
    if (getter === "getHolidayPricingOffers") {
      expected[0].description = "A Little Recharge";
      expected[1].description = "Self-Care Escape";
      expected[2].description = "Premium Retreat";
      expected[2].price = "$300";
      expected[5].title = "5 Pack Body Contouring";
      expected[5].price = undefined;
      expected[5].description = "50% OFF";
      expected.push(
        { title: "Core", price: "$99", description: "8 Recovery Services", action: "Buy Now" },
        { title: "Premier", price: "$150", description: "20 Recovery Services", action: "Buy Now" },
        { title: "Platinum", price: "$250", description: "30 Recovery Services, 1 CryoFacial, 1 Cryo Soothe", action: "Buy Now" },
      );
    }
    assert.deepEqual(fields(data[getter](p.state, p.city)), expected);
  }
  for (const file of [mainFile, pricingFile]) {
    const page = await r.render(file, p), before = await standard.render(file, p);
    assert.deepEqual(schema(page), schema(before));
    assert(page.text.includes("Zivel Riverton"));
    const offers = page.querySelector('section[aria-label="Holiday offers"]');
    const cards = offers.querySelectorAll("article");
    assert.equal(cards.length, file === mainFile ? 3 : 9);
    assert.deepEqual(offers.querySelectorAll(".groupHeading").map(heading => heading.text),
      file === mainFile ? [] : ["Gift Cards", "Service Specials", "Membership Specials"]);
    if (file === pricingFile) {
      assert.deepEqual(offers.querySelector(".offers").childNodes
        .filter(node => node.tagName).map(node => node.tagName),
        ["H2", "ARTICLE", "ARTICLE", "ARTICLE", "H2", "ARTICLE", "ARTICLE", "ARTICLE",
          "H2", "P", "ARTICLE", "ARTICLE", "ARTICLE"]);
      assert.equal(offers.querySelector(".groupDescription").text,
        '50% Off Membership 1st Month: Code "blackfriday" at checkout');
    }
    assert.equal(offers.querySelectorAll("button[disabled]").length, 0);
    assert.deepEqual(links(offers).filter(link => link.includes("clubready")),
      [
        "https://app.clubready.com/JoinUs/14841/636149",
        "https://app.clubready.com/JoinUs/14841/656959",
        ...(file === mainFile ? [] : [
        "https://app.clubready.com/JoinUs/14841/644442",
        "https://app.clubready.com/JoinUs/14841/649000",
        "https://app.clubready.com/JoinUs/14841/649001",
        "https://app.clubready.com/JoinUs/14841/649002",
        "https://app.clubready.com/JoinUs/14841/656908",
        "https://app.clubready.com/JoinUs/14841/656909",
        "https://app.clubready.com/JoinUs/14841/656910",
        ]),
      ].sort(), "Only Riverton’s supplied checkout links");
    const recovery = cards[file === mainFile ? 0 : 3];
    assert.equal(recovery.querySelector("h2").text, "Black Friday Great Eight");
    assert.equal(recovery.querySelector(".description").text, "8 Recovery Services");
    assert.equal(recovery.querySelector(".price").text, "$99");
    assert.equal(recovery.querySelector("a").getAttribute("href"),
      "https://app.clubready.com/JoinUs/14841/656959");
    assert(recovery.querySelector("a").text.includes("Buy Now"));
    const facial = cards[file === mainFile ? 1 : 4];
    assert.equal(facial.querySelector("a").getAttribute("href"),
      "https://app.clubready.com/JoinUs/14841/636149");
    assert(facial.querySelector("a").text.includes("Buy Now"));
    assert(!offers.text.includes("Zivel Buckhead"));
    assert.equal(offers.querySelector(".disclaimer").text, data.HOLIDAY_OFFER_DISCLAIMER);
    if (file === mainFile) {
      assert.equal(page.querySelector("#location-hero-title").text, "HOLIDAY SPECIALS");
      assert.equal(cards[2].querySelector("h2").text, "GIFTS & EXCLUSIVE DEALS");
      assert.equal(cards[2].querySelector("a").getAttribute("href"), "/locations/utah/riverton/pricing");
      assert(page.text.includes("2722 W 12600 S #1, Riverton, UT 84065"));
      for (const link of links(before).filter(link => link.includes("clubready") || link.startsWith("tel:"))) {
        assert(links(page).includes(link), `Preserve Riverton booking/contact destination: ${link}`);
      }
      assert(links(page).some(link => link.includes("set_location=11445")));
      assert(page.text.includes("2026 Best of SLC Winner"));
    } else {
      const giftCards = [
        ["$50", "A Little Recharge", "2 Recovery Services", "656908"],
        ["$100", "Self-Care Escape", "4 Recovery Serices", "656909"],
        ["$300", "Premium Retreat", "2 Premium Serices", "656910"],
      ];
      giftCards.forEach(([price, description, additionalDescription, checkout], index) => {
        assert.equal(cards[index].querySelector(".price").text, price);
        assert.deepEqual(cards[index].querySelector(".descriptionCompact").querySelectorAll("span").map(span => span.text),
          [description, additionalDescription]);
        assert.equal(cards[index].querySelector("a").getAttribute("href"),
          `https://app.clubready.com/JoinUs/14841/${checkout}`);
        assert(cards[index].querySelector("a").text.includes("Buy Now"));
      });
      assert.equal(offers.querySelectorAll(".descriptionCompact").length, 4);
      assert.equal(page.querySelector("h1").text, "Holiday Specials, Pricing & Memberships");
      assert.equal(cards[5].querySelector("h2").text, "5 Pack Body Contouring");
      assert.equal(cards[5].querySelector(".price"), null);
      assert.deepEqual(cards[5].querySelector(".descriptionCompact").querySelectorAll("span").map(span => span.text),
        ["50% OFF", "use code blackfriday at checkout"]);
      assert.equal(cards[5].querySelector("a").getAttribute("href"),
        "https://app.clubready.com/JoinUs/14841/644442");
      assert.equal(cards[5].querySelector("img").getAttribute("src"),
        r.source("src/lib/data/location-service-images").getLocationServiceImage("riverton", "cryo-slimming"));
      [
        ["Core", "8 Recovery Services", "649002", "cryotherapy", "$99"],
        ["Premier", "20 Recovery Services", "649001", "red-light-therapy", "$150"],
        ["Platinum", "30 Recovery Services, 1 CryoFacial, 1 Cryo Soothe", "649000", "cryo-soothe", "$250"],
      ].forEach(([title, description, checkout, service, price], index) => {
        const card = cards[index + 6];
        assert.equal(card.querySelector("h2").text, title);
        assert.equal(card.querySelector(".description").text, description);
        assert.equal(card.querySelector(".price").text, price);
        assert.equal(card.querySelector("a").getAttribute("href"),
          `https://app.clubready.com/JoinUs/14841/${checkout}`);
        assert.equal(card.querySelector("img").getAttribute("src"),
          r.source("src/lib/data/location-service-images").getLocationServiceImage("riverton", service));
      });
      for (const id of ["memberships", "services", "packages"]) {
        assert.equal(page.querySelector(`#${id}`).innerHTML, before.querySelector(`#${id}`).innerHTML);
      }
      assert.deepEqual(page.querySelector('nav[aria-label="Pricing sections"]').querySelectorAll("a")
        .map(a => a.getAttribute("href")), ["#specials", "#memberships", "#services"]);
      assert(page.querySelector("#packages").hasAttribute("hidden"));
      assert(page.querySelector(".snowfall"));
    }
  }
  assert.deepEqual(r.gates, [{ citySlug: "riverton", bypass: true }]);
  const ungated = renderer();
  delete ungated.wrappers["@/components/location/PricingGateModal"];
  const pricing = await ungated.render(pricingFile, p);
  const memberships = pricing.querySelector("#memberships");
  assert(!memberships.text.includes("Elite"));
  assert(!memberships.text.includes("$175"));
  assert(memberships.text.includes("$59"));
  assert(memberships.text.includes("4 Recovery Sessions/Month"));
  assert(!memberships.text.includes("6 Recovery Sessions/Month"));
  assert(memberships.querySelector('a[href="https://app.clubready.com/JoinUs/14841/647045"]'));
  assert.equal(pricing.querySelector(".blur-xl"), null);
  assert.equal(pricing.querySelector("#pg-firstName"), null);
});

test("Bentonville matches Rogers offers without borrowing checkout links or changing regular data", async () => {
  const r = renderer(), standard = renderer(true);
  const p = { state: "arkansas", city: "bentonville", locale: "en" };
  const data = r.source("src/components/location/holiday/holiday-offers");
  const fields = offers => offers.map(({ title, price, description, action }) =>
    ({ title, price, description, action }));
  for (const getter of ["getHolidayOffers", "getHolidayPricingOffers"]) {
    assert.deepEqual(fields(data[getter](p.state, p.city)), fields(data[getter]("arkansas", "rogers")));
  }
  // Main page is the original design with this studio's own details.
  const main = await r.render(mainFile, p);
  assert.equal(main.querySelector("h1").text.trim(), "Zivel Bentonville");
  assert.equal(main.querySelector('section[aria-label="Holiday offers"]'), null);
  assert(main.text.includes("(479) 481-5990") && !main.text.includes("Zivel Parker"));
  for (const file of [pricingFile]) {
    const page = await r.render(file, p), before = await standard.render(file, p);
    assert.deepEqual(schema(page), schema(before));
    assert(page.text.includes("Zivel Bentonville"));
    const offers = page.querySelector('section[aria-label="Holiday offers"]');
    const cards = offers.querySelectorAll("article");
    assert.equal(cards.length, file === mainFile ? 3 : 6);
    assert.equal(offers.querySelectorAll("button[disabled]").length, 0);
    assert.deepEqual(links(offers).filter(link => link.includes("clubready")), [
      "https://app.clubready.com/JoinUs/14839/656925",
      ...(file === pricingFile ? ["https://app.clubready.com/JoinUs/14839/656927"] : []),
      "https://app.clubready.com/JoinUs/14839/656931",
      ...(file === pricingFile ? [
        "https://app.clubready.com/JoinUs/14839/656950",
        "https://app.clubready.com/JoinUs/14839/656951",
        "https://app.clubready.com/JoinUs/14839/656952",
      ] : []),
    ], "Only Bentonville’s supplied checkout links");
    const recovery = cards[file === mainFile ? 0 : 3];
    assert.equal(recovery.querySelector("a").getAttribute("href"),
      "https://app.clubready.com/JoinUs/14839/656931");
    assert(recovery.querySelector("a").text.includes("Buy Now"));
    const facial = cards[file === mainFile ? 1 : 4];
    assert.equal(facial.querySelector("a").getAttribute("href"),
      "https://app.clubready.com/JoinUs/14839/656925");
    assert(facial.querySelector("a").text.includes("Buy Now"));
    assert(!offers.text.includes("Zivel Rogers"));
    assert.equal(offers.querySelector(".disclaimer").text, data.HOLIDAY_OFFER_DISCLAIMER);
    if (file === mainFile) {
      assert.equal(page.querySelector("#location-hero-title").text, "HOLIDAY SPECIALS");
      assert.equal(cards[2].querySelector("a").getAttribute("href"),
        "/locations/arkansas/bentonville/pricing");
      for (const link of links(before).filter(link => link.includes("clubready") || link.startsWith("tel:"))) {
        assert(links(page).includes(link), `Preserve Bentonville booking/contact destination: ${link}`);
      }
    } else {
      for (const [index, amount, checkout] of [[0, 50, "656950"], [1, 100, "656951"], [2, 200, "656952"]]) {
        assert.equal(cards[index].querySelector(".price").text, `$${amount}`);
        assert.equal(cards[index].querySelector("a").getAttribute("href"),
          `https://app.clubready.com/JoinUs/14839/${checkout}`);
        assert(cards[index].querySelector("a").text.includes("Buy Now"));
      }
      assert.equal(page.querySelector("h1").text, "New Year Specials, Pricing & Memberships");
      assert.equal(cards[5].querySelector("h2").text, "BOGO BODY CONTOURING");
      assert.equal(cards[5].querySelector(".price").text, "$350");
      assert.equal(cards[5].querySelector("a").getAttribute("href"),
        "https://app.clubready.com/JoinUs/14839/656927");
      assert(cards[5].querySelector("a").text.includes("Buy Now"));
      assert.equal(cards[5].querySelector("img").getAttribute("src"),
        r.source("src/lib/data/location-service-images").getLocationServiceImage("bentonville", "cryo-slimming"));
      for (const id of ["memberships", "services", "packages"]) {
        assert.equal(page.querySelector(`#${id}`).innerHTML, before.querySelector(`#${id}`).innerHTML);
      }
      assert.deepEqual(page.querySelector('nav[aria-label="Pricing sections"]').querySelectorAll("a")
        .map(a => a.getAttribute("href")), ["#specials", "#memberships", "#services", "#packages"]);
      assert.equal(page.querySelector(".snowfall"), null);
      assert.equal(page.querySelector(".bow"), null);
    }
  }
  assert.deepEqual(r.gates, [{ citySlug: "bentonville", bypass: true }]);
  const ungated = renderer();
  delete ungated.wrappers["@/components/location/PricingGateModal"];
  const pricing = await ungated.render(pricingFile, p);
  assert.equal(pricing.querySelector(".blur-xl"), null);
  assert.equal(pricing.querySelector("#pg-firstName"), null);
});

test("Rogers uses Buckhead offers with pending checkout links and preserves studio data", async () => {
  const r = renderer(), standard = renderer(true);
  const p = { state: "arkansas", city: "rogers", locale: "en" };
  const data = r.source("src/components/location/holiday/holiday-offers");
  const fields = offers => offers.map(({ title, price, description, action }) =>
    ({ title, price, description, action }));
  for (const getter of ["getHolidayOffers", "getHolidayPricingOffers"]) {
    const expected = fields(data[getter]("georgia", "buckhead"));
    if (getter === "getHolidayPricingOffers") {
      expected[5].title = "BOGO BODY CONTOURING";
      expected[5].price = "$350";
    }
    assert.deepEqual(fields(data[getter](p.state, p.city)), expected);
  }
  // Main page is the original design with this studio's own details.
  const main = await r.render(mainFile, p);
  assert.equal(main.querySelector("h1").text.trim(), "Zivel Rogers");
  assert.equal(main.querySelector('section[aria-label="Holiday offers"]'), null);
  assert(main.text.includes("(479) 519-4417") && !main.text.includes("Zivel Parker"));
  for (const file of [pricingFile]) {
    const page = await r.render(file, p), before = await standard.render(file, p);
    assert.deepEqual(schema(page), schema(before));
    assert(page.text.includes("Zivel Rogers"));
    const offers = page.querySelector('section[aria-label="Holiday offers"]');
    assert.equal(offers.querySelectorAll("article").length, file === mainFile ? 3 : 6);
    assert.equal(offers.querySelector(".disclaimer").text, data.HOLIDAY_OFFER_DISCLAIMER);
    assert.deepEqual(links(offers).filter(link => link.includes("clubready")),
      ["https://app.clubready.com/JoinUs/14838/656933",
        "https://app.clubready.com/JoinUs/14838/656934",
        ...(file === pricingFile ? ["https://app.clubready.com/JoinUs/14838/656935",
          "https://app.clubready.com/JoinUs/14838/656945",
          "https://app.clubready.com/JoinUs/14838/656947",
          "https://app.clubready.com/JoinUs/14838/656948"] : [])],
      "Only Rogers’ supplied checkout URLs");
    const recovery = offers.querySelectorAll("article")[file === mainFile ? 0 : 3];
    assert.equal(recovery.querySelector("a").getAttribute("href"),
      "https://app.clubready.com/JoinUs/14838/656933");
    assert(recovery.querySelector("a").text.includes("Buy Now"));
    const facial = offers.querySelectorAll("article")[file === mainFile ? 1 : 4];
    assert.equal(facial.querySelector("a").getAttribute("href"),
      "https://app.clubready.com/JoinUs/14838/656934");
    assert(facial.querySelector("a").text.includes("Buy Now"));
    assert(!offers.text.includes("Buckhead") && !offers.text.includes("Parker"));
    if (file === mainFile) {
      assert.equal(page.querySelector("#location-hero-title").text, "HOLIDAY SPECIALS");
      assert.equal(offers.querySelectorAll("button[disabled]").length, 0);
      assert(offers.querySelector('a[href="/locations/arkansas/rogers/pricing"]'));
      for (const link of links(before).filter(link => link.includes("clubready") || link.startsWith("tel:"))) {
        assert(links(page).includes(link), `Preserve Rogers contact / booking destination: ${link}`);
      }
    } else {
      assert.equal(offers.querySelectorAll("button[disabled]").length, 0);
      const gift50 = offers.querySelectorAll("article")[0];
      assert.equal(gift50.querySelector(".price").text, "$50");
      assert.equal(gift50.querySelector("a").getAttribute("href"),
        "https://app.clubready.com/JoinUs/14838/656945");
      assert(gift50.querySelector("a").text.includes("Buy Now"));
      const gift100 = offers.querySelectorAll("article")[1];
      assert.equal(gift100.querySelector(".price").text, "$100");
      assert.equal(gift100.querySelector("a").getAttribute("href"),
        "https://app.clubready.com/JoinUs/14838/656947");
      assert(gift100.querySelector("a").text.includes("Buy Now"));
      const gift200 = offers.querySelectorAll("article")[2];
      assert.equal(gift200.querySelector(".price").text, "$200");
      assert.equal(gift200.querySelector("a").getAttribute("href"),
        "https://app.clubready.com/JoinUs/14838/656948");
      assert(gift200.querySelector("a").text.includes("Buy Now"));
      const contouring = offers.querySelectorAll("article")[5];
      assert.equal(contouring.querySelector("h2").text, "BOGO BODY CONTOURING");
      assert.equal(contouring.querySelector(".price").text, "$350");
      assert.equal(contouring.querySelector("img").getAttribute("src"),
        r.source("src/lib/data/location-service-images").getLocationServiceImage("rogers", "cryo-slimming"));
      assert.equal(contouring.querySelector("a").getAttribute("href"),
        "https://app.clubready.com/JoinUs/14838/656935");
      assert.equal(page.querySelector("h1").text, "New Year Specials, Pricing & Memberships");
      assert.equal(page.querySelector(".snowfall"), null);
      assert.equal(page.querySelector(".bow"), null);
      for (const id of ["memberships", "services", "packages"]) {
        assert.equal(page.querySelector(`#${id}`).innerHTML, before.querySelector(`#${id}`).innerHTML);
      }
      assert.deepEqual(page.querySelector('nav[aria-label="Pricing sections"]').querySelectorAll("a")
        .map(a => a.getAttribute("href")), ["#specials", "#memberships", "#services", "#packages"]);
    }
  }
  assert.deepEqual(r.gates, [{ citySlug: "rogers", bypass: true }]);
  const ungated = renderer();
  delete ungated.wrappers["@/components/location/PricingGateModal"];
  const pricing = await ungated.render(pricingFile, p);
  assert.equal(pricing.querySelector(".blur-xl"), null);
  assert.equal(pricing.querySelector("#pg-firstName"), null);
});

test("Parker shows approved custom holiday offers and checkout links while preserving regular data", async () => {
  const r = renderer(), standard = renderer(true);
  const p = { state: "colorado", city: "parker", locale: "en" };
  const data = r.source("src/components/location/holiday/holiday-offers");
  const fields = offers => offers.map(({ title, price, description, action }) =>
    ({ title, price, description, action }));
  for (const getter of ["getHolidayOffers", "getHolidayPricingOffers"]) {
    const expected = fields(data[getter]("georgia", "buckhead"));
    expected[getter === "getHolidayOffers" ? 0 : 3] = {
      title: "DAY PASS", price: "$69", description: "3 Recovery Services/Day Pass", action: "Buy Now",
    };
    const recoveryPack = {
      title: "7-Day Recovery Pass", price: "$129", description: "8 Recovery Sessions", action: "Buy Now",
    };
    if (getter === "getHolidayOffers") expected[1] = recoveryPack;
    if (getter === "getHolidayPricingOffers") {
      expected.splice(4, 2);
      expected.push(recoveryPack);
    }
    assert.deepEqual(fields(data[getter](p.state, p.city)), expected);
  }
  const main = await r.render(mainFile, p);
  assert.equal(main.querySelector("h1").text.trim(), "Zivel Parker");
  assert.equal(main.querySelector('section[aria-label="Holiday offers"]'), null);
  for (const file of [pricingFile]) {
    const page = await r.render(file, p), before = await standard.render(file, p);
    assert.deepEqual(schema(page), schema(before));
    assert(page.text.includes("Zivel Parker"));
    assert(!page.text.includes("Zivel Buckhead") && !page.text.includes("Zivel Coral Gables"));
    assert(!links(page).some(link => /\/(14900|14828)\//.test(link)));
    const offers = page.querySelector('section[aria-label="Holiday offers"]');
    const cards = offers.querySelectorAll("article");
    assert.equal(cards.length, file === mainFile ? 3 : 5);
    assert(!offers.text.includes("All Access"));
    assert(!offers.text.includes("Unlimited Recovery Membership"));
    assert(!links(page).includes("https://app.clubready.com/JoinUs/15044/656932"));
    assert.equal(offers.querySelectorAll("button[disabled]").length, 0);
    assert.equal(offers.querySelector(".disclaimer").text, data.HOLIDAY_OFFER_DISCLAIMER);
    assert(!offers.text.includes("BOGO Cryo Facial"));
    assert(!offers.text.includes("BOGO Cryo Slimming"));
    assert(!links(page).includes("https://app.clubready.com/JoinUs/15044/656922"));
    assert(!links(page).includes("https://app.clubready.com/JoinUs/15044/656924"));
    assert(!offers.text.includes("BOGO SOOTHE"));
    assert(!links(page).includes("https://app.clubready.com/JoinUs/15044/656928"));
    const pack = cards[file === mainFile ? 1 : 4];
    assert.equal(pack.querySelector("h2").text, "7-Day Recovery Pass");
    assert(!offers.text.includes("Double Chin"));
    assert.equal(pack.querySelector(".price").text, "$129");
    assert.equal(pack.querySelector(".description").text, "8 Recovery Sessions");
    assert.equal(pack.querySelector("img").getAttribute("src"),
      r.source("src/lib/data/location-service-images").getLocationServiceImage("parker", "cryotherapy"));
    assert.equal(pack.querySelector("a").getAttribute("href"),
      "https://app.clubready.com/JoinUs/15044/659436");
    assert(pack.querySelector("a").text.includes("Buy Now"));
    const recovery = cards[file === mainFile ? 0 : 3];
    assert.equal(recovery.querySelector("h2").text, "DAY PASS");
    assert.equal(recovery.querySelector(".price").text, "$69");
    assert.equal(recovery.querySelector(".description").text, "3 Recovery Services/Day Pass");
    assert.equal(recovery.querySelector("a").getAttribute("href"),
      "https://app.clubready.com/JoinUs/15044/646659");
    assert(!offers.text.includes("6 Pack Recovery"));
    assert.equal(recovery.querySelector("img").getAttribute("src"),
      r.source("src/lib/data/location-service-images").getLocationServiceImage("parker", "red-light-therapy"));
    if (file === mainFile) {
      assert.equal(page.querySelector("#location-hero-title").text, "HOLIDAY SPECIALS");
      assert.equal(cards[2].querySelector("a").getAttribute("href"), "/locations/colorado/parker/pricing");
      assert.equal(cards[2].querySelector("h2").text, "GIFTS & EXCLUSIVE DEALS");
      assert(links(page).some(link => link.includes("set_location=11680")));
      assert(page.text.includes("(720) 366-3622"));
    } else {
      assert.equal(cards[0].querySelector("a").getAttribute("href"),
        "https://app.clubready.com/JoinUs/15044/656874");
      assert(cards[0].querySelector("a").text.includes("Buy Now"));
      assert.equal(cards[1].querySelector("a").getAttribute("href"),
        "https://app.clubready.com/JoinUs/15044/656917");
      assert(cards[1].querySelector("a").text.includes("Buy Now"));
      assert.equal(cards[2].querySelector("a").getAttribute("href"),
        "https://app.clubready.com/JoinUs/15044/656918");
      assert(cards[2].querySelector("a").text.includes("Buy Now"));
      assert(!offers.text.includes("BOGO Recovery"));
      const noClass = html => html.replace(/ class="[^"]*"/g, "");
      for (const id of ["memberships", "services", "packages"]) {
        assert.equal(noClass(page.querySelector(`#${id}`).innerHTML), noClass(before.querySelector(`#${id}`).innerHTML));
      }
      assert(page.querySelector('nav[aria-label="Breadcrumb"]').text.includes("Parker"));
      assert(page.querySelector('#memberships a[href="https://app.clubready.com/JoinUs/15044/659437"]'));
      assert(page.querySelector('#memberships a[href="https://app.clubready.com/JoinUs/15044/659439"]'));
      assert(page.querySelector('#memberships a[href="https://app.clubready.com/JoinUs/15044/659440"]'));
      // Parker's pricing page: New Year wording, no winter decorations.
      assert.equal(page.querySelector("h1").text, "New Year Specials, Pricing & Memberships");
      assert.equal(page.querySelector(".snowfall"), null);
      assert.equal(page.querySelector(".bow"), null);
      assert.deepEqual(page.querySelector('nav[aria-label="Pricing sections"]').querySelectorAll("a")
        .map(a => a.getAttribute("href")), ["#specials", "#memberships", "#services", "#packages"]);
    }
  }
  assert.deepEqual(r.gates, [{ citySlug: "parker", bypass: true }]);
  const ungated = renderer();
  delete ungated.wrappers["@/components/location/PricingGateModal"];
  const pricing = await ungated.render(pricingFile, p);
  assert.equal(pricing.querySelector(".blur-xl"), null);
  assert.equal(pricing.querySelector("#pg-firstName"), null);
});

test("Coral Gables uses identical offers without Buckhead checkout links and preserves its studio data", async () => {
  const r = renderer(), standard = renderer(true);
  const p = { state: "florida", city: "coral-gables", locale: "en" };
  const offersData = r.source("src/components/location/holiday/holiday-offers");
  const fields = offers => offers.map(({ title, price, description, action }) =>
    ({ title, price, description, action }));
  assert.deepEqual(fields(offersData.getHolidayOffers(p.state, p.city)),
    fields(offersData.getHolidayOffers("georgia", "buckhead")));
  assert.deepEqual(fields(offersData.getHolidayPricingOffers(p.state, p.city)),
    fields(offersData.getHolidayPricingOffers("georgia", "buckhead")));
  for (const file of [mainFile, pricingFile]) {
    const page = await r.render(file, p), before = await standard.render(file, p);
    assert.deepEqual(schema(page), schema(before));
    assert(page.text.includes("Zivel Coral Gables"));
    assert(!page.text.includes("Zivel Buckhead"));
    assert(!links(page).some(link => link.includes("/14900/") || link.includes("/georgia/buckhead")));
    const offers = page.querySelector('section[aria-label="Holiday offers"]');
    assert.equal(offers.querySelectorAll("article").length, file === mainFile ? 3 : 6);
    assert.equal(offers.querySelectorAll("button[disabled]").length, 0);
    const cards = offers.querySelectorAll("article");
    const facial = cards[file === mainFile ? 1 : 4];
    assert.equal(facial.querySelector("a").getAttribute("href"),
      "https://app.clubready.com/JoinUs/14828/656920");
    assert(facial.querySelector("a").text.includes("Buy Now"));
    const recovery = cards[file === mainFile ? 0 : 3];
    assert.equal(recovery.querySelector("a").getAttribute("href"),
      "https://app.clubready.com/JoinUs/14828/656921");
    assert(recovery.querySelector("a").text.includes("Buy Now"));
    assert.equal(recovery.querySelector("img").getAttribute("src"),
      "/locations/coral-gables/services/red-light-therapy.jpg");
    assert(recovery.querySelector("img").getAttribute("style").includes("center top"));
    assert.equal(offers.querySelector(".disclaimer").text, offersData.HOLIDAY_OFFER_DISCLAIMER);
    if (file === mainFile) {
      assert.equal(cards[2].querySelector("a").getAttribute("href"), "/locations/florida/coral-gables/pricing");
      assert.equal(cards[2].querySelector("h2").text, "GIFTS & EXCLUSIVE DEALS");
      const beforeLinks = links(before).filter(link => link.includes("clubready") || link.startsWith("tel:"));
      assert(beforeLinks.length > 0);
      for (const link of beforeLinks) assert(links(page).includes(link));
    } else {
      assert.equal(cards[0].querySelector("a").getAttribute("href"),
        "https://app.clubready.com/JoinUs/14828/644802");
      assert(cards[0].querySelector("a").text.includes("Buy Now"));
      assert.equal(cards[1].querySelector("a").getAttribute("href"),
        "https://app.clubready.com/JoinUs/14828/644803");
      assert(cards[1].querySelector("a").text.includes("Buy Now"));
      assert.equal(cards[2].querySelector("a").getAttribute("href"),
        "https://app.clubready.com/JoinUs/14828/644804");
      assert(cards[2].querySelector("a").text.includes("Buy Now"));
      assert.equal(cards[5].querySelector("a").getAttribute("href"),
        "https://app.clubready.com/JoinUs/14828/656919");
      assert(cards[5].querySelector("a").text.includes("Buy Now"));
      for (const id of ["memberships", "services", "packages"]) {
        assert.equal(page.querySelector(`#${id}`).innerHTML, before.querySelector(`#${id}`).innerHTML);
      }
      assert.equal(page.querySelector(".blur-xl"), null);
      assert(page.querySelector(".snowfall"));
      assert.deepEqual(page.querySelector('nav[aria-label="Pricing sections"]').querySelectorAll("a")
        .map(a => a.getAttribute("href")), ["#specials", "#memberships", "#services", "#packages"]);
    }
  }
  assert.deepEqual(r.gates, [{ citySlug: "coral-gables", bypass: true }]);
});

test("Buckhead main retains schema, services, and booking identity with the supplied offer", async () => {
  const r = renderer(), standard = renderer(true);
  const page = await r.render(mainFile, params);
  const before = await standard.render(mainFile, params);
  assert.equal(page.querySelector("#location-hero-title").text, "HOLIDAY SPECIALS");
  assert(page.text.includes("Zivel Buckhead"));
  const offer = page.querySelector('section[aria-label="Holiday offers"]');
  assert.equal(offer.querySelectorAll("article").length, 3);
  const giftCard = offer.querySelectorAll("article")[2];
  assert.equal(giftCard.querySelector("h2").text, "GIFTS & EXCLUSIVE DEALS");
  assert.equal(giftCard.querySelector(".price").text, "$50+");
  assert(giftCard.querySelector("a").text.includes("Explore Holiday Gifts"));
  assert.equal(giftCard.querySelector(".description").text, "Gift Cards • Premium Packages • Holiday Offers");
  assert.equal(giftCard.querySelector("img").getAttribute("src"), "/locations/highlands-ranch/services/infrared-sauna.jpg");
  assert.equal(giftCard.querySelector("a").getAttribute("href"), "/locations/georgia/buckhead/pricing");
  assert.equal(offer.querySelector("h2").text, "6 Pack Recovery");
  assert.equal(offer.querySelector(".price").text, "$99");
  assert.equal(offer.querySelector(".description").text, "6 Recovery Services in 1 Month");
  assert.equal(offer.querySelector("a").getAttribute("href"),
    "https://app.clubready.com/JoinUs/14900/656882");
  assert.equal(offer.querySelector("img").getAttribute("src"),
    r.source("src/lib/data/location-service-images").getLocationServiceImage("buckhead", "red-light-therapy"));
  const facial = offer.querySelectorAll("article")[1];
  assert.equal(facial.querySelector("h2").text, "BOGO Cryo Facial/Double Chin");
  assert.equal(facial.querySelector(".price").text, "$150");
  assert.equal(facial.querySelector(".description").text, "Buy One Get/Give One");
  assert.equal(facial.querySelector("a").getAttribute("href"), "https://app.clubready.com/JoinUs/14900/656883");
  assert.equal(facial.querySelector("img").getAttribute("src"),
    r.source("src/lib/data/location-service-images").getLocationServiceImage("buckhead", "cryo-lift-facial"));
  assert.equal(offer.querySelector(".disclaimer").text,
    r.source("src/components/location/holiday/holiday-offers").HOLIDAY_OFFER_DISCLAIMER);
  assert(links(page).includes("/locations/georgia/buckhead/pricing"));
  assert.deepEqual(schema(page), schema(before), "Live structured data is unchanged");
  const serviceImages = doc => {
    const offerImages = new Set(doc.querySelectorAll('section[aria-label="Holiday offers"] img'));
    return doc.querySelectorAll("img").filter(img => !offerImages.has(img) &&
      (img.getAttribute("src").includes("/services/") || img.getAttribute("src").includes("/service-")))
      .map(img => [img.getAttribute("src"), img.getAttribute("alt")]);
  };
  assert.deepEqual(serviceImages(page), serviceImages(before));
  assert(links(page).some(link => link.includes("set_location=11537")));
  assert(!links(page).some(link => link.includes("11433")));
  assert(!page.text.includes("HOLLYWOOD"));
  assert(!page.text.includes("STOCKING STUFFERS"));
  assert(!links(page).some(link => link.includes("/locations/florida/hollywood")));
});

test("Buckhead pricing opens the gate temporarily and keeps regular prices and purchase links", async () => {
  const r = renderer(), standard = renderer(true);
  const page = await r.render(pricingFile, params);
  const before = await standard.render(pricingFile, params);
  assert.equal(page.querySelector("h1").text, "Holiday Specials, Pricing & Memberships");
  assert(page.querySelector('nav[aria-label="Breadcrumb"]').text.includes("Buckhead"));
  assert(!page.querySelector('nav[aria-label="Breadcrumb"]').text.includes("Atlanta"));
  assert.deepEqual(schema(page), schema(before));
  const regularLinks = doc => {
    const specialLinks = new Set(doc.querySelectorAll("#specials a"));
    return doc.querySelectorAll("a").filter(a => !specialLinks.has(a)).map(a => a.getAttribute("href")).sort();
  };
  assert.deepEqual(regularLinks(page), regularLinks(before), "Regular pricing destinations remain unchanged");
  for (const id of ["memberships", "services", "packages"]) {
    assert.equal(page.querySelector(`#${id}`).innerHTML, before.querySelector(`#${id}`).innerHTML);
  }
  const offer = page.querySelector("#specials");
  const cards = offer.querySelectorAll("article");
  assert.equal(cards.length, 6);
  assert.deepEqual(cards.map(card => card.querySelector("h2").text),
    ["Gift Card", "Gift Card", "Gift Card", "6 Pack Recovery", "BOGO Cryo Facial/Double Chin", "BOGO Recovery"]);
  assert.deepEqual(cards.map(card => card.querySelector(".price").text), ["$50", "$100", "$200", "$99", "$150", "$50"]);
  const giftCard = cards[0];
  assert.equal(giftCard.querySelector(".description").text, "Give the Gift of Feeling Better");
  assert.equal(giftCard.querySelector("a").getAttribute("href"), "https://app.clubready.com/JoinUs/14900/656879");
  assert.equal(new Set(cards.slice(0, 3).map(card => card.querySelector("img").getAttribute("src"))).size, 3);
  assert.equal(cards[1].querySelector("a").getAttribute("href"), "https://app.clubready.com/JoinUs/14900/656885");
  assert.equal(cards[2].querySelector("a").getAttribute("href"), "https://app.clubready.com/JoinUs/14900/656886");
  assert.equal(cards[2].querySelector("img").getAttribute("src"), "/images/home/service-slimming.jpg");
  assert.equal(cards[5].querySelector("a").getAttribute("href"), "https://app.clubready.com/JoinUs/14900/656887");
  assert.equal(offer.querySelectorAll("button[disabled]").length, 0);
  const facial = cards[4];
  assert.equal(facial.querySelector("h2").text, "BOGO Cryo Facial/Double Chin");
  assert.equal(facial.querySelector(".price").text, "$150");
  assert.equal(facial.querySelector(".description").text, "Buy One Get/Give One");
  assert.equal(facial.querySelector("a").getAttribute("href"), "https://app.clubready.com/JoinUs/14900/656883");
  assert.equal(cards[3].querySelector("a").getAttribute("href"), "https://app.clubready.com/JoinUs/14900/656882");
  assert.equal(cards[3].querySelector(".description").text, "6 Recovery Services in 1 Month");
  assert.equal(offer.querySelector(".disclaimer").text,
    r.source("src/components/location/holiday/holiday-offers").HOLIDAY_OFFER_DISCLAIMER);
  assert.deepEqual(page.querySelector('nav[aria-label="Pricing sections"]').querySelectorAll("a")
    .map(a => a.getAttribute("href")), ["#specials", "#memberships", "#services", "#packages"]);
  assert(page.querySelectorAll("[id]").indexOf(page.querySelector("#specials")) <
    page.querySelectorAll("[id]").indexOf(page.querySelector("#memberships")));
  assert.deepEqual(r.gates, [{ citySlug: "buckhead", bypass: true }]);
  assert(page.querySelector(".snowfall"));
});

test("holiday pricing is visibly ungated without stored signup state and the gate can be restored", async () => {
  const r = renderer();
  delete r.wrappers["@/components/location/PricingGateModal"];
  const page = await r.render(pricingFile, params);
  assert.equal(page.querySelector(".blur-xl"), null);
  assert.equal(page.querySelector("#pg-firstName"), null);
  assert(page.querySelector('#specials a[href="https://app.clubready.com/JoinUs/14900/656882"]'));
  assert(page.querySelector("#memberships"));
  const restored = renderer();
  const { isHolidayLocation } = restored.source("src/components/location/holiday/holiday-location-config");
  restored.wrappers["@/components/location/holiday/holiday-location-config"] = {
    isHolidayLocation, HOLIDAY_PRICING_SIGNUP_PAUSED: false,
  };
  await restored.render(pricingFile, params);
  assert.deepEqual(restored.gates, [{ citySlug: "buckhead", bypass: false }]);
});

test("seasonal decoration remains non-interactive and respects reduced motion", () => {
  for (const file of ["HolidayLocation.module.css", "HolidayPricingPresentation.module.css"]) {
    const css = fs.readFileSync(`src/components/location/holiday/${file}`, "utf8");
    assert.match(css, /prefers-reduced-motion: reduce/);
    assert.match(css, /animation: none/);
    assert.match(css, /pointer-events: none/);
  }
});
