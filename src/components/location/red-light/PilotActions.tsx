import type { RedLightPilotModel } from "@/lib/red-light-pilot";
import styles from "./RedLightPilotPage.module.css";
import PilotActionLink from "./PilotActionLink";

type Props = {
  model: RedLightPilotModel;
  compact?: boolean;
  showContact?: boolean;
  position?: string;
};

export default function PilotActions({ model, compact = false, showContact = true, position = "content" }: Props) {
  const purchaseLabel = compact
    ? `Purchase — ${model.priceLabel}`
    : `Purchase Your ${model.offer.name.replace(/^The /, "")} — ${model.priceLabel}`;
  return (
    <div className={`${styles.actions} ${compact ? styles.actionsCompact : ""}`}>
      {model.offerActive && model.purchaseUrl ? (
        <PilotActionLink action="purchase" position={position} locationId={model.locationName} offerId={model.offer.id}
          href={model.purchaseUrl}
          className={`${styles.button} ${styles.buttonGold}`}
          target={model.purchaseUrl.startsWith("http") ? "_blank" : undefined}
          rel={model.purchaseUrl.startsWith("http") ? "noopener noreferrer" : undefined}
        >
          {purchaseLabel}
        </PilotActionLink>
      ) : model.offerActive ? (
        <button type="button" className={`${styles.button} ${styles.buttonDisabled}`} disabled>
          {purchaseLabel}
          <span className={styles.previewNote}>Online checkout link pending for this preview</span>
        </button>
      ) : null}
      <PilotActionLink action="booking" position={position} locationId={model.locationName} offerId={model.offer.id} href={model.bookingUrl} className={`${styles.button} ${styles.buttonOutline}`}>
        Book Your Visit
      </PilotActionLink>
      {showContact && (
        <PilotActionLink action="inquiry" position={position} locationId={model.locationName} offerId={model.offer.id} href="#inquiry" className={styles.contactLink}>
          Have Questions? Contact Our Team
        </PilotActionLink>
      )}
    </div>
  );
}
