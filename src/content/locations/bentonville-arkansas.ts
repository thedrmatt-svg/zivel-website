import type { Location } from "@/types/location";

export const zivel_bentonville_location: Location = {
  name: "Zivel Bentonville",
  county: "Benton County",
  nearbyCommunities: ["Rogers", "Bella Vista", "Springdale"],
  slug: "bentonville",
  state: "AR",
  stateSlug: "arkansas",
  citySlug: "bentonville",
  openedYear: 2023,
  sessionsDelivered: "Nearly 100,000",

  seo: {
    title: "Zivel Bentonville",
    description: "Zivel Bentonville offers cryotherapy, red light therapy, infrared sauna, dry float, and recovery services in Bentonville, AR. Book your session today.",
    canonical: "https://www.zivel.com/locations/arkansas/bentonville",
  },

  contact: {
    address: "2905 S Walton Blvd Suite 15, Bentonville, AR 72712",
    phone: "(479) 481-5990",
    parking: "Free parking or street available",
    notes: "",
  },

  hours: {
    monday: "9am – 7pm",
    tuesday: "9am – 7pm",
    wednesday: "9am – 7pm",
    thursday: "9am – 7pm",
    friday: "9am – 5pm",
    saturday: "9am – 3pm",
    sunday: "11am – 3pm",
  },

  booking: {
    locationId: 11443,
  },

  services: [
  {
    "name": "Cryotherapy",
    "slug": "cryotherapy"
  },
  {
    "name": "Red Light Therapy",
    "slug": "red-light-therapy"
  },
  {
    "name": "Infrared Sauna",
    "slug": "infrared-sauna"
  },
  {
    "name": "Dry Float",
    "slug": "dry-float"
  },
  {
    "name": "Cryo Slimming",
    "slug": "cryo-slimming",
    "scheduling": "consultation"
  },
  {
    "name": "Cryo Toning",
    "slug": "cryo-toning",
    "scheduling": "consultation"
  },
  {
    "name": "CryoLift Facial",
    "slug": "cryo-lift-facial"
  },
  {
    "name": "Compression Therapy",
    "slug": "compression-therapy"
  },
  {
    "name": "Oxygen Bar",
    "slug": "oxygen-bar"
  },
  {
    "name": "Cryo Soothe",
    "slug": "cryo-soothe",
    "scheduling": "consultation"
  }
],

  owners: [
  {
    "name": "Joe & Cheri Mercer",
    "title": "Local Operator",
    "bio": "This location is independently operated. Local leadership supports the studio experience, community partnerships, and day-to-day service quality."
  }
],

  google: {
    placeId: "",
    mapEmbedUrl: "",
  },

  pricing: {
    membershipTiers: [
      {
        name: "Essential",
        price: "$99",
        cadence: "/mo",
        description: "A great entry point for regular recovery.",
        features: ["4 Recovery Sessions/Month", "Good for Beginners"],
        mostPopular: false,
      },
      {
        name: "Elite",
        price: "$149",
        cadence: "/mo",
        description: "More sessions, more value.",
        features: ["8 Recovery Sessions/Month", "Premium Service Discounts"],
        mostPopular: true,
      },
    ],
    standardPrices: [
      { name: "Cryotherapy", price: "$40", note: "Single session" },
      { name: "Red Light Therapy", price: "$40", note: "Single session" },
      { name: "Infrared Sauna", price: "$40", note: "Single session" },
      { name: "Dry Float", price: "$40", note: "Single session" },
      { name: "Compression Therapy", price: "$40", note: "Single session" },
      { name: "Oxygen Bar", price: "$20", note: "Single session" },
      { name: "Cryo Slimming", price: "$350", note: "Single session" },
      { name: "Cryo Toning", price: "$350", note: "Single session" },
      { name: "CryoLift Facial", price: "$150", note: "Single session" },
      { name: "Cryo Soothe", price: "$50", note: "Single session" },
    ],
  },

  partners: [
    {
      name: "Partner Name",
      type: "Chiropractic / Gym / etc",
      description: "2-3 sentences placeholder about the partnership.",
      website: "https://example.com",
      logo: "/images/partners/example.png",
    },
  ],

  jobs: [
    {
      title: "Wellness Specialist",
      type: "Part-time",
      locationNote: "On-site",
      description: "Placeholder role summary.",
      applyUrl: "https://example.com/apply",
    },
  ],

  store: [
    {
      name: "Product Name",
      description: "Placeholder product description.",
      image: "/images/store/placeholder.png",
      price: "$X",
      url: "https://example.com/shop",
    },
  ],

  localBlog: {
    href: "/locations/arkansas/bentonville/blog",
    heading: "Bentonville Wellness Insights",
    description:
      "Stay up to date with the latest recovery tips, local wellness news, client stories, and expert advice from the Zivel Bentonville team. Discover how cryotherapy, red light therapy, infrared sauna, and more are helping people in Bentonville, Rogers, and Northwest Arkansas feel and perform their best.",
    ctaLabel: "Read the Bentonville Blog",
  },
};

export default zivel_bentonville_location;
