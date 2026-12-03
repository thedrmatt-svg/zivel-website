/** Only explicit campaign fields; never forward the full URL, form values or cookies. */
export const OFFER_ATTRIBUTION_KEYS = [
  "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid",
] as const;
export type OfferAttribution = Partial<Record<typeof OFFER_ATTRIBUTION_KEYS[number], string>>;

export function sanitizeOfferAttribution(input: Record<string, unknown>): OfferAttribution {
  return Object.fromEntries(OFFER_ATTRIBUTION_KEYS.flatMap(key => {
    const value = input[key];
    return typeof value === "string" && /^[a-zA-Z0-9._~%+:/ -]{1,200}$/.test(value)
      ? [[key, value]] : [];
  }));
}

export function getConsentedOfferAttribution(): OfferAttribution {
  try {
    if (typeof window === "undefined" || localStorage.getItem("zivel_cookie_consent") !== "accepted") return {};
    return sanitizeOfferAttribution(Object.fromEntries(new URLSearchParams(window.location.search)));
  } catch { return {}; }
}

export function attributedOfferHref(href: string, attribution: OfferAttribution): string {
  // Do not decorate phone, hash, terms, maps or internal navigation links.
  if (!/^https:\/\//.test(href) || !Object.keys(attribution).length) return href;
  const url = new URL(href);
  for (const [key, value] of Object.entries(attribution)) url.searchParams.set(key, value);
  return url.toString();
}
