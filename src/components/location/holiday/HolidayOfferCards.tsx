import Image from "next/image";
import { Fragment } from "react";
import {
  HOLIDAY_OFFER_DISCLAIMER,
  type HolidayOffer,
} from "./holiday-offers";
import styles from "./HolidayOfferCards.module.css";

export type HolidayOfferCardsProps = {
  variant?: "hero" | "pricing";
  offers: readonly HolidayOffer[];
  groupHeadings?: Readonly<Record<number, string>>;
  groupDescriptions?: Readonly<Record<number, string>>;
  showDisclaimer?: boolean;
};

export default function HolidayOfferCards({
  variant = "hero",
  offers,
  groupHeadings,
  groupDescriptions,
  showDisclaimer = true,
}: HolidayOfferCardsProps) {
  const gridClass = offers.length === 1 ? styles.offersSingle
    : offers.length === 2 ? `${styles.offers} ${styles.offersPair}` : styles.offers;

  return (
    <section className={styles.offerSection} data-variant={variant} aria-label="Holiday offers">
      <div className={gridClass}>
        {offers.map((offer, index) => (
          <Fragment key={offer.id}>
          {groupHeadings?.[index] && (
            <h2 className={styles.groupHeading}>{groupHeadings[index]}</h2>
          )}
          {groupDescriptions?.[index] && (
            <p className={styles.groupDescription}>{groupDescriptions[index]}</p>
          )}
          <article
            className={styles.card}
            data-offer-id={offer.id}
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className={styles.photo}>
              <Image
                src={offer.image}
                alt={offer.imageAlt}
                width={800}
                height={410}
                sizes="(max-width: 700px) 100vw, (max-width: 1080px) 33vw, 390px"
                className={styles.photoImage}
                style={{
                  objectPosition: offer.imagePosition,
                  scale: offer.imageZoom,
                  transformOrigin: offer.imagePosition,
                }}
              />
              <div className={styles.photoShade} aria-hidden="true" />
            </div>
            <div className={styles.cardContent}>
              <h2 className={styles.offerTitle}>{offer.title}</h2>
              {offer.regularPrice && (
                <p className={styles.regularPrice}>
                  Regularly <del>{offer.regularPrice}</del>
                </p>
              )}
              {offer.price && (
                <div className={styles.price}>
                  {offer.price.endsWith("+")
                    ? <>{offer.price.slice(0, -1)}<span className={styles.priceSuffix}>+</span></>
                    : offer.price}
                </div>
              )}
              {offer.description && (
                <p className={offer.additionalDescription
                  ? `${styles.description} ${styles.descriptionCompact}` : styles.description}>
                  {offer.additionalDescription
                    ? <><span>{offer.description}</span><span>{offer.additionalDescription}</span></>
                    : offer.description}
                </p>
              )}
              {offer.title.toLowerCase() === "gift card" && (
                <p className={styles.giftCardUsage}>For any Recovery or Premium service or package.</p>
              )}
              {offer.purchaseUrl ? <a
                href={offer.purchaseUrl}
                target={offer.purchaseUrl.startsWith("/") ? undefined : "_blank"}
                rel={offer.purchaseUrl.startsWith("/") ? undefined : "noopener noreferrer"}
                className={styles.action}
              >
                {offer.action}<span aria-hidden="true">›</span>
              </a> : <button className={styles.action} disabled>Link pending</button>}
              {offer.secondaryAction && (
                <a
                  href={offer.secondaryAction.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${styles.action} ${styles.secondaryAction}`}
                >
                  {offer.secondaryAction.label}<span aria-hidden="true">›</span>
                </a>
              )}
            </div>
          </article>
          </Fragment>
        ))}
      </div>
      {showDisclaimer && <p className={styles.disclaimer}>{HOLIDAY_OFFER_DISCLAIMER}</p>}
    </section>
  );
}
