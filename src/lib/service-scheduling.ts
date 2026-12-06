import type { Location } from "@/types/location";
import { phoneHref } from "@/lib/contact-links";
import { getLocationBookingAction } from "@/lib/location-booking";

export function getServiceScheduling(location: Location, slug: string, locale = "en") {
  const mode = location.services.find(service => service.slug === slug)?.scheduling ?? "online";
  if (mode === "online") return { mode, ...getLocationBookingAction(location), notice: "", phone: "" };
  const phone = location.contact?.phone;
  if (!phone) throw new Error(`Contact scheduling requires a telephone number for ${location.name}`);
  return {
    mode,
    href: phoneHref(phone),
    external: false,
    label: locale === "es" ? "Contactar a la sede para programar" : "Contact Location for Scheduling",
    notice: mode === "consultation" ? (locale === "es" ? "Consulta requerida" : "Consultation Required") : "",
    phone,
  };
}
