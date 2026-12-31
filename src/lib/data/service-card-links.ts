import type { Location } from "@/types/location";
import { getServiceScheduling } from "@/lib/service-scheduling";

export type ServiceCardActions = { bookHref: string; buyHref: string };

/**
 * Studios whose service cards show Book Now and Buy Now buttons. Add the
 * owner-supplied links per service. Until then, Book Now uses the studio's
 * existing booking (or phone) link and Buy Now opens its pricing page.
 */
const SERVICE_CARD_LINKS: Record<string, Record<string, Partial<ServiceCardActions>>> = {
  "colorado/parker": {},
};

export function getServiceCardActions(location: Location, slug: string): ServiceCardActions | undefined {
  const links = SERVICE_CARD_LINKS[`${location.stateSlug}/${location.citySlug}`];
  if (!links) return undefined;
  const pricing = `/locations/${location.stateSlug}/${location.citySlug}/pricing`;
  return {
    bookHref: links[slug]?.bookHref ?? getServiceScheduling(location, slug).href ?? pricing,
    buyHref: links[slug]?.buyHref ?? pricing,
  };
}
