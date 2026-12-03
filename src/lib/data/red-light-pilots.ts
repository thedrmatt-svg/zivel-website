import type { Location } from "@/types/location";

export type RedLightPilotConfig = {
  enabled: boolean;
  service: string;
  // One switch coordinates robots and sitemap inclusion. Default is unlisted.
  indexable?: boolean;
  releaseStage: "preview" | "live";
  copy: { placeLabel: string; heading: string };
  offer: {
    id: string;
    name: string;
    headline: string;
    description: string;
    includedServices: readonly string[];
    price: number;
    currency: "USD";
    purchaseUrl?: string;
    bookingUrl?: string;
    termsHref: string;
    eligibility?: string;
    startsAt?: string;
    endsAt?: string;
  };
  imagery: {
    redLight: { src: string; alt: string; caption: string };
    compression: { src: string; alt: string; caption: string };
  };
  verifiedDuration?: string;
  verifiedEquipment?: string;
  redLightMembershipsVerified: boolean;
};

// Owner-approved pilot only. A production release requires separate approval.
export const RED_LIGHT_PILOTS: Readonly<Record<string, RedLightPilotConfig>> = {
  "georgia/buckhead": {
    enabled: true,
    service: "red-light-therapy",
    indexable: false,
    releaseStage: "preview",
    copy: { placeLabel: "Buckhead, Atlanta, GA", heading: "Red Light Therapy in Buckhead, Atlanta" },
    offer: {
      id: "buckhead-recovery-duo",
      name: "The Recovery Duo",
      headline: "Two Experiences. One Visit.",
      description: "Take time to recharge with two of our signature wellness experiences in one convenient visit. Experience red light therapy and compression therapy at Zivel Buckhead for $47.",
      includedServices: ["red-light-therapy", "compression-therapy"],
      price: 47,
      currency: "USD",
      termsHref: "/terms-and-conditions",
    },
    imagery: {
      redLight: {
        src: "/images/home/service-redlight.jpg",
        alt: "Person relaxing under illuminated red light panels",
        caption: "Zivel brand imagery; not a verified photograph of the Buckhead studio.",
      },
      compression: {
        src: "/images/home/service-compression.jpg",
        alt: "Leg compression boots worn during a seated wellness session",
        caption: "Zivel brand imagery; not a verified photograph of the Buckhead studio.",
      },
    },
    redLightMembershipsVerified: false,
  },
};

export function isPilotOfferActive(config: RedLightPilotConfig, now = new Date()): boolean {
  const time = now.getTime();
  const starts = config.offer.startsAt ? Date.parse(config.offer.startsAt) : -Infinity;
  const ends = config.offer.endsAt ? Date.parse(config.offer.endsAt) : Infinity;
  return Number.isFinite(time) && time >= starts && time < ends;
}

export function getRedLightPilotConfig(
  location: Location, service: string, environment = process.env.NODE_ENV, now = new Date(),
): RedLightPilotConfig | undefined {
  const config = RED_LIGHT_PILOTS[`${location.stateSlug}/${location.citySlug}`];
  if (!config?.enabled || service !== config.service) return undefined;
  if (config.releaseStage === "preview" && environment !== "development") return undefined;
  if (!isPilotOfferActive(config, now)) return undefined;
  if (!config.offer.includedServices.every(slug =>
    location.services.some(item => item.slug === slug && !item.comingSoon))) return undefined;
  return config;
}
