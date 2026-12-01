import { getLocationServiceImage } from "@/lib/data/location-service-images";
import type { HolidayOffer } from "./holiday-offers";
import { HOLIDAY_CHERRY_ACTION } from "./holiday-financing";

const cherryAction = {
  secondaryAction: HOLIDAY_CHERRY_ACTION,
};

// Restore Newport's approved staging independently of later Riverton edits.
const serviceOffer = (
  id: string, title: string, service: string, imageLabel: string,
  details: Partial<HolidayOffer> = {},
): HolidayOffer => ({
  id: `newport-${id}`,
  title,
  image: getLocationServiceImage("newport", service),
  imageAlt: `${imageLabel} at Zivel Newport`,
  action: "Buy Now",
  ...details,
});

const eightServiceRecoveryOffer = serviceOffer("eight-service-recovery", "Recovery Special", "dry-float", "Dry float recovery", {
  price: "$199",
  description: "8 Services",
  purchaseUrl: "https://app.clubready.com/JoinUs/14833/657759",
});

const fiveServiceRecoveryOffer = serviceOffer("five-service-recovery", "Recovery Special", "infrared-sauna", "Infrared sauna", {
  price: "$149",
  description: "5 Services",
  purchaseUrl: "https://app.clubready.com/JoinUs/14833/657707",
});

export const NEWPORT_HOLIDAY_OFFERS: readonly HolidayOffer[] = [
  serviceOffer("6-pack-recovery", "Recovery Special", "red-light-therapy", "Red light therapy", {
    price: "$99",
    description: "3 Recovery Services",
    purchaseUrl: "https://app.clubready.com/JoinUs/14833/657705",
  }),
  serviceOffer("cryo-slimming", "Cryo Slimming", "cryo-slimming", "Cryo slimming treatment", {
    price: "$199",
    purchaseUrl: "https://app.clubready.com/JoinUs/14833/652095",
  }),
  {
    id: "newport-gift-cards",
    title: "GIFTS & EXCLUSIVE DEALS",
    price: "$50+",
    description: "Gift Cards • Premium Packages • Holiday Offers",
    image: getLocationServiceImage("highlands-ranch", "infrared-sauna"),
    imageAlt: "Two people relaxing together in an infrared sauna",
    imagePosition: "right 40%",
    imageZoom: 1.3,
    purchaseUrl: "/locations/kentucky/newport/pricing",
    action: "Explore Holiday Gifts",
  },
];

export const NEWPORT_HOLIDAY_PRICING_OFFERS: readonly HolidayOffer[] = [
  ...[
    { price: "$50", checkout: "657057", service: "infrared-sauna", label: "Infrared sauna" },
    { price: "$100", checkout: "656490", service: "dry-float", label: "Dry float recovery" },
    { price: "$200", checkout: "657058", service: "cryo-slimming", label: "Cryo slimming treatment" },
  ].map(({ price, checkout, service, label }, index) =>
    serviceOffer(`gift-card-${index + 1}`, "Gift Card", service, label, {
      price,
      purchaseUrl: `https://app.clubready.com/JoinUs/14833/${checkout}`,
    })),
  NEWPORT_HOLIDAY_OFFERS[0],
  fiveServiceRecoveryOffer,
  eightServiceRecoveryOffer,
  ...[
    { sessions: 3, price: "$405", regularPrice: "$450", checkout: "645670" },
    { sessions: 6, price: "$720", regularPrice: "$900", checkout: "645672" },
    { sessions: 10, price: "$990", regularPrice: "$1,500", checkout: "645679" },
  ].map(({ sessions, price, regularPrice, checkout }) =>
    serviceOffer(`cryofacial-${sessions}-sessions`, "CRYOFACIAL", "cryo-lift-facial", "CryoFacial treatment", {
      ...cherryAction,
      description: `${sessions} Sessions`,
      price,
      regularPrice,
      purchaseUrl: `https://app.clubready.com/JoinUs/14833/${checkout}`,
    })),
  serviceOffer("slimming-special-1", "Cryo Slimming Special", "cryo-slimming", "Cryo slimming treatment", {
    ...cherryAction,
    description: "3 Cryo Slimming Sessions",
    price: "$840",
    regularPrice: "$1,050",
    purchaseUrl: "https://app.clubready.com/JoinUs/14833/645666",
  }),
  serviceOffer("slimming-special-2", "Cryo Slimming Special", "cryo-slimming", "Cryo slimming treatment", {
    ...cherryAction,
    description: "6 Cryo Slimming Sessions",
    price: "$1,410",
    regularPrice: "$2,100",
    purchaseUrl: "https://app.clubready.com/JoinUs/14833/645674",
  }),
  serviceOffer("slimming-special-3", "Cryo Slimming Special", "cryo-slimming", "Cryo slimming treatment", {
    ...cherryAction,
    description: "10 Cryo Slimming Sessions",
    price: "$1,990",
    regularPrice: "$3,500",
    purchaseUrl: "https://app.clubready.com/JoinUs/14833/645675",
  }),
];
