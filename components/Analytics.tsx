"use client";

import { useEffect, useState } from "react";
import { GA_ID } from "@/lib/analytics";

const CONSENT_KEY = "gotovo-do-uroku-analytics-consent";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

type Consent = "accepted" | "rejected" | null;

export function Analytics() {
  const [consent, setConsent] = useState<Consent>(null);
  const [showChoice, setShowChoice] = useState(false);

  useEffect(() => {
    if (!GA_ID || !/^G-[A-Z0-9]+$/.test(GA_ID)) return;
    const saved = window.localStorage.getItem(CONSENT_KEY);
    if (saved === "accepted" || saved === "rejected") setConsent(saved);
    else setShowChoice(true);
    const openSettings = () => setShowChoice(true);
    window.addEventListener("analytics-consent-open", openSettings);
    return () => window.removeEventListener("analytics-consent-open", openSettings);
  }, []);

  useEffect(() => {
    if (consent !== "accepted" || !GA_ID) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function (..._args: unknown[]) {
      // gtag.js expects the native arguments object, not a rest-parameter array.
      window.dataLayer?.push(arguments);
    };
    // No tag loads before an affirmative choice; advertising remains disabled.
    window.gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    window.gtag("set", "allow_google_signals", false);
    window.gtag("js", new Date());
    window.gtag("config", GA_ID);

    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(script);

    const trackMaterialClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[data-analytics-vseosvita]");
      if (!link || !window.gtag) return;
      window.gtag("event", "vseosvita_material_click", {
        material_id: link.dataset.materialId,
        material_slug: link.dataset.materialSlug,
        material_url: link.href,
        link_location: link.dataset.linkLocation,
      });
    };
    document.addEventListener("click", trackMaterialClick);
    return () => {
      document.removeEventListener("click", trackMaterialClick);
      script.remove();
      window.gtag?.("consent", "update", { analytics_storage: "denied" });
    };
  }, [consent]);

  if (!GA_ID || !/^G-[A-Z0-9]+$/.test(GA_ID) || !showChoice) return null;

  const choose = (value: Exclude<Consent, null>) => {
    window.localStorage.setItem(CONSENT_KEY, value);
    if (consent === "accepted" && value === "rejected") {
      window.location.reload();
      return;
    }
    setConsent(value);
    setShowChoice(false);
  };

  return (
    <aside className="analytics-consent" aria-label="Налаштування аналітики">
      <p>
        Допоможи нам зрозуміти, які матеріали корисні: дозволь статистику
        відвідувань і переходів на Всеосвіту. Докладніше — у{" "}
        <a href="/privacy/">політиці конфіденційності</a>.
      </p>
      <div className="analytics-consent-actions">
        <button type="button" onClick={() => choose("rejected")}>
          Відхилити
        </button>
        <button type="button" onClick={() => choose("accepted")}>
          Дозволити аналітику
        </button>
      </div>
    </aside>
  );
}
