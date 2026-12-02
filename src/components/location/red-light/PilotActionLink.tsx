"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";

type Props = ComponentProps<typeof Link> & {
  action: "purchase" | "booking" | "inquiry" | "phone" | "directions";
  position: string;
  locationId: string;
  offerId: string;
};

/** Click intent only; never a transaction, confirmed booking, or verified lead. */
export default function PilotActionLink({ action, position, locationId, offerId, ...props }: Props) {
  return <Link {...props} onClick={() => {
    try {
      if (localStorage.getItem("zivel_cookie_consent") !== "accepted") return;
      track("recovery_duo_cta_click", {
        action, position, location: locationId, service: "red-light-therapy", offer: offerId,
      });
    } catch {
      // Storage/analytics restrictions must never prevent following a real link.
    }
  }} />;
}
