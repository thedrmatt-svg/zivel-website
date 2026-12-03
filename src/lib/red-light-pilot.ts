import type { Metadata } from "next";
import type { Location } from "@/types/location";
import type { RedLightPilotConfig } from "@/lib/data/red-light-pilots";
import { isPilotOfferActive } from "@/lib/data/red-light-pilots";
import { getLocationBookingHref } from "@/lib/location-booking";
import { getLocationBusinessDetails } from "@/lib/location-business-schema";
import { getLocationServiceImage } from "@/lib/data/location-service-images";
import places from "@/data/places-cache.json";

type Review = { authorName: string; authorUri?: string; text: string; rating: number };
type CachedPlace = { rating?: number; userRatingCount?: number; googleMapsUri?: string; reviews?: Review[] };

export type RedLightPilotModel = {
  basePath: string;
  canonical: string;
  indexable: boolean;
  locationName: string;
  cityLabel: string;
  cityName: string;
  h1: string;
  offer: RedLightPilotConfig["offer"];
  offerActive: boolean;
  priceLabel: string;
  purchaseUrl?: string;
  bookingUrl: string;
  termsHref: string;
  imagery: RedLightPilotConfig["imagery"];
  verifiedDuration?: string;
  verifiedEquipment?: string;
  singleSessionPrice?: string;
  rating?: number;
  reviewCount?: number;
  reviewSourceDate?: string;
  reviews: { name: string; quote: string; url?: string; label: string }[];
  googleProfile: string;
  directionsUrl: string;
  mapUrl: string;
  faqs: { question: string; answer: string }[];
  complementaryServices: { name: string; href: string; image: string }[];
  pricingHref: string;
  locationHref: string;
  inquiryHref: string;
  membershipsVerified: boolean;
};

const SOURCE = "https://www.zivel.com";
export const PILOT_SCIENCE_REFERENCE = {
  title: "Son et al. (2025): Effects of photobiomodulation on multiple health outcomes",
  url: "https://pubmed.ncbi.nlm.nih.gov/40770824/",
  doi: "https://doi.org/10.1186/s13643-025-02902-3",
  summary: "This umbrella review brings together meta-analyses of randomized trials. Evidence certainty varies across applications, and results from specific research devices and protocols do not establish the effects of Zivel’s equipment or the combined Recovery Duo experience.",
};

export function buildRedLightPilotModel(location: Location, config: RedLightPilotConfig, locale: string, now = new Date()): RedLightPilotModel {
  const prefix = locale === "es" ? "/es" : "";
  const path = `/locations/${location.stateSlug}/${location.citySlug}`;
  const locationHref = `${prefix}${path}`;
  const basePath = `${locationHref}/offers/${config.service}`;
  const offerActive = isPilotOfferActive(config, now);
  const cache = location.google?.placeId
    ? (places as unknown as Record<string, CachedPlace>)[location.google.placeId] : undefined;
  const googleProfile = cache?.googleMapsUri
    ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${location.name} ${location.contact?.address ?? ""}`)}`;
  const singleSessionPrice = location.pricing?.standardPrices?.find(p => p.name === "Red Light Therapy")?.price;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(location.contact?.address ?? location.name)}${location.google?.placeId ? `&destination_place_id=${encodeURIComponent(location.google.placeId)}` : ""}`;
  // Only a genuine, known local review excerpt. No national placeholders or
  // medical testimonials; the full unchanged review remains in the source cache.
  const localReview = cache?.reviews?.find(review =>
    review.text.startsWith("⭐️⭐️⭐️⭐️⭐️\n\nAmazing experience at Zivel Buckhead!"));
  const reviews = localReview ? [{
    name: localReview.authorName,
    quote: localReview.text.split("\n\n")[1],
    url: localReview.authorUri,
    label: "Excerpt from a Google studio review mentioning red light and compression; not a Recovery Duo review.",
  }] : [];
  const model: RedLightPilotModel = {
    basePath, canonical: `${SOURCE}${basePath}`, indexable: config.indexable === true, locationName: location.name,
    cityLabel: config.copy.placeLabel,
    cityName: location.citySlug.replace(/-/g, " ").replace(/\b\w/g, char => char.toUpperCase()),
    h1: config.copy.heading, offer: config.offer, offerActive,
    priceLabel: `$${config.offer.price}`,
    purchaseUrl: offerActive ? config.offer.purchaseUrl : undefined,
    bookingUrl: config.offer.bookingUrl ?? getLocationBookingHref(location),
    termsHref: `${prefix}${config.offer.termsHref}`,
    imagery: config.imagery,
    verifiedDuration: config.verifiedDuration, verifiedEquipment: config.verifiedEquipment,
    singleSessionPrice, rating: cache?.rating, reviewCount: cache?.userRatingCount,
    reviewSourceDate: places._generatedAt,
    reviews, googleProfile, directionsUrl,
    mapUrl: `https://maps.google.com/maps?q=${encodeURIComponent(location.contact?.address ?? location.name)}&output=embed`,
    faqs: [], complementaryServices: location.services.filter(s =>
      !s.comingSoon && !config.offer.includedServices.includes(s.slug)).slice(0, 4)
      .map(s => ({ name: s.name, href: `${locationHref}/${s.slug}`, image: getLocationServiceImage(location.citySlug, s.slug) })),
    pricingHref: `${locationHref}/pricing`, locationHref,
    inquiryHref: `${locationHref}#contact`, membershipsVerified: config.redLightMembershipsVerified,
  };
  model.faqs = [
    { question: `Where can I get red light therapy in ${config.copy.placeLabel}?`, answer: `${location.name} offers red light therapy at ${location.contact?.address}. Compression therapy is available at the same studio.` },
    { question: `What is included in the ${model.priceLabel} ${config.offer.name.replace(/^The /, "")}?`, answer: `${config.offer.name} combines red light therapy and compression therapy in one visit for ${model.priceLabel}. It does not include cryotherapy. Terms and conditions apply.` },
    { question: `How much does red light therapy cost at ${location.name}?`, answer: `The studio’s listed single-session red light price is ${singleSessionPrice ?? "available from the team"}. The ${model.priceLabel} ${config.offer.name.replace(/^The /, "")} is a separate combined-service experience with compression therapy, not the price of a red-light-only session.` },
    { question: "Where can I purchase red light and compression therapy together?", answer: model.purchaseUrl ? "Purchase the Recovery Duo using the purchase buttons on this page, which open the studio’s checkout." : "The Recovery Duo checkout link is pending in this preview. You can book your visit or contact the Buckhead team; online purchase will be available once the verified checkout link is connected." },
    { question: `Can I book red light therapy online at ${location.name}?`, answer: `Yes. Use Book Your Visit to open ${location.name}’s existing scheduling system. Booking is separate from purchasing ${config.offer.name}; contact the team with offer questions.` },
    { question: "How long is a visit, and how should I prepare?", answer: config.verifiedDuration ? `The verified session duration is ${config.verifiedDuration}. Ask the team about clothing, setup, and equipment-specific guidance before your visit.` : "Ask our team to confirm the time needed for both experiences and the studio’s clothing, setup, and eye-protection guidance. Session lengths and equipment-specific instructions are not yet verified for this preview." },
    { question: `Does ${location.name} offer red light therapy memberships?`, answer: config.redLightMembershipsVerified ? "Ask the team about currently eligible red light therapy memberships and their terms; see the studio pricing page for the available options." : `${location.name} lists memberships on its pricing page. Please confirm red light therapy eligibility, session limits, and recurring terms with the team before joining; eligibility is not yet verified for this pilot.` },
    { question: "How often should I visit, and are there precautions?", answer: "Visit frequency and precautions depend on the equipment and your circumstances. Ask our team about approved studio guidance, and consult a qualified healthcare professional if you have questions about whether these experiences are appropriate for you." },
    { question: "Is red light therapy a weight-loss treatment?", answer: "Zivel offers red light therapy as a non-medical wellness experience, not a weight-loss treatment. Research on specialized light-based body-contouring devices should not be assumed to apply to general red light therapy equipment." },
    { question: `What other wellness services does ${location.name} offer?`, answer: `Other listed studio services include ${model.complementaryServices.map(s => s.name).join(", ")}. Visit the location page for its full service list and availability.` },
  ];
  return model;
}

export function redLightPilotMetadata(model: RedLightPilotModel): Metadata {
  const title = `Red Light Therapy in ${model.cityName} | ${model.priceLabel} ${model.offer.name} | Zivel`;
  const description = `Explore red light therapy at ${model.locationName}. ${model.offer.name} combines red light and compression for ${model.priceLabel}. Book your visit or contact our team.`;
  const path = model.basePath.replace(/^\/es(?=\/)/, "");
  return {
    title: { absolute: title }, description,
    alternates: { canonical: model.canonical, languages: { en: `${SOURCE}${path}`, es: `${SOURCE}/es${path}`, "x-default": `${SOURCE}${path}` } },
    openGraph: { title, description, url: model.canonical, type: "website", images: [{url: `${SOURCE}${model.imagery.redLight.src}`, alt: model.imagery.redLight.alt}] },
    twitter: { card: "summary_large_image", title, description, images: [`${SOURCE}${model.imagery.redLight.src}`] },
    robots: { index: model.indexable, follow: true, googleBot: { index: model.indexable, follow: true } },
  };
}

export function buildRedLightPilotSchema(location: Location, model: RedLightPilotModel) {
  const businessId = `${SOURCE}/locations/${location.stateSlug}/${location.citySlug}#business`;
  const serviceUrl = `${SOURCE}/locations/${location.stateSlug}/${location.citySlug}/red-light-therapy`;
  const serviceId = `${serviceUrl}#service`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "HealthAndBeautyBusiness", "@id": businessId,
        ...getLocationBusinessDetails(location),
        url: `${SOURCE}/locations/${location.stateSlug}/${location.citySlug}`,
        telephone: location.contact?.phone,
        ...(location.geo && { geo: { "@type": "GeoCoordinates", latitude: location.geo.lat, longitude: location.geo.lng } }),
        sameAs: [model.googleProfile],
      },
      {
        "@type": "Service", "@id": serviceId, name: `Red Light Therapy at ${location.name}`,
        serviceType: "Red Light Therapy", provider: { "@id": businessId },
        url: serviceUrl, description: `Red light therapy at ${location.name} in ${model.cityLabel}.`,
        image: `${SOURCE}${model.imagery.redLight.src}`,
      },
      ...(model.offerActive ? [{
        "@type": "Service", "@id": `${model.canonical}#recovery-duo`,
        name: model.offer.name, serviceType: "Red light therapy and compression therapy",
        description: model.offer.description, provider: { "@id": businessId },
        offers: {
          "@type": "Offer", "@id": `${model.canonical}#offer`, name: model.offer.name, price: model.offer.price,
          priceCurrency: model.offer.currency, description: "Compression therapy and red light therapy together. Terms and conditions apply.",
          url: model.purchaseUrl ?? `${model.canonical}#recovery-duo`,
          ...(model.purchaseUrl && { availability: "https://schema.org/InStock" }),
          ...(model.offer.endsAt && { validThrough: model.offer.endsAt }),
          ...(model.offer.startsAt && { validFrom: model.offer.startsAt }),
          seller: { "@id": businessId },
        },
      }] : []),
      { "@type": "WebPage", "@id": `${model.canonical}#webpage`, url: model.canonical, name: model.h1, mainEntity: { "@id": `${model.canonical}#recovery-duo` }, about: { "@id": serviceId } },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SOURCE },
        { "@type": "ListItem", position: 2, name: "Locations", item: `${SOURCE}/locations` },
        { "@type": "ListItem", position: 3, name: location.stateSlug.replace(/-/g, " ").replace(/\b\w/g, char => char.toUpperCase()), item: `${SOURCE}/locations/${location.stateSlug}` },
        { "@type": "ListItem", position: 4, name: model.cityName, item: `${SOURCE}${model.locationHref}` },
        { "@type": "ListItem", position: 5, name: "Red Light Therapy", item: model.canonical },
      ] },
      { "@type": "FAQPage", mainEntity: model.faqs.map(faq => ({
        "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })) },
    ],
  };
}
