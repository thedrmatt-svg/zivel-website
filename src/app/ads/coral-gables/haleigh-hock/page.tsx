import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import AdsLeadForm from "../../_shared/AdsLeadForm";
import InfluencerRecoveryFaq from "./InfluencerRecoveryFaq";
import styles from "./campaign.module.css";

export const metadata: Metadata = {
  title: "Train Strong. Recover Well. | Zivel Coral Gables × Haleigh Hock",
  description:
    "Explore recovery and wellness services at Zivel Coral Gables shared with the @haleighhock community.",
  robots: { index: false, follow: false },
};

const PHONE = "(786) 527-0842";
const TEL = "tel:+17865270842";
const LOCATION_URL = "/locations/florida/coral-gables";
const INSTAGRAM_URL = "https://www.instagram.com/haleighhock";
const SOURCE = "Coral Gables Haleigh Hock Ad";
const SERVICES = [
  "Cryotherapy",
  "Red Light Therapy",
  "Infrared Sauna",
  "Compression Therapy",
  "Float Therapy",
  "Cryo Soothe",
  "CryoLift Facial",
  "Cryo Slimming",
  "I'm not sure yet",
];
const REFERRERS = ["Haleigh Hock (@haleighhock)"];
const OFFERS = [
  "A — First recovery session free",
  "B — $49 day pass, two recovery services, same day",
  "C — Recovery membership, $69 then $139",
];
const RECOVERY_SERVICES = [
  ["Cryotherapy", "/images/home/service-cryo.jpg", "A crisp, energizing cold reset after heavy lifts or long Miami runs."],
  ["Red Light Therapy", "/locations/coral-gables/services/red-light-therapy.jpg", "A restorative glow-up session to recharge energy between training days."],
  ["Infrared Sauna", "/images/home/service-sauna.jpg", "Deep-penetrating warmth to sweat, unwind, and make room for a quieter reset."],
  ["Compression Therapy", "/images/home/service-compression.jpg", "Targeted leg recovery after strength sessions, track work, or Sunday long runs."],
  ["Float Therapy", "/images/services/dry-float/hero.jpg", "Settle into a weightless, quiet pause to decompress without getting wet."],
  ["Cryo Soothe", "/images/home/service-cryosoothe.avif", "Focused cold therapy targeted to specific sore or tight areas."],
  ["CryoLift Facial", "/images/home/service-facial.jpg", "A cooling, sculpting facial experience for a fresh, lifted glow."],
  ["Cryo Slimming", "/images/home/service-slimming.jpg", "A localized service option. Ask the Coral Gables team about suitability and details."],
];
const OFFERS_SECTION = [
  {
    label: "Start here",
    name: "First Recovery Session",
    price: "Free",
    description: "Try a recovery service before choosing what best fits your weekly training rhythm.",
    benefits: ["One recovery session", "Choose your preferred service", "A simple first visit"],
  },
  {
    label: "One-day recovery stack",
    name: "Two-Service Day Pass",
    price: "$49",
    description: "Pair two recovery services in one visit after a heavy lift, Pilates class, or long run.",
    benefits: ["Two recovery services", "Use both on the same day", "More ways to reset in one visit"],
  },
  {
    label: "Most Popular",
    name: "Recovery Membership",
    price: "$69",
    priceDetail: "first month · then $139/month",
    description: "Make recovery part of your weekly schedule with 14 recovery services every month.",
    benefits: ["14 recovery services per month", "Over 50% off first month", "30-day cancellation notice"],
    featured: true,
  },
];

export default function HaleighHockPage() {
  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <div className={`${styles.wrap} ${styles.nav}`}>
          <div className={styles.brandLockup}>
            <Link href={LOCATION_URL} aria-label="Visit Zivel Coral Gables">
              <Image src="/images/brand/zivel-logo.png" alt="Zivel" width={76} height={26} />
            </Link>
            <span className={styles.divider} aria-hidden="true" />
            <a
              className={styles.partnerHandle}
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Haleigh Hock on Instagram"
            >
              @haleighhock
            </a>
          </div>
          <div className={styles.navActions}>
            <a className={styles.phone} href={TEL}>{PHONE}</a>
            <a className={styles.button} href="#request">Explore recovery</a>
          </div>
        </div>
      </header>

      <main>
        <section className={styles.hero}>
          <div className={styles.heroImage}>
            <Image
              src="/images/ads/coral-gables-haleigh-hock-hero.jpg"
              alt="Athletic woman in a modern luxury recovery studio in Coral Gables"
              fill
              priority
              sizes="(max-width: 800px) 100vw, 64vw"
            />
          </div>
          <div className={`${styles.wrap} ${styles.heroWrap}`}>
            <div className={styles.heroContent}>
              <p className={styles.eyebrow}>Zivel Coral Gables × Haleigh Hock</p>
              <h1 className={styles.heroTitle}>
                Train strong.<br /><em>Recover well.</em>
              </h1>
              <p className={styles.heroCopy}>
                Taking your training seriously works best when recovery is part of the routine. Explore modern recovery and wellness services at Zivel Coral Gables, shared with the @haleighhock community.
              </p>
              <div className={styles.heroActions}>
                <a className={styles.button} href="#offers">See exclusive offers</a>
                <a className={styles.outlineButton} href={TEL}>Call {PHONE}</a>
              </div>
              <div className={styles.heroNote}>
                <span className={styles.noteRule} />
                <span>Zivel Coral Gables · 348 Minorca Ave</span>
              </div>
            </div>
          </div>
          <div className={styles.heroIndex} aria-hidden="true">01 / TRAIN · RECOVER · GLOW</div>
        </section>

        <div className={styles.marquee}>
          <div className={`${styles.wrap} ${styles.marqueeInner}`}>
            <span>Strong is a daily habit</span>
            <span className={styles.marqueeAccent}>Lift · run · reset · repeat</span>
            <span>Recovery belongs in the routine</span>
          </div>
        </div>

        <section className={styles.recovery}>
          <div className={styles.wrap}>
            <div className={styles.sectionHead}>
              <div>
                <p className={styles.kicker}>Your weekly training deserves a reset</p>
                <h2 className={styles.sectionTitle}>Make space for<br /><span>what’s next.</span></h2>
              </div>
              <p className={styles.lede}>
                Find your recovery rhythm in the heart of Coral Gables. Explore options, ask questions, and choose what fits your week.
              </p>
            </div>
            <div className={styles.serviceGrid}>
              {RECOVERY_SERVICES.map(([name, image, copy], index) => (
                <article className={styles.serviceCard} key={name}>
                  <div className={styles.serviceImage}>
                    <Image
                      src={image}
                      alt={`${name} service at Zivel Coral Gables`}
                      fill
                      style={name === "Red Light Therapy" ? { objectPosition: "center top" } : undefined}
                      sizes="(max-width: 460px) 100vw, (max-width: 800px) 50vw, 25vw"
                    />
                    <span className={styles.serviceNumber}>0{index + 1}</span>
                  </div>
                  <div className={styles.serviceCopy}>
                    <h3>{name}</h3>
                    <p>{copy}</p>
                  </div>
                </article>
              ))}
            </div>
            <p className={styles.serviceDisclaimer}>Services are designed to complement—not replace—rest, training fundamentals, or care from a qualified health professional.</p>
          </div>
        </section>

        <section className={styles.trainingNote}>
          <div className={`${styles.wrap} ${styles.trainingGrid}`}>
            <div className={styles.trainingMark} aria-hidden="true">02</div>
            <div>
              <p className={styles.kicker}>Strong is a lifestyle</p>
              <h2 className={styles.trainingTitle}>Respect the work.<br /><span>Respect the reset.</span></h2>
            </div>
            <p className={styles.trainingCopy}>
              From early morning strength sessions and Pilates to Sunday long runs and real life in between, a consistent recovery routine helps you keep showing up feeling your best.
            </p>
          </div>
        </section>

        <section id="offers" className={styles.offers} aria-labelledby="offers-heading">
          <div className={styles.wrap}>
            <div className={styles.offersHead}>
              <p className={styles.kicker}>A place to start</p>
              <h2 id="offers-heading" className={styles.sectionTitle}>Pick your pace.<br /><span>Keep your momentum.</span></h2>
              <p className={styles.lede}>Start with a single session, pair two recovery services in one visit, or make monthly recovery part of your routine.</p>
            </div>
            <div className={styles.offerGrid}>
              {OFFERS_SECTION.map((offer, index) => (
                <article className={`${styles.offerCard} ${offer.featured ? styles.featured : ""}`} key={offer.name}>
                  <span className={styles.offerIndex}>OPTION 0{index + 1}</span>
                  <span className={styles.offerLabel}>{offer.label}</span>
                  <h3>{offer.name}</h3>
                  <p className={styles.offerPrice}>{offer.price}</p>
                  <p className={styles.offerPriceDetail}>{offer.priceDetail ?? "\u00a0"}</p>
                  <p className={styles.offerDescription}>{offer.description}</p>
                  {offer.featured && <strong className={styles.savings}>Exclusive @haleighhock community offer</strong>}
                  <ul className={styles.offerBenefits}>{offer.benefits.map((benefit) => <li key={benefit}>{benefit}</li>)}</ul>
                  <a className={styles.offerButton} href="#request">Ask about this offer</a>
                </article>
              ))}
            </div>
            <p className={styles.offerFineprint}>Ask the Coral Gables team for current eligibility and offer details when they follow up.</p>
          </div>
        </section>

        <InfluencerRecoveryFaq />

        <section className={styles.locationSection}>
          <div className={`${styles.wrap} ${styles.locationGrid}`}>
            <div className={styles.locationIntro}>
              <p className={styles.kicker}>Right here in Coral Gables</p>
              <h2 className={styles.sectionTitle}>Your local stop<br /><span>between workouts.</span></h2>
              <p className={styles.gymDistance}>Minutes from Miracle Mile &amp; Coconut Grove.</p>
            </div>
            <div className={styles.locationContent}>
              <div className={styles.mapPanel}>
                <iframe
                  className={styles.locationMap}
                  src="https://maps.google.com/maps?q=Zivel%20Coral%20Gables%20348%20Minorca%20Ave%20Coral%20Gables%20FL%2033134&output=embed"
                  title="Map showing Zivel Coral Gables at 348 Minorca Ave, Coral Gables, Florida"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <div className={styles.mapActions}>
                  <p className={styles.driveQualifier}>Easy studio access off Minorca Ave in Coral Gables.</p>
                  <a
                    className={styles.directionsButton}
                    href="https://www.google.com/maps/dir/?api=1&destination=Zivel+Coral+Gables%2C+348+Minorca+Ave%2C+Coral+Gables%2C+FL+33134&travelmode=driving"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Get directions on Google Maps
                    <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </div>
              <div className={styles.locationCard}>
                <span className={styles.locationPin} aria-hidden="true" />
                <p className={styles.locationName}>Zivel Coral Gables</p>
                <address>348 Minorca Ave<br />Coral Gables, FL 33134</address>
                <div className={styles.locationLinks}>
                  <Link href={LOCATION_URL}>Studio details</Link>
                  <a href={TEL}>{PHONE}</a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="request" className={styles.request}>
          <div className={`${styles.wrap} ${styles.requestGrid}`}>
            <div className={styles.requestIntro}>
              <p className={styles.kicker}>Start the conversation</p>
              <h2 className={styles.sectionTitle}>Make recovery<br /><span>part of your week.</span></h2>
              <p className={styles.lede}>Tell us what you’re looking for. The Zivel Coral Gables team will follow up with details for the @haleighhock community.</p>
              <div className={styles.requestAddress}>
                <strong>Zivel Coral Gables</strong>
                <span>348 Minorca Ave, Coral Gables, FL 33134</span>
                <a href={TEL}>{PHONE}</a>
              </div>
              <Link className={styles.locationTextLink} href={LOCATION_URL}>Explore the Coral Gables studio</Link>
            </div>
            <div className={styles.formCard}>
              <p className={styles.formEyebrow}>Tell us what works for you</p>
              <h3>Request details</h3>
              <p className={styles.formSub}>Share a few details and we’ll be in touch about the options.</p>
              <AdsLeadForm
                redirectUrl="/ads/coral-gables/haleigh-hock/thank-you"
                source={SOURCE}
                serviceOptions={SERVICES}
                referralOptions={REFERRERS}
                offerOptions={OFFERS}
                formNote="We’ll follow up with your offer details."
                phonePlaceholder="(786) 555-0123"
              />
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={`${styles.wrap} ${styles.footerRow}`}>
          <span>© {new Date().getFullYear()} Zivel Coral Gables</span>
          <span><a href={TEL}>{PHONE}</a><span aria-hidden="true"> · </span><Link href="/privacy-policy">Privacy</Link></span>
        </div>
      </footer>
    </div>
  );
}
