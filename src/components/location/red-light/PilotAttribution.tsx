"use client";

import { useEffect, useRef } from "react";
import { track } from "@vercel/analytics";
import { getConsentedOfferAttribution } from "@/lib/offer-attribution";

/** No persistence or tracking until existing marketing consent is accepted. */
export default function PilotAttribution({ offerId, locationName }: { offerId: string; locationName: string }) {
  const sent = useRef(false);
  useEffect(() => {
    const view = () => {
      try {
        if (sent.current || localStorage.getItem("zivel_cookie_consent") !== "accepted") return;
        track("recovery_duo_landing_view", {
          offer: offerId, location: locationName, ...getConsentedOfferAttribution(),
        });
        sent.current = true;
      } catch { /* Analytics must not block the page. */ }
    };
    view();
    window.addEventListener("zivel:consent-accept", view);
    return () => window.removeEventListener("zivel:consent-accept", view);
  }, [offerId, locationName]);
  return null;
}
