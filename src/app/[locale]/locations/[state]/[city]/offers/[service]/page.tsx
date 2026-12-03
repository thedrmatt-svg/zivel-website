import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getLocationByPath } from "@/lib/data/locations";
import { getRedLightPilotConfig } from "@/lib/data/red-light-pilots";
import { buildRedLightPilotModel, buildRedLightPilotSchema, redLightPilotMetadata } from "@/lib/red-light-pilot";
import RedLightPilotPage from "@/components/location/red-light/RedLightPilotPage";

type Props = { params: Promise<{ locale: string; state: string; city: string; service: string }> };

// Offer dates/enabled state must be evaluated at request time, not frozen at build.
export const dynamic = "force-dynamic";

async function resolveOffer(params: Props["params"]) {
  const { locale, state, city, service } = await params;
  const location = getLocationByPath(state, city);
  if (!location) return notFound();
  const config = getRedLightPilotConfig(location, service);
  if (!config) return notFound();
  return { location, model: buildRedLightPilotModel(location, config, locale) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return redLightPilotMetadata((await resolveOffer(params)).model);
}

export default async function LocationOfferPage({ params }: Props) {
  const { location, model } = await resolveOffer(params);
  return <>
    <script id="schema-red-light-pilot" type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(buildRedLightPilotSchema(location, model)).replace(/</g, "\\u003c") }} />
    <RedLightPilotPage location={location} model={model} />
  </>;
}
