import type { Location } from "@/types/location";
import { getLocationBookingHref } from "@/lib/location-booking";
import { getServiceScheduling } from "@/lib/service-scheduling";

export type ServiceCardActions = { bookHref: string; buyHref?: string };

/** Studios with a Book Now button only; no Buy Now links have been supplied. */
const BOOK_ONLY_STUDIOS = [
  "arkansas/bentonville", "arkansas/rogers",
  "georgia/buckhead", "georgia/windermere",
  "utah/riverton", "kentucky/newport", "florida/hollywood", "florida/coral-gables",
];

/**
 * Studios whose service cards show Book Now and Buy Now buttons. Add the
 * owner-supplied links per service. Until then, Book Now uses the studio's
 * booking link and Buy Now opens its pricing page.
 */
const SERVICE_CARD_LINKS: Record<string, Record<string, Partial<ServiceCardActions>>> = {
  "colorado/parker": {
    "cryotherapy": { buyHref: "https://app.clubready.com/JoinUs/15044/659421" },
    "infrared-sauna": { buyHref: "https://app.clubready.com/JoinUs/15044/659422" },
    "red-light-therapy": { buyHref: "https://app.clubready.com/JoinUs/15044/659423" },
    "dry-float": { buyHref: "https://app.clubready.com/JoinUs/15044/659424" },
    "compression-therapy": { buyHref: "https://app.clubready.com/JoinUs/15044/659425" },
    "oxygen-bar": { buyHref: "https://app.clubready.com/JoinUs/15044/659426" },
    "cryo-lift-facial": { buyHref: "https://app.clubready.com/JoinUs/15044/659430" },
    "cryo-slimming": { buyHref: "https://app.clubready.com/JoinUs/15044/659427" },
    "cryo-toning": { buyHref: "https://app.clubready.com/JoinUs/15044/659428" },
    "cryo-soothe": { buyHref: "https://app.clubready.com/JoinUs/15044/659431" },
  },
};

const PREMIUM_SLUGS = ["cryo-slimming", "cryo-toning", "cryo-lift-facial", "cryo-soothe"];

/** Studios with service cards split under the pricing page's two headings. */
const GROUPED_STUDIOS = [
  "colorado/parker", "arkansas/bentonville", "arkansas/rogers", "georgia/buckhead", "georgia/windermere",
  "utah/riverton", "kentucky/newport", "florida/hollywood", "florida/coral-gables",
];

/** Studios on the new main page layout show no scheduling notices there. */
export function hidesSchedulingNotices(location: Location): boolean {
  // Riverton keeps its notice: Oxygen Bar there must be scheduled by contacting the studio.
  const studio = `${location.stateSlug}/${location.citySlug}`;
  return studio !== "utah/riverton" && GROUPED_STUDIOS.includes(studio);
}

/** Pricing pages drop the notice only where the owner has updated that page. */
export function hidesPricingSchedulingNotices(location: Location): boolean {
  return ["colorado/parker", "arkansas/bentonville", "arkansas/rogers"]
    .includes(`${location.stateSlug}/${location.citySlug}`);
}

export function getServiceCardGroups<T extends { slug: string }>(location: Location, services: T[]) {
  if (!GROUPED_STUDIOS.includes(`${location.stateSlug}/${location.citySlug}`)) {
    return [{ label: undefined, tagline: undefined, services }];
  }
  return [
    { label: "Recovery & Longevity Services", tagline: "Single Sessions", services: services.filter((s) => !PREMIUM_SLUGS.includes(s.slug)) },
    { label: "Premium & Anti-Aging Services", tagline: "Aesthetics & Body", services: services.filter((s) => PREMIUM_SLUGS.includes(s.slug)) },
  ].filter((group) => group.services.length > 0);
}

export function getServiceCardActions(location: Location, slug: string): ServiceCardActions | undefined {
  if (BOOK_ONLY_STUDIOS.includes(`${location.stateSlug}/${location.citySlug}`)) {
    // Services that cannot be booked online call the studio instead.
    return { bookHref: getServiceScheduling(location, slug).href ?? getLocationBookingHref(location) };
  }
  const links = SERVICE_CARD_LINKS[`${location.stateSlug}/${location.citySlug}`];
  if (!links) return undefined;
  const pricing = `/locations/${location.stateSlug}/${location.citySlug}/pricing`;
  return {
    bookHref: links[slug]?.bookHref ?? getLocationBookingHref(location),
    buyHref: links[slug]?.buyHref ?? pricing,
  };
}
