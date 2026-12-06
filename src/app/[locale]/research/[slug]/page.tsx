import { serializeJsonLd } from "@/lib/structured-data";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getResearchBySlug, researchSources } from "@/lib/data/research";
import { getRelatedServicesForResearchSlug } from "@/lib/data/serviceLinks";
import { getServiceBySlug } from "@/lib/data/services";

export function generateStaticParams() {
  return researchSources.map((s) => ({ slug: s.slug ?? s.id }));
}

const SITE_URL = "https://www.zivel.com";

type Props = { params: Promise<{ slug: string; locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, locale } = await params;
  const s = getResearchBySlug(slug);
  if (!s) return {};
  const identifier = s.slug ?? s.id;
  const basePath = `/research/${identifier}`;
  const enUrl = `${SITE_URL}${basePath}`;
  const esUrl = `${SITE_URL}/es${basePath}`;
  const canonicalUrl = locale === "es" ? esUrl : enUrl;
  return {
    title: s.title,
    description: s.summary,
    alternates: {
      canonical: canonicalUrl,
      languages: { en: enUrl, es: esUrl, "x-default": enUrl },
    },
  };
}

export default async function ResearchSourcePage({ params }: Props) {
  const { slug } = await params;
  const s = getResearchBySlug(slug);
  if (!s) return notFound();

  const identifier = s.slug ?? s.id ?? slug;

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "ScholarlyArticle",
    headline: s.title,
    description: s.summary,
    ...(s.authors?.length && { author: s.authors.map((name) => ({ "@type": "Person", name })) }),
    ...(s.year && { datePublished: String(s.year) }),
    ...(s.journal && { isPartOf: { "@type": "Periodical", name: s.journal } }),
    url: s.url,
    mainEntityOfPage: `${SITE_URL}/research/${identifier}`,
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home",      item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Research",  item: `${SITE_URL}/research` },
      { "@type": "ListItem", position: 3, name: s.title,     item: `${SITE_URL}/research/${identifier}` },
    ],
  };

  const relatedServiceSlugs = getRelatedServicesForResearchSlug(s.slug ?? s.id ?? "");
  const relatedServices = relatedServiceSlugs.map(getServiceBySlug).filter((svc): svc is NonNullable<typeof svc> => Boolean(svc));

  return (
    <div className="section space-y-8 max-w-3xl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }} />
      <nav aria-label="Breadcrumb" className="mb-2">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs text-white/50">
          <li><Link href="/" className="hover:text-white transition-colors">Home</Link></li>
          <li aria-hidden="true" className="text-white/30">/</li>
          <li><Link href="/research" className="hover:text-white transition-colors">Research</Link></li>
          <li aria-hidden="true" className="text-white/30">/</li>
          <li className="text-white/70">{s.title}</li>
        </ol>
      </nav>
      <div className="space-y-2">
        <h1>{s.title}</h1>
        <p className="text-white/70">{s.summary}</p>
        {s.authors?.length ? (
          <div className="text-xs text-white/60">{s.authors.join(", ")}</div>
        ) : null}
        <div className="text-xs text-white/50">
          {s.journal ?? s.source ?? ""}{s.year ? ` • ${s.year}` : ""}
        </div>
      </div>

      <div className="rounded-2xl border-subtle bg-card p-6 space-y-3">
        <div className="text-sm text-white/80">Original source</div>
        <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-sm text-[var(--zivel-gold)] underline break-all">
          {s.url}
        </a>
      </div>

      {/* RELATED SERVICES (cross-linked) */}
      {relatedServices.length > 0 && (
        <section className="space-y-4 pt-6 border-t border-white/10">
          <h2 className="text-lg">Related Services</h2>
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {relatedServices.slice(0, 6).map((svc) => (
              <Link
                key={svc.slug}
                href={`/services/${svc.slug}`}
                className="rounded-xl border-subtle bg-card p-4 hover:border-white/20 hover:bg-white/10"
              >
                <div className="font-semibold text-white">{svc.name}</div>
                <div className="mt-1 text-xs text-white/60">Explore {svc.name} →</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Link href="/research" className="text-sm text-white/70 hover:text-[var(--zivel-gold)]">
        ← Back to all sources
      </Link>
    </div>
  );
}
