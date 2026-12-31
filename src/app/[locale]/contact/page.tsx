import { locationButtonClass } from "@/components/location/location-button";
import type { Metadata } from "next";
import Link from "next/link";

const SITE_URL = "https://www.zivel.com";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const enUrl = `${SITE_URL}/contact`;
  const esUrl = `${SITE_URL}/es/contact`;
  const canonicalUrl = locale === "es" ? esUrl : enUrl;
  return {
    title: "Contact",
    description: "Get in touch with Zivel. Find your local studio and contact them by email or phone.",
    alternates: {
      canonical: canonicalUrl,
      languages: { en: enUrl, es: esUrl, "x-default": enUrl },
    },
  };
}

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-6 py-32">
      <span className="zv-tagline mb-6 block">Get in Touch</span>
      <h1 className="font-serif text-5xl md:text-7xl font-light tracking-tight mb-6">
        Contact Us
      </h1>
      <span className="zv-gold-line mb-8 mx-auto" />
      <p className="text-white/60 text-lg md:text-xl max-w-xl leading-relaxed mb-12">
        A full contact page is on the way. For now, please contact your local
        studio by email or phone.
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        <Link href="/locations" className={locationButtonClass}>
          Find Your Studio
        </Link>
        <Link href="/" className={locationButtonClass}>
          Back to Home
        </Link>
      </div>
    </div>
  );
}
