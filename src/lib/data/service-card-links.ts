import type { Location } from "@/types/location";
import { getLocationBookingHref } from "@/lib/location-booking";

export type ServiceCardActions = { bookHref: string; buyHref: string };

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
  },
};

export function getServiceCardActions(location: Location, slug: string): ServiceCardActions | undefined {
  const links = SERVICE_CARD_LINKS[`${location.stateSlug}/${location.citySlug}`];
  if (!links) return undefined;
  const pricing = `/locations/${location.stateSlug}/${location.citySlug}/pricing`;
  return {
    bookHref: links[slug]?.bookHref ?? getLocationBookingHref(location),
    buyHref: links[slug]?.buyHref ?? pricing,
  };
}
