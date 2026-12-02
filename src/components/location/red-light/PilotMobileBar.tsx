"use client";

import { useEffect, useState } from "react";
import type { RedLightPilotModel } from "@/lib/red-light-pilot";
import PilotActions from "./PilotActions";
import styles from "./RedLightPilotPage.module.css";

export default function PilotMobileBar({ model }: { model: RedLightPilotModel }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const isObstructed = () => {
      const isVisible = (el: HTMLElement) => {
        const style = window.getComputedStyle(el);
        return el.getClientRects().length > 0 && style.visibility !== "hidden" && style.display !== "none";
      };
      const dialogs = Array.from(document.querySelectorAll<HTMLElement>(
        '[role="dialog"], dialog[open], [aria-modal="true"]',
      )).filter(isVisible);
      const cookieNotice = document.querySelector<HTMLElement>(
        '[role="dialog"][aria-label="Cookie notice"]',
      );
      const cherryWidget = Array.from(document.querySelectorAll<HTMLElement>(
        '[id*="cherry" i], [class*="cherry" i], #widget-floatingEstimator-mount',
      )).some((el) => {
        const marker = `${el.id} ${typeof el.className === "string" ? el.className : ""}`.toLowerCase();
        return (marker.includes("cherry") || el.id === "widget-floatingEstimator-mount") && isVisible(el);
      });
      const active = document.activeElement;
      const inquiryFocused = active instanceof HTMLElement
        && !!active.closest("#inquiry")
        && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName);
      return (!!cookieNotice && isVisible(cookieNotice)) || dialogs.some((el) => el.getAttribute("aria-label") !== "Cookie notice")
        || cherryWidget || inquiryFocused;
    };

    const sync = () => setVisible(!isObstructed());
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["role", "aria-label", "aria-modal", "open", "class", "style"],
    });
    const onFocusOut = () => window.setTimeout(sync, 0);
    document.addEventListener("focusin", sync);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      observer.disconnect();
      document.removeEventListener("focusin", sync);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  return (
    <div className={`${styles.mobileBar} ${visible ? styles.mobileBarVisible : ""}`} aria-hidden={!visible} inert={!visible}>
      <PilotActions model={model} compact showContact={false} position="mobile-sticky" />
    </div>
  );
}
