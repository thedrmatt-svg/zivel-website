import { serializeJsonLd } from "@/lib/structured-data";
import { hidesPricingSchedulingNotices } from "@/lib/data/service-card-links";
import { locationButtonClass } from "@/components/location/location-button";
import type { Metadata } from "next";
import { getLocationCity, getLocationDisplayPrices, getPriorityLocationServices, hasUnavailableServiceMention } from "@/lib/location-presentation";
import { getLocationBookingHref } from "@/lib/location-booking";
import { phoneHref } from "@/lib/contact-links";
import LocationBookingLink from "@/components/location/LocationBookingLink";
import ServiceSchedulingNotice from "@/components/location/ServiceSchedulingNotice";
import { isBrecksvilleLocation } from "@/lib/location-availability";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocationByPath, locations } from "@/lib/data/locations";
import { getLocationServiceImage, getLocationServiceImagePosition } from "@/lib/data/location-service-images";
import PricingGateModal from "@/components/location/PricingGateModal";
import ScrollReveal from "@/components/ui/ScrollReveal";
import CherryWidget from "@/components/widgets/CherryWidget";
import {
  HolidayPricingBow,
  HolidayPricingIntro,
  HolidayPricingSnowfall,
  NewYearPricingIntro,
} from "@/components/location/holiday/HolidayPricingPresentation";
import { isHolidayLocation, HOLIDAY_PRICING_SIGNUP_PAUSED } from "@/components/location/holiday/holiday-location-config";
import HolidayOfferCards from "@/components/location/holiday/HolidayOfferCards";
import { getHolidayPricingOffers } from "@/components/location/holiday/holiday-offers";
import holidayPricingStyles from "@/components/location/holiday/HolidayPricingPresentation.module.css";

const SITE_URL = "https://www.zivel.com";

const RECOVERY_SERVICES = [
  "Cryotherapy",
  "Whole Body Cryotherapy",
  "Red Light Therapy",
  "Infrared Sauna",
  "Dry Float",
  "Compression Therapy",
  "Oxygen Bar",
  "Oxygen Therapy",
  "NormaTec",
];

const PREMIUM_SERVICES = [
  "Cryo Slimming",
  "Cryo Toning",
  "CryoLift Facial",
  "Cryo Lift Facial",
  "Cryo Soothe",
  "CryoSoothe",
];

const SERVICE_IMAGES: Record<string, string> = {
  "cryotherapy":             "/images/home/service-cryo.jpg",
  "whole-body-cryotherapy":  "/images/home/service-cryo.jpg",
  "red-light-therapy":       "/images/home/service-redlight.jpg",
  "infrared-sauna":          "/images/home/service-sauna.jpg",
  "dry-float":               "/images/home/service-dryfloat.jpg",
  "compression-therapy":     "/images/home/service-compression.jpg",
  "normatec":                "/images/home/service-compression.jpg",
  "cryo-slimming":           "/images/home/service-slimming.jpg",
  "cryo-toning":             "/images/services/cryo-toning/hero.avif",
  "cryo-lift-facial":        "/images/services/cryo-lift-facial/hero.avif",
  "cryolift-facial":         "/images/services/cryo-lift-facial/hero.avif",
  "cryo-soothe":             "/images/home/service-cryosoothe.avif",
  "cryosoothe":              "/images/home/service-cryosoothe.avif",
};
const FALLBACK_SERVICE_IMAGE = "/images/home/service-exercise.jpg";

const SERVICE_DESCRIPTIONS: Record<string, string> = {
  "cryotherapy":             "Whole-body cold exposure therapy",
  "whole body cryotherapy":  "Full-body cryogenic recovery",
  "red light therapy":       "Cellular repair & tissue renewal",
  "infrared sauna":          "Deep-heat detox & relaxation",
  "dry float":               "Zero-gravity decompression & rest",
  "compression therapy":     "Sequential pressure recovery massage",
  "oxygen therapy":          "Purified oxygen inhalation boost",
  "normatec":                "Dynamic pneumatic compression",
  "cryo slimming":           "Targeted cold fat reduction",
  "cryo toning":             "Cold-assisted muscle sculpting",
  "cryolift facial":         "Anti-aging cryo lift facial",
  "cryo lift facial":        "Anti-aging cryo lift facial",
  "cryo soothe":             "Targeted inflammation reduction",
  "cryosoothe":              "Targeted inflammation reduction",
};

function nameToSlug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
function getServiceImage(name: string, citySlug: string) {
  if (citySlug === "coral-gables" && nameToSlug(name) === "red-light-therapy") {
    return getLocationServiceImage(citySlug, "red-light-therapy");
  }
  return SERVICE_IMAGES[nameToSlug(name)] ?? FALLBACK_SERVICE_IMAGE;
}
function getServiceDesc(name: string) {
  return SERVICE_DESCRIPTIONS[name.toLowerCase()] ?? "";
}

const LOCATION_MEMBERSHIP_LINKS: Record<string, Record<string, string>> = {
  metairie: {
    essential: "https://app.clubready.com/JoinUs/14831/642900",
    gold:      "https://app.clubready.com/JoinUs/14831/642907",
    elite:     "https://app.clubready.com/JoinUs/14831/642913",
  },
};

const NAV_ITEMS = [
  { label: "Memberships", href: "#memberships" },
  { label: "Services", href: "#services" },
  { label: "Packages", href: "#packages" },
  { label: "Specials", href: "#specials" },
];

export function generateStaticParams() {
  return locations.map((loc) => ({
    state: loc.stateSlug,
    city: loc.citySlug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ state: string; city: string; locale: string }>;
}): Promise<Metadata> {
  const { state, city, locale } = await params;
  const location = getLocationByPath(state, city);
  if (!location) return {};

  const basePath = `/locations/${location.stateSlug}/${location.citySlug}/pricing`;
  const enUrl = `${SITE_URL}${basePath}`;
  const esUrl = `${SITE_URL}/es${basePath}`;
  const canonicalUrl = locale === "es" ? esUrl : enUrl;
  const originalServices = "Cryotherapy, red light therapy, infrared sauna, CryoLift facial, and more.";
  const serviceDescription = hasUnavailableServiceMention(location, originalServices)
    ? `${getPriorityLocationServices(location).slice(0, 4).map(service => service.name).join(", ")}${getPriorityLocationServices(location).length > 4 ? ", and more" : ""}.`
    : originalServices;

  return {
    title: `Pricing & Memberships — ${location.name}`,
    description: `View local pricing, membership tiers, and current offers at ${location.name}. ${serviceDescription}`,
    alternates: {
      canonical: canonicalUrl,
      languages: { en: enUrl, es: esUrl, "x-default": enUrl },
    },
  };
}

export default async function LocationPricingPage({
  params,
}: {
  params: Promise<{ state: string; city: string; locale: string; standardPresentation?: boolean }>;
}) {
  const { state, city, locale = "en", standardPresentation = false } = await params;
  const location = getLocationByPath(state, city);
  if (!location) notFound();
  // Keep the independent mock reference stable when its source studio rolls out.
  const holidayEnabled = !standardPresentation && isHolidayLocation(location.stateSlug, location.citySlug);
  const groupedHolidayPricing = holidayEnabled && (
    (state === "utah" && city === "riverton") ||
    (state === "kentucky" && city === "newport")
  );
  const compactHolidayPricing = groupedHolidayPricing ||
    (holidayEnabled && state === "colorado" && (city === "parker" || city === "highlands-ranch"));
  // New Year hero on a black page, with each studio's own offers.
  const parker = state === "colorado" && city === "parker";
  const newYear = holidayEnabled && (parker || (state === "arkansas" && (city === "bentonville" || city === "rogers")));
  const winterTheme = holidayEnabled && !newYear;
  const specialsLabel = newYear ? "New Year Specials" : "Holiday Specials";
  // Owner removed the BOGO cards from Bentonville and Rogers.
  const holidayOffers = getHolidayPricingOffers(location.stateSlug, location.citySlug)
    .filter((offer) => !(state === "arkansas" && newYear && offer.title.startsWith("BOGO")));
  const holidayMembershipStart = state === "kentucky" && city === "newport" ? 9 : 6;

  const cityDisplay = location.name.replace(/^Zivel\s+/i, "");
  const breadcrumbCity = location.stateSlug === "georgia" && location.citySlug === "buckhead"
    ? "Buckhead"
    : getLocationCity(location);
  const bookingUrl = getLocationBookingHref(location);
  const phone = location.contact?.phone;
  const giftCards = location.pricing?.giftCards ?? [];
  // Temporary Riverton-only visibility switch; preserve package data for restoration.
  const hideSessionPackages = location.stateSlug === "utah" && location.citySlug === "riverton";
  const navItems = NAV_ITEMS.filter((item) => !hideSessionPackages || item.href !== "#packages").flatMap((item) =>
    item.href === "#specials" && giftCards.length > 0
      ? [{ label: "Gift Cards", href: "#gift-cards" }, item]
      : [item]
  );
  const sectionNavItems = holidayEnabled
    ? [
        ...navItems.filter((item) => item.href === "#specials").map((item) => ({ ...item, label: specialsLabel })),
        ...navItems.filter((item) => item.href !== "#specials"),
      ]
    : navItems;

  const allPrices = getLocationDisplayPrices(location);
  const recoveryPrices = allPrices.filter((p) =>
    RECOVERY_SERVICES.some((name) =>
      p.name.toLowerCase().includes(name.toLowerCase())
    )
  );
  const premiumPrices = allPrices.filter((p) =>
    PREMIUM_SERVICES.some((name) =>
      p.name.toLowerCase().includes(name.toLowerCase())
    )
  );
  const otherPrices = allPrices.filter(
    (p) => !recoveryPrices.includes(p) && !premiumPrices.includes(p)
  );

  const tiers = location.pricing?.membershipTiers ?? [
    {
      name: "Essential",
      price: "$99",
      cadence: "/mo",
      description: "A great entry point for regular recovery.",
      features: ["4 Recovery Sessions/Month", "Good for Beginners"],
      mostPopular: false,
    },
    {
      name: "Gold",
      price: "$139",
      cadence: "/mo",
      description: "More sessions, more value.",
      features: ["8 Recovery Sessions/Month", "Premium Service Discounts"],
      mostPopular: true,
    },
    {
      name: "Elite",
      price: "$199",
      cadence: "/mo",
      description: "The complete Zivel experience.",
      features: ["Unlimited Recovery Services", "Discounts on Premium Services"],
      mostPopular: false,
    },
  ];

  const metaDescription = `View local pricing, membership tiers, and current offers at ${location.name}. Cryotherapy, red light therapy, infrared sauna, CryoLift facial, and more.`;
  const specialsSection = (
    <div id="specials" className="scroll-mt-36">
      <ScrollReveal variant="fade-up">
        <p className="zv-tagline mb-3">Limited Time</p>
        <h2 className={`font-serif text-3xl md:text-4xl font-light tracking-tight text-white ${groupedHolidayPricing ? "mb-1" : "mb-10"}`}>
          {holidayEnabled ? specialsLabel : "Current Specials"}
        </h2>
      </ScrollReveal>
      {holidayEnabled && holidayOffers.length > 0 ? (
        <HolidayOfferCards
          variant="pricing"
          offers={holidayOffers}
          showDisclaimer={!newYear}
          groupHeadings={groupedHolidayPricing
            ? state === "kentucky" && city === "newport"
              ? { 0: "Gift Cards", 3: "Service Specials", 6: "Holiday Specials for Facials & Slimmings" }
              : { 0: "Gift Cards", 3: "Service Specials", [holidayMembershipStart]: "Membership Specials" }
            : undefined}
          groupDescriptions={groupedHolidayPricing && !(state === "kentucky" && city === "newport")
            ? { [holidayMembershipStart]: '50% Off Membership 1st Month: Code "holiday" at checkout' } : undefined}
        />
      ) : (
      <ScrollReveal variant="fade-up" delay={80}>
        <div className="rounded-2xl border border-[var(--zivel-gold)]/15 bg-[var(--zivel-gold)]/5 p-8 md:p-12 text-center">
          <div className="mx-auto max-w-md">
            <p className="text-[var(--zivel-gold)] text-sm uppercase tracking-widest font-semibold mb-3">
              Check Back Soon
            </p>
            <p className="font-serif text-xl text-white/70 font-light leading-relaxed mb-6">
              Promotions and seasonal specials rotate regularly. Reach out to the studio or follow us on social media for the latest offers.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              {phone && (
                <a
                  href={phoneHref(phone)}
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-2.5 text-sm font-semibold text-white/70 transition-all duration-200 hover:border-white/40 hover:text-white"
                >
                  {phone}
                </a>
              )}
              <LocationBookingLink state={state} city={city}
                href={bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={locationButtonClass}
              >
                Book a Session
              </LocationBookingLink>
            </div>
          </div>
        </div>
      </ScrollReveal>
      )}
    </div>
  );

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home",        item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Locations",   item: `${SITE_URL}/locations` },
      { "@type": "ListItem", position: 3, name: location.state, item: `${SITE_URL}/locations/${location.stateSlug}` },
      { "@type": "ListItem", position: 4, name: breadcrumbCity,   item: `${SITE_URL}/locations/${location.stateSlug}/${location.citySlug}` },
      { "@type": "ListItem", position: 5, name: "Pricing",     item: `${SITE_URL}/locations/${location.stateSlug}/${location.citySlug}/pricing` },
    ],
  };

  return (
    <main id="main-content" tabIndex={-1} className="space-y-0">
      {winterTheme && <HolidayPricingSnowfall />}
      <meta name="description" content={metaDescription} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }} />
      {/* HERO */}
      <section
        className={newYear
          ? "zv-bleed bg-black pt-20 pb-8 md:pt-28 md:pb-10"
          : holidayEnabled
          ? `zv-bleed pt-20 pb-8 md:pt-28 md:pb-10 ${holidayPricingStyles.pricingHero}`
          : "zv-bleed py-20 md:py-28 zv-hero-bg zv-noise"}
      >
        {winterTheme && <HolidayPricingBow />}
        <div className="mx-auto max-w-6xl px-6">
          <nav aria-label="Breadcrumb" className="mb-6">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs text-white/50">
              <li><Link href="/" className="hover:text-white transition-colors">Home</Link></li>
              <li aria-hidden="true" className="text-white/30">/</li>
              <li><Link href="/locations" className="hover:text-white transition-colors">Locations</Link></li>
              <li aria-hidden="true" className="text-white/30">/</li>
              <li><Link href={`/locations/${location.stateSlug}`} className="hover:text-white transition-colors">{location.state}</Link></li>
              <li aria-hidden="true" className="text-white/30">/</li>
                <li><Link href={`/locations/${location.stateSlug}/${location.citySlug}`} className="hover:text-white transition-colors">{breadcrumbCity}</Link></li>
              <li aria-hidden="true" className="text-white/30">/</li>
              <li className="text-white/70">Pricing</li>
            </ol>
          </nav>
          <ScrollReveal variant="fade-up">
            {newYear ? (
              <NewYearPricingIntro cityDisplay={cityDisplay} />
            ) : holidayEnabled ? (
              <HolidayPricingIntro cityDisplay={cityDisplay} />
            ) : (
              <>
                <p className="zv-tagline mb-4">Investment</p>
                <h1 className="font-serif text-4xl md:text-6xl font-light tracking-tight text-white">
                  Pricing & Memberships
                </h1>
                <p className="mt-4 text-lg text-white/60 max-w-xl leading-relaxed">
                  Local pricing and membership options for Zivel {cityDisplay}.
                  {location.citySlug !== "windermere" && " Unlock full details below."}
                </p>
              </>
            )}
          </ScrollReveal>
          <ScrollReveal variant="fade-up" delay={150}>
            <div className={`${holidayEnabled ? "mt-4" : "mt-8"} flex flex-wrap items-center gap-4`}>
              <Link
                href={`/locations/${location.stateSlug}/${location.citySlug}`}
                className="text-sm text-white/50 hover:text-white/80 transition-colors"
              >
                ← Back to {location.name}
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {!hidesPricingSchedulingNotices(location) && location.services.some(service => service.scheduling && service.scheduling !== "online") && (
        <section className="mx-auto max-w-6xl px-6 py-8" aria-label={locale === "es" ? "Programación de servicios" : "Service scheduling"}>
          <div className="grid gap-6 md:grid-cols-3">
            {location.services.filter(service => service.scheduling && service.scheduling !== "online").map(service => (
              <div key={service.slug}>
                <h2 className="font-serif text-xl">{service.name}</h2>
                <ServiceSchedulingNotice location={location} service={service.slug} locale={locale} />
              </div>
            ))}
          </div>
        </section>
      )}
      {/* SECTION NAV */}
      <nav
        aria-label="Pricing sections"
        className={`zv-bleed sticky top-[64px] z-10 border-b border-white/8 backdrop-blur-md ${winterTheme ? holidayPricingStyles.sectionNav : "bg-black/90"}`}
      >
        <div className="mx-auto max-w-6xl px-6">
          <ol className="flex items-center gap-0 overflow-x-auto">
            {sectionNavItems.map((item, i) => (
              <li key={item.href} className="flex items-center shrink-0">
                {i > 0 && (
                  <span className="h-3.5 w-px bg-white/15 mx-1" aria-hidden="true" />
                )}
                <a
                  href={item.href}
                  className="group flex items-center gap-1.5 px-4 py-4 text-xs font-semibold uppercase tracking-[0.15em] text-white/60 transition-colors duration-200 hover:text-[var(--zivel-gold)]"
                >
                  <span className="h-1 w-1 rounded-full bg-[var(--zivel-gold)]/0 transition-colors duration-200 group-hover:bg-[var(--zivel-gold)]" />
                  {item.label}
                </a>
              </li>
            ))}
          </ol>
        </div>
      </nav>

      {/* GATED CONTENT */}
      <section
        className={`zv-bleed ${compactHolidayPricing ? "pt-6 md:pt-8 pb-16 md:pb-24" : "py-16 md:py-24"} ${newYear ? "bg-black" : holidayEnabled ? holidayPricingStyles.contentSurface : "zv-section-elevated"}`}
      >
        <div className="mx-auto max-w-6xl px-6">
          <PricingGateModal citySlug={location.citySlug} cityDisplay={cityDisplay} locationEmail={location.contact?.email} bypass={location.citySlug === "windermere" || (holidayEnabled && HOLIDAY_PRICING_SIGNUP_PAUSED)}>
            <div className="space-y-20">
              {holidayEnabled && specialsSection}

              {/* ── MEMBERSHIPS ── */}
              <div id="memberships" className="scroll-mt-36">
                <ScrollReveal variant="fade-up">
                  <p className="zv-tagline mb-3">Memberships</p>
                  <h2 className="font-serif text-3xl md:text-4xl font-light tracking-tight text-white mb-10">
                    Membership Options
                  </h2>
                </ScrollReveal>
                <div className={`grid gap-6 ${tiers.length >= 4 ? "sm:grid-cols-2" : "md:grid-cols-3"}`}>
                  {tiers.map((tier) => (
                    <ScrollReveal key={tier.name} variant="fade-up" delay={80}>
                      <div
                        className={[
                          "relative rounded-2xl p-7 border bg-white/5 flex flex-col h-full",
                          tier.mostPopular
                            ? "border-[var(--zivel-gold)] ring-1 ring-[var(--zivel-gold)]"
                            : "border-white/10",
                        ].join(" ")}
                      >
                        <div className="flex items-start justify-between gap-3 mb-4">
                          <div className="font-semibold text-white/90 text-lg">{tier.name}</div>
                          {tier.mostPopular && (
                            <span className={newYear && parker
                              ? "absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-[var(--zivel-gold)] px-4 py-1 text-xs font-semibold text-black"
                              : "rounded-full bg-[var(--zivel-gold)] px-3 py-1 text-xs font-semibold text-black shrink-0"}>
                              Most Popular
                            </span>
                          )}
                        </div>
                        <div className="text-3xl font-semibold text-white mb-1">
                          {tier.price}
                          {tier.cadence && (
                            <span className="text-sm font-normal text-white/50"> {tier.cadence}</span>
                          )}
                        </div>
                        {tier.description && (
                          <p className="mt-3 text-sm text-white/60 leading-relaxed">{tier.description}</p>
                        )}
                        {tier.features && tier.features.length > 0 && (
                          <ul className="mt-5 space-y-2 text-sm text-white/70 flex-1">
                            {tier.features.map((f, i) => (
                              <li key={i} className="flex gap-2">
                                <span className="text-[var(--zivel-gold)] shrink-0">✓</span>
                                <span>{f}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                        <LocationBookingLink state={state} city={city}
                          href={tier.bookingUrl ?? LOCATION_MEMBERSHIP_LINKS[location.citySlug]?.[tier.name.toLowerCase()] ?? bookingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={newYear && parker
                            ? `${locationButtonClass} mt-6 w-full`
                            : "mt-6 block w-full rounded-full border border-[var(--zivel-gold)] py-3 text-center text-sm font-semibold text-[var(--zivel-gold)] transition-all duration-200 hover:bg-[var(--zivel-gold)] hover:text-black"}
                        >
                          Join Now
                        </LocationBookingLink>
                      </div>
                    </ScrollReveal>
                  ))}
                </div>
                <p className="mt-6 text-sm text-white/55 italic">
                  {location.pricing?.membershipTerms ??
                    "Memberships renew monthly. Cancel with at least a 30 day written notice. Contact the studio for terms."}
                </p>
              </div>

              {/* ── SERVICES ── */}
              <div id="services" className="scroll-mt-36">
                {recoveryPrices.length > 0 && (
                  <div>
                    <ScrollReveal variant="fade-up">
                      <p className="zv-tagline mb-3">Single Sessions</p>
                      <h2 className="font-serif text-3xl md:text-4xl font-light tracking-tight text-white mb-10">
                        Recovery & Longevity Services
                      </h2>
                    </ScrollReveal>
                    <ScrollReveal variant="fade-up" delay={80}>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {recoveryPrices.map((s) => (
                          <div
                            key={s.name}
                            className="flex items-center gap-4 rounded-xl border border-white/8 bg-white/[0.04] px-4 py-3"
                          >
                            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                              <Image
                                src={getServiceImage(s.name, location.citySlug)}
                                style={getLocationServiceImagePosition(location.citySlug, nameToSlug(s.name)) === "center top"
                                  ? { objectPosition: "center top" } : undefined}
                                alt={s.name}
                                fill
                                className="object-cover"
                                sizes="56px"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-white/85 text-sm leading-tight">{s.name}</div>
                              <div className="text-xs text-white/55 mt-0.5">{getServiceDesc(s.name)}</div>
                            </div>
                            <div className="font-semibold text-white shrink-0 text-sm">{s.price}</div>
                          </div>
                        ))}
                      </div>
                    </ScrollReveal>
                  </div>
                )}

                {premiumPrices.length > 0 && (
                  <div className={recoveryPrices.length > 0 ? "mt-14" : ""}>
                    <ScrollReveal variant="fade-up">
                      <p className="zv-tagline mb-3">Aesthetics & Body</p>
                      <h2 className="font-serif text-3xl md:text-4xl font-light tracking-tight text-white mb-10">
                        Premium & Anti-Aging Services
                      </h2>
                    </ScrollReveal>
                    <ScrollReveal variant="fade-up" delay={80}>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {premiumPrices.map((s) => (
                          <div
                            key={s.name}
                            className="flex items-center gap-4 rounded-xl border border-[var(--zivel-gold)]/15 bg-[var(--zivel-gold)]/[0.04] px-4 py-3"
                          >
                            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                              <Image
                                src={getServiceImage(s.name, location.citySlug)}
                                style={getLocationServiceImagePosition(location.citySlug, nameToSlug(s.name)) === "center top"
                                  ? { objectPosition: "center top" } : undefined}
                                alt={s.name}
                                fill
                                className="object-cover"
                                sizes="56px"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-white/85 text-sm leading-tight">{s.name}</div>
                              <div className="text-xs text-white/55 mt-0.5">{getServiceDesc(s.name)}</div>
                            </div>
                            <div className="font-semibold text-white shrink-0 text-sm">{s.price}</div>
                          </div>
                        ))}
                      </div>
                    </ScrollReveal>
                    <p className="mt-4 text-sm text-white/55 italic">
                      Premium services recommended as a series for best results. Package pricing available — ask the studio.
                    </p>
                  </div>
                )}

                {otherPrices.length > 0 && (
                  <div className="mt-14">
                    <ScrollReveal variant="fade-up">
                      <h2 className="font-serif text-3xl md:text-4xl font-light tracking-tight text-white mb-10">
                        Additional Services
                      </h2>
                    </ScrollReveal>
                    <ScrollReveal variant="fade-up" delay={80}>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {otherPrices.map((s) => (
                          <div
                            key={s.name}
                            className="flex items-center gap-4 rounded-xl border border-white/8 bg-white/[0.04] px-4 py-3"
                          >
                            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                              <Image
                                src={getServiceImage(s.name, location.citySlug)}
                                style={getLocationServiceImagePosition(location.citySlug, nameToSlug(s.name)) === "center top"
                                  ? { objectPosition: "center top" } : undefined}
                                alt={s.name}
                                fill
                                className="object-cover"
                                sizes="56px"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-white/85 text-sm leading-tight">{s.name}</div>
                              <div className="text-xs text-white/55 mt-0.5">{getServiceDesc(s.name)}</div>
                            </div>
                            <div className="font-semibold text-white shrink-0 text-sm">{s.price}</div>
                          </div>
                        ))}
                      </div>
                    </ScrollReveal>
                  </div>
                )}
              </div>

              {/* ── PACKAGES ── */}
              <div id="packages" className="scroll-mt-36" hidden={hideSessionPackages}>
                <ScrollReveal variant="fade-up">
                  <p className="zv-tagline mb-3">Packages</p>
                  <h2 className="font-serif text-3xl md:text-4xl font-light tracking-tight text-white mb-10">
                    Session Packages
                  </h2>
                </ScrollReveal>
                {location.pricing?.specialDealsBottom && location.pricing.specialDealsBottom.length > 0 ? (() => {
                  const premiumStart = location.pricing!.specialDealsBottomPremiumStart ?? location.pricing!.specialDealsBottom!.length;
                  const accessDeals = location.pricing!.specialDealsBottom!.slice(0, premiumStart);
                  const premiumDeals = location.pricing!.specialDealsBottom!.slice(premiumStart);
                  return (
                    <div className="space-y-12">
                      {accessDeals.length > 0 && (
                        <div className="grid gap-6 md:grid-cols-3">
                          {accessDeals.map((deal, idx) => (
                            <ScrollReveal key={idx} variant="fade-up" delay={idx * 80}>
                              <a
                                href={deal.bookingUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group flex flex-col rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 hover:-translate-y-1 transition-all duration-300 overflow-hidden h-full"
                              >
                                <div className="p-6 flex flex-col flex-1">
                                  <div className="font-semibold text-white/90 mb-2">{deal.name}</div>
                                  <div className="text-2xl font-semibold text-white mb-3">{deal.price}</div>
                                  {deal.savings && <p className="text-sm text-white/55 italic mb-3">{deal.savings}</p>}
                                  {deal.benefits && deal.benefits.length > 0 && (
                                    <ul className="mb-4 space-y-1.5">
                                      {deal.benefits.map((b, i) => (
                                        <li key={i} className="flex items-start gap-2 text-sm text-white/65">
                                          <span className="mt-0.5 shrink-0 text-[var(--zivel-gold)]">✓</span>{b}
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                  <div className="mt-auto pt-4">
                                    <span className="block w-full rounded-full border border-white/20 py-2.5 text-center text-sm font-semibold tracking-wide text-white/80 transition-colors duration-200 group-hover:bg-[var(--zivel-gold)] group-hover:text-black group-hover:border-[var(--zivel-gold)]">
                                      {deal.buttonLabel ?? "Claim Deal"}
                                    </span>
                                  </div>
                                </div>
                              </a>
                            </ScrollReveal>
                          ))}
                        </div>
                      )}
                      {premiumDeals.length > 0 && (
                        <div>
                          <ScrollReveal variant="fade-up">
                            <p className="zv-tagline mb-3">Premium</p>
                            <h3 className="font-serif text-2xl md:text-3xl font-light tracking-tight text-white mb-8">Multi-Session Packages</h3>
                          </ScrollReveal>
                          <div className="grid gap-6 md:grid-cols-3">
                            {premiumDeals.map((deal, idx) => (
                              <ScrollReveal key={idx} variant="fade-up" delay={idx * 80}>
                                <a
                                  href={deal.bookingUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="group flex flex-col rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 hover:-translate-y-1 transition-all duration-300 overflow-hidden h-full"
                                >
                                  {deal.regularPrice && deal.showLimitedTimeBadge !== false && (
                                    <div className="bg-[var(--zivel-gold)] px-6 py-1.5 text-center text-xs font-bold tracking-widest uppercase text-black">
                                      Limited Time
                                    </div>
                                  )}
                                  <div className="p-6 flex flex-col flex-1">
                                    <div className="font-semibold text-white/90 mb-2">{deal.name}</div>
                                    {deal.description && <p className="text-sm text-white/60 mb-4 leading-relaxed">{deal.description}</p>}
                                    {deal.savings && <p className="text-sm text-white/55 italic mb-3">{deal.savings}</p>}
                                    <div className="mt-auto pt-4">
                                      {deal.regularPrice && (
                                        <div className="text-sm text-white/40 line-through mb-1">{deal.regularPrice}</div>
                                      )}
                                      <div className="text-2xl font-semibold text-white mb-5">{deal.price}</div>
                                      <span className="block w-full rounded-full border border-white/20 py-2.5 text-center text-sm font-semibold tracking-wide text-white/80 transition-colors duration-200 group-hover:bg-[var(--zivel-gold)] group-hover:text-black group-hover:border-[var(--zivel-gold)]">
                                        {deal.buttonLabel ?? "Get Package"}
                                      </span>
                                    </div>
                                  </div>
                                </a>
                              </ScrollReveal>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })() : (
                <ScrollReveal variant="fade-up" delay={80}>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-8 md:p-12 text-center">
                    <div className="mx-auto max-w-md">
                      <p className="text-white/55 text-sm uppercase tracking-widest font-semibold mb-3">
                        Coming Soon
                      </p>
                      <p className="font-serif text-xl text-white/70 font-light leading-relaxed mb-6">
                        Multi-session packages and bundle pricing are available — contact the studio directly for current offers.
                      </p>
                      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                        {phone && (
                          <a
                            href={phoneHref(phone)}
                            className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-2.5 text-sm font-semibold text-white/70 transition-all duration-200 hover:border-white/40 hover:text-white"
                          >
                            {phone}
                          </a>
                        )}
                        <LocationBookingLink state={state} city={city}
                          href={bookingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={locationButtonClass}
                        >
                          Book a Session
                        </LocationBookingLink>
                      </div>
                    </div>
                  </div>
                </ScrollReveal>
                )}
              </div>

              {/* ── SPECIALS ── */}
              {giftCards.length > 0 && (
                <section id="gift-cards" aria-labelledby="gift-cards-title" className="scroll-mt-36">
                  <ScrollReveal variant="fade-up">
                    <p className="zv-tagline mb-3">Gift Cards</p>
                    <h2 id="gift-cards-title" className="font-serif text-3xl md:text-4xl font-light tracking-tight text-white mb-8">Give the Gift of Recovery</h2>
                  </ScrollReveal>
                  <div className="grid gap-6 md:grid-cols-3">
                    {giftCards.map((card, idx) => (
                      <ScrollReveal key={card.amount} variant="fade-up" delay={idx * 80}>
                        <a
                          href={card.purchaseUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex h-full flex-col rounded-2xl border border-white/10 bg-white/5 p-6 transition-all duration-300 hover:-translate-y-1 hover:bg-white/10"
                        >
                          <h3 className="font-semibold text-white/90 mb-4">{card.amount} Gift Card</h3>
                          <p className="font-serif text-4xl text-[var(--zivel-gold)] mb-8">{card.amount}</p>
                          <span className="mt-auto block w-full rounded-full border border-white/20 py-2.5 text-center text-sm font-semibold tracking-wide text-white/80 transition-colors duration-200 group-hover:bg-[var(--zivel-gold)] group-hover:text-black group-hover:border-[var(--zivel-gold)]">
                            Buy Gift Card
                          </span>
                        </a>
                      </ScrollReveal>
                    ))}
                  </div>
                </section>
              )}

              {!holidayEnabled && specialsSection}

              {/* ── BOOK CTA ── */}
              <div className="rounded-2xl border border-white/10 bg-white/5 p-8 md:p-12 text-center">
                <ScrollReveal variant="fade-up">
                  <p className="zv-tagline mb-4">Ready to Start?</p>
                  <h2 className="font-serif text-3xl md:text-4xl font-light tracking-tight text-white mb-4">
                    {isBrecksvilleLocation(state, city) ? "Questions About Our Services?" : "Book Your First Session"}
                  </h2>
                  <p className="text-white/55 text-base mb-8 max-w-md mx-auto leading-relaxed">
                    Questions about which membership is right for you? Call or text the studio — our team is here to help.
                  </p>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                    <LocationBookingLink state={state} city={city}
                      href={bookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={locationButtonClass}
                    >
                      Book Appointment
                    </LocationBookingLink>
                    {phone && (
                      <a
                        href={phoneHref(phone)}
                        className="inline-flex items-center gap-2 rounded-full border border-white/20 px-8 py-3.5 text-sm font-semibold tracking-wide text-white/80 transition-all duration-200 hover:border-white/40 hover:text-white"
                      >
                        {phone}
                      </a>
                    )}
                  </div>
                </ScrollReveal>
              </div>

            </div>
          </PricingGateModal>
        </div>
      </section>

      <CherryWidget />
    </main>
  );
}
