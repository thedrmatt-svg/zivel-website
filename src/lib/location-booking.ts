import type { Location } from "@/types/location";
import { phoneHref } from "@/lib/contact-links";

export type LocationBookingAction = { href: string; label: string; external: boolean };
export type LocationBookingActions = Record<string, LocationBookingAction>;

export function getLocationBookingAction(location: Location): LocationBookingAction | null {
  const id = location.booking?.locationId;
  if (typeof id === "number" && Number.isFinite(id) && id > 0 && id !== 11417) return {
    href: `https://zivel.myperformanceiq.com/book-appointment?set_location=${id}`,
    label: "Book Now", external: true,
  };
  if (location.contact?.phone) return {
    href: phoneHref(location.contact.phone), label: "Call or text", external: false,
  };
  return null;
}

export function getLocationBookingHref(location: Location): string {
  return getLocationBookingAction(location)?.href ?? `/locations/${location.stateSlug}/${location.citySlug}`;
}

export function buildLocationBookingActions(locations: readonly Location[]): LocationBookingActions {
  return Object.fromEntries(locations.flatMap(location => {
    const base = `/locations/${location.stateSlug}/${location.citySlug}`;
    const overrides = location.services.filter(service => service.scheduling && service.scheduling !== "online").map(service => {
      if (!location.contact?.phone) throw new Error(`Missing scheduling phone for ${location.name}`);
      return [`${base}/${service.slug}`, {
        href: phoneHref(location.contact.phone), label: "Contact Location for Scheduling", external: false,
      }] as const;
    });
    return [[base, getLocationBookingAction(location) ?? { href: base, label: "View Location", external: false }], ...overrides];
  }));
}

export function getHeaderBookingAction(pathname: string, actions: LocationBookingActions): LocationBookingAction {
  const path = pathname.replace(/^\/(?:en|es)(?=\/|$)/, "");
  const serviceAction = actions[path.replace(/\/$/, "")];
  if (serviceAction) return pathname.startsWith("/es/") && serviceAction.label === "Contact Location for Scheduling"
    ? { ...serviceAction, label: "Contactar a la sede para programar" } : serviceAction;
  const match = path.match(/^\/locations\/([^/]+)\/([^/]+)(?:\/|$)/);
  if (match) {
    const base = `/locations/${match[1]}/${match[2]}`;
    return actions[base] ?? { href: base, label: "View Location", external: false };
  }
  return {
    href: "/locations",
    label: "Find a Location", external: false,
  };
}
