import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Location } from "@/types/location";
import type { RedLightPilotModel } from "@/lib/red-light-pilot";
import ContactForm from "@/components/location/ContactForm";
import PilotActions from "./PilotActions";
import PilotMobileBar from "./PilotMobileBar";
import PilotAttribution from "./PilotAttribution";
import styles from "./RedLightPilotPage.module.css";

type Props = { location: Location; model: RedLightPilotModel };

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className={styles.eyebrow}>{children}</p>;
}

export default function RedLightPilotPage({ location, model }: Props) {
  const offerOn = model.offerActive;
  const address = location.contact?.address;

  return (
    <main id="main-content" tabIndex={-1} className={styles.page}>
      <PilotAttribution offerId={model.offer.id} locationName={model.locationName} />
      <nav className={styles.breadcrumb} aria-label="Breadcrumb">
        <Link href={model.locationHref}>{model.locationName}</Link>
        <span aria-hidden="true">/</span>
        <span>Red Light Therapy</span>
      </nav>

      {/* 1 — Hero and immediate $47 offer */}
      <section className={styles.hero} aria-labelledby="page-title">
        <div className={styles.heroCopy}>
          <Eyebrow>{model.cityLabel} · Zivel wellness studio</Eyebrow>
          <h1 id="page-title">{model.h1}</h1>
          <p className={styles.heroLead}>
            Make room for a little recovery time. Explore red light therapy at {model.locationName},
            with a featured way to pair it with compression in one visit.
          </p>
          {offerOn && (
            <div className={styles.heroOffer}>
              <span className={styles.offerKicker}>{model.offer.name.toUpperCase()}</span>
              <div className={styles.heroPriceRow}>
                <strong>{model.priceLabel}</strong><span>red light therapy + compression therapy</span>
              </div>
              <p>{model.offer.headline}</p>
              <PilotActions model={model} position="hero" />
              <p className={styles.terms}>Terms and conditions apply. <Link href={model.termsHref}>View terms</Link></p>
            </div>
          )}
          {!offerOn && <PilotActions model={model} />}
        </div>
        <figure className={styles.heroVisual}>
          <Image
            src={model.imagery.redLight.src}
            alt={model.imagery.redLight.alt}
            width={900}
            height={700}
            priority
            sizes="(max-width: 760px) 100vw, 52vw"
            className={styles.heroImage}
          />
          <figcaption>{model.imagery.redLight.caption}</figcaption>
          <div className={styles.imageStamp}><span>01</span> ZIVEL BRAND PHOTOGRAPHY</div>
        </figure>
      </section>

      {/* 2 — Verified trust indicators */}
      <section className={styles.trustStrip} aria-label="At a glance">
        <div><strong>01</strong><span>At {model.locationName}</span></div>
        <div><strong>02</strong><span>{offerOn ? "Two experiences in the featured offer" : "Red light wellness experience"}</span></div>
        <div><strong>03</strong><span>Book through the studio schedule</span></div>
      </section>

      {/* 3 — Featured offer */}
      {offerOn && (
        <section id="recovery-duo" className={`${styles.section} ${styles.offerSection}`}>
          <div className={styles.sectionIntro}>
            <Eyebrow>THE FEATURED EXPERIENCE</Eyebrow>
            <h2>Explore The Recovery Duo.</h2>
            <p>{model.offer.description}</p>
          </div>
          <div className={styles.offerPanel}>
            <div>
              <span className={styles.offerKicker}>{model.offer.name.toUpperCase()}</span>
              <h3>{model.offer.headline}</h3>
              <p>Red light therapy and compression therapy together at {model.locationName}.</p>
              <p className={styles.terms}>Terms and conditions apply. <Link href={model.termsHref}>Read the terms</Link></p>
            </div>
            <div className={styles.offerAction}>
              <span className={styles.bigPrice}>{model.priceLabel}</span>
              <span className={styles.priceContext}>for the combined experience</span>
              <PilotActions model={model} showContact={false} position="featured-offer" />
            </div>
          </div>
        </section>
      )}

      {/* 4 — Included experiences */}
      <section className={`${styles.section} ${styles.experiences}`}>
        <div className={styles.sectionIntro}>
          <Eyebrow>WHAT’S INCLUDED</Eyebrow>
          <h2>What’s included in The Recovery Duo</h2>
        </div>
        <div className={styles.experienceGrid}>
          <article className={styles.experienceCard}>
            <div className={styles.experienceImage}>
              <Image src={model.imagery.redLight.src} alt={model.imagery.redLight.alt} width={760} height={560} sizes="(max-width: 760px) 100vw, 50vw" />
              <span>01 / RED LIGHT</span>
            </div>
            <div className={styles.experienceText}>
              <Eyebrow>NEVER-ENDING ENERGY.</Eyebrow>
              <h3>Red light therapy</h3>
              <p>Experience red light therapy as part of your wellness, recovery and self-care routine.</p>
              <small>{model.imagery.redLight.caption}</small>
            </div>
          </article>
          <article className={styles.experienceCard}>
            <div className={styles.experienceImage}>
              <Image src={model.imagery.compression.src} alt={model.imagery.compression.alt} width={760} height={560} sizes="(max-width: 760px) 100vw, 50vw" />
              <span>02 / COMPRESSION</span>
            </div>
            <div className={styles.experienceText}>
              <Eyebrow>THE BEST MASSAGE YOU’VE EVER HAD.</Eyebrow>
              <h3>Compression therapy</h3>
              <p>Relax as rhythmic compression creates a massage-like experience for tired legs.</p>
              <small>{model.imagery.compression.caption}</small>
            </div>
          </article>
        </div>
        <p className={styles.brandLanguageNote}>These are Zivel brand expressions, not guarantees of results.</p>
      </section>

      {/* 5 — Cached local social proof */}
      <section className={`${styles.section} ${styles.reviewSection}`}>
        <div className={styles.reviewHeading}>
          <div><Eyebrow>LOCAL STUDIO NOTES</Eyebrow><h2>What our clients are saying</h2></div>
          {typeof model.rating === "number" && typeof model.reviewCount === "number" && (
            <div className={styles.rating}>
              <strong>{model.rating.toFixed(1)}</strong>
              <span><Link href={model.googleProfile} target="_blank" rel="noopener noreferrer">Google profile rating</Link><br />{model.reviewCount.toLocaleString()} reviews</span>
              <small>Cached {model.reviewSourceDate ? `· source ${model.reviewSourceDate}` : "profile data"}</small>
            </div>
          )}
        </div>
        {model.reviews.length > 0 ? (
          <div className={styles.reviewList}>
            {model.reviews.map((review, i) => (
              <figure className={styles.review} key={`${review.name}-${i}`}>
                <blockquote>“{review.quote}”</blockquote>
                <figcaption>
                  <span>{review.name}</span>
                  <small>{review.label}</small>
                  {review.url && <Link href={review.url} target="_blank" rel="noopener noreferrer">View source</Link>}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : <p className={styles.muted}>No local review excerpt is available for this preview.</p>}
        <p className={styles.finePrint}>Rating and review details reflect cached profile data, not a live feed. The excerpt is not a Recovery Duo review.</p>
      </section>

      {/* 6 — Why these experiences */}
      <section className={`${styles.section} ${styles.whySection}`}>
        <div className={styles.whyMark}>Z<span>·</span></div>
        <div>
          <Eyebrow>A MOMENT FOR YOURSELF</Eyebrow>
          <h2>Find your wellness experience.</h2>
          <p>{offerOn
            ? "Red light and compression are two separate wellness experiences offered at the same studio. The Recovery Duo brings both into one visit; it is not a medical treatment or a promise of a particular result."
            : "Red light therapy is offered as a non-medical wellness experience at the studio. Ask the team about current service availability."}</p>
          <PilotActions model={model} compact showContact={false} position="experience-benefits" />
        </div>
      </section>

      {/* 7 — What to expect */}
      <section id="visit" className={`${styles.section} ${styles.visitSection}`}>
        <div className={styles.sectionIntro}>
          <Eyebrow>YOUR VISIT</Eyebrow>
          <h2>What to expect during your visit</h2>
        </div>
        <div className={styles.visitSteps}>
          <div><span>01</span><h3>Choose your next step</h3><p>Book through the existing {model.cityName} schedule, or contact the team with questions about {model.offer.name}.</p></div>
          <div><span>02</span><h3>Enjoy both experiences</h3><p>The {model.priceLabel} offer combines red light therapy and compression therapy in one visit. Terms apply.</p></div>
          <div><span>03</span><h3>Get the details from the studio</h3><p>Ask the team to confirm time needed, clothing, setup and equipment-specific guidance before you visit.</p></div>
        </div>
        <PilotActions model={model} compact showContact={false} position="first-visit" />
      </section>

      {/* 8 — Science and context */}
      <section className={`${styles.section} ${styles.scienceSection}`}>
        <div className={styles.sectionIntro}>
          <Eyebrow>INFORMED WELLNESS</Eyebrow>
          <h2>The science behind red light therapy</h2>
          <p>Research findings vary by application. Results from specific research devices and protocols do not establish the effects of Zivel’s equipment or the combined Recovery Duo experience.</p>
          <div className={styles.scienceLinks}>
            <Link href="/science/red-light-therapy">Explore the Science of Red Light Therapy</Link>
            <Link href="/research">Visit the Research Hub</Link>
            <Link href="/services/red-light-therapy">About red light therapy</Link>
            <a href="https://pubmed.ncbi.nlm.nih.gov/40770824/" target="_blank" rel="noopener noreferrer">Read the 2025 umbrella review</a>
          </div>
          <p className={styles.finePrint}>Son et al. (2025), “Effects of photobiomodulation on multiple health outcomes.” Evidence certainty varies across applications.</p>
          <p className={styles.finePrint}>Zivel provides non-medical wellness services. Sessions are not intended to diagnose, treat, cure or prevent disease. Individual experiences vary. Consult a qualified healthcare professional if you have questions about whether these experiences are appropriate for you.</p>
        </div>
        <div className={styles.scienceIndex}><span>READ</span><strong>01</strong><span>RESEARCH<br />WITH CONTEXT</span></div>
      </section>

      {/* 9 — Other verified pricing and membership information */}
      <section className={`${styles.section} ${styles.pricingSection}`}>
        <div className={styles.sectionIntro}>
          <Eyebrow>PRICING, WITHOUT GUESSWORK</Eyebrow>
          <h2>Compare the options.</h2>
        </div>
        <div className={styles.pricingRows}>
          {model.singleSessionPrice && (
            <div className={styles.pricingRow}>
              <span><strong>Red light therapy</strong><small>Listed single-session price</small></span>
              <strong>{model.singleSessionPrice}</strong>
            </div>
          )}
          {offerOn && (
            <div className={`${styles.pricingRow} ${styles.pricingFeatured}`}>
              <span><strong>{model.offer.name}</strong><small>Red light + compression · combined experience</small></span>
              <strong>{model.priceLabel}</strong>
            </div>
          )}
          <p className={styles.finePrint}>{model.offer.name} price is separate from a red-light-only session. <Link href={model.pricingHref}>See {model.cityName} pricing</Link>.</p>
          <div className={styles.membershipNote}>
            <strong>Membership questions?</strong>
            <p>{model.membershipsVerified
              ? "Ask the team which current memberships include red light therapy and confirm their terms."
              : "Memberships are listed on the studio pricing page. Confirm red light eligibility, session limits and recurring terms with the team; eligibility is not verified for this preview."}</p>
          </div>
          <PilotActions model={model} compact showContact={false} position="pricing" />
        </div>
      </section>

      {/* 10 — Server-rendered native FAQ */}
      <section id="faqs" className={`${styles.section} ${styles.faqSection}`}>
        <div className={styles.sectionIntro}>
          <Eyebrow>GOOD TO KNOW</Eyebrow>
          <h2>Frequently asked questions</h2>
        </div>
        <div className={styles.faqList}>
          {model.faqs
            .filter((faq) => offerOn || !/recovery duo|\$47/i.test(`${faq.question} ${faq.answer}`))
            .map((faq) => (
            <details key={faq.question} className={styles.faq}>
              <summary>{faq.question}<span aria-hidden="true">+</span></summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      {/* 11 — Local information and directions */}
      <section className={`${styles.section} ${styles.locationSection}`}>
        <div className={styles.locationCopy}>
          <Eyebrow>COME BY THE STUDIO</Eyebrow>
          <h2>{model.locationName}</h2>
          <p>{model.cityLabel}</p>
          {address && <address>{address}</address>}
          {location.contact?.phone && <a href={`tel:${location.contact.phone.replace(/[^\d+]/g, "")}`}>{location.contact.phone}</a>}
          {location.contact?.parking && <p>{location.contact.parking}</p>}
          {location.hours && (
            <dl className={styles.hours}>
              {Object.entries(location.hours).map(([day, hours]) => hours && <div key={day}><dt>{day}</dt><dd>{hours}</dd></div>)}
            </dl>
          )}
          <div className={styles.locationLinks}>
            <a href={model.directionsUrl} target="_blank" rel="noopener noreferrer">Get directions</a>
            <Link href={model.locationHref}>Location details</Link>
          </div>
        </div>
        <div className={styles.mapWrap}>
          <iframe
            src={model.mapUrl}
            title={`Map showing ${model.locationName}`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      </section>

      {/* 12 — Complementary services */}
      <section className={`${styles.section} ${styles.complementarySection}`}>
        <div className={styles.sectionIntro}>
          <Eyebrow>MORE AT {model.cityName}</Eyebrow>
          <h2>Explore other studio services</h2>
        </div>
        <div className={styles.serviceLinks}>
          {model.complementaryServices.map((service) => (
            <Link href={service.href} className={styles.serviceLink} key={service.href}>
              <span>{service.name}</span><span aria-hidden="true">↗</span>
            </Link>
          ))}
        </div>
      </section>

      {/* 13 — Final conversion */}
      <section className={styles.finalCta}>
        <div>
          <Eyebrow>YOUR NEXT VISIT, YOUR WAY</Eyebrow>
          <h2>{offerOn ? "Ready to recharge?" : "Make time for your visit."}</h2>
          <p>{offerOn ? `Red light therapy and compression therapy together at ${model.locationName}.` : `Explore red light therapy at ${model.locationName}.`}</p>
        </div>
        <div className={styles.finalActions}>
          <PilotActions model={model} position="final" />
          {offerOn && <p className={styles.terms}>Terms and conditions apply. <Link href={model.termsHref}>View terms</Link></p>}
        </div>
      </section>

      <section id="inquiry" className={`${styles.section} ${styles.inquirySection}`}>
        <div className={styles.inquiryIntro}>
          <Eyebrow>WE’RE HERE TO HELP</Eyebrow>
          <h2>Have questions?</h2>
          <p>Send a note to the {model.cityName} team about the experiences, scheduling or offer terms. This form is an inquiry, not a booking or purchase.</p>
        </div>
        <div className={styles.contactForm}>
          <ContactForm
            locationSlug={location.slug}
            locationName={location.name}
            locationPhone={location.contact?.phone ?? ""}
            locationEmail={location.contact?.email}
            inquiryContext={location.citySlug === "buckhead" ? "buckhead-recovery-duo" : undefined}
          />
        </div>
      </section>

      {/* 14 — Responsive sticky purchase / booking bar */}
      <PilotMobileBar model={model} />
    </main>
  );
}
