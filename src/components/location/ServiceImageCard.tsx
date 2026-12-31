"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { ServiceCardActions } from "@/lib/data/service-card-links";
import { getLocationServiceImage, getLocationServiceImagePosition, getNationalServiceImage } from "@/lib/data/location-service-images";

type ServiceImageCardProps = {
  slug: string;
  name: string;
  description?: string;
  citySlug: string;
  cityName: string;
  variant: "light" | "dark";
  localHref?: string;
  cardImage?: string;
  imageAlt?: string;
  comingSoon?: boolean;
  /** Adds Book Now / Buy Now buttons; the card then links from image, name and Explore. */
  actions?: ServiceCardActions;
};

export default function ServiceImageCard({
  slug,
  name,
  description,
  citySlug,
  cityName,
  variant,
  localHref,
  cardImage,
  imageAlt,
  comingSoon,
  actions,
}: ServiceImageCardProps) {
  const nationalSrc = getNationalServiceImage(slug);
  const [src, setSrc] = useState(() => cardImage ?? getLocationServiceImage(citySlug, slug));

  const isDark = variant === "dark";
  const href = localHref ?? `/services/${slug}`;

  // With buttons the card cannot be one big link: links may not be nested.
  const toService = (children: ReactNode, className = "block", hidden = false) =>
    actions ? (
      <Link href={href} className={className} {...(hidden ? { tabIndex: -1, "aria-hidden": true } : {})}>
        {children}
      </Link>
    ) : (
      children
    );
  const buttonBase = "flex-1 whitespace-nowrap rounded-full border px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider transition-colors";
  const buttons = actions && [
    { label: "Book Now", to: actions.bookHref, style: "border-[var(--zivel-gold)] bg-[var(--zivel-gold)] text-black hover:bg-[var(--zivel-gold-light)]" },
    { label: "Buy Now", to: actions.buyHref, style: "border-[var(--zivel-gold)] bg-[#14110b] text-[var(--zivel-gold-light)] hover:bg-black" },
  ];

  const image = (
    <>
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <Image
          src={src}
          alt={imageAlt ?? `Zivel ${name} at ${cityName} Location`}
          fill
          className="object-cover transition-transform duration-700 group-hover:scale-110"
          style={getLocationServiceImagePosition(citySlug, slug) === "center top"
            ? { objectPosition: "center top", transformOrigin: "center top" } : undefined}
          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
          onError={() => {
            if (src !== nationalSrc) setSrc(nationalSrc);
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
      </div>
    </>
  );
  const explore = (
        <span
          className={`text-sm font-medium flex items-center gap-2 ${
            isDark ? "text-[var(--zivel-gold)]" : "text-[var(--zivel-gold-dark)]"
          }`}
        >
          Explore
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            className="transition-transform duration-300 group-hover:translate-x-1"
          >
            <path
              d="M3 8H13M13 8L9 4M13 8L9 12"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
  );
  const content = (
    <>
      {toService(image, "block", true)}
      <div className="p-6">
        <h3
          className={`text-xl mb-3 transition-colors duration-500 ${
            isDark
              ? "text-white group-hover:text-[var(--zivel-gold)]"
              : "text-black/85 group-hover:text-[var(--zivel-gold-dark)]"
          }`}
        >
          {toService(name)}
        </h3>
        {comingSoon && (
          <p className={`mb-4 text-sm font-semibold tracking-widest ${isDark ? "text-[var(--zivel-gold)]" : "text-[var(--zivel-gold-dark)]"}`}>
            COMING SOON
          </p>
        )}
        {description && (
          <p
            className={`text-sm line-clamp-3 mb-6 ${
              isDark ? "text-white/60" : "text-black/55"
            }`}
          >
            {description}
          </p>
        )}
        {buttons && (
          <div className="mb-5 flex flex-wrap gap-3">
            {buttons.map(({ label, to, style }) => {
              const props = { className: `${buttonBase} ${style}`, "aria-label": `${label}: ${name}` };
              return to.startsWith("/") ? (
                <Link key={label} href={to} {...props}>{label}</Link>
              ) : (
                <a key={label} href={to} {...(to.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...props}>{label}</a>
              );
            })}
          </div>
        )}
        {toService(explore, "inline-block")}
      </div>
    </>
  );

  const cardClass = "block zv-luxury-card overflow-hidden h-full group";
  return actions ? (
    <div className={cardClass}>{content}</div>
  ) : (
    <Link href={href} className={cardClass}>
      {content}
    </Link>
  );
}
