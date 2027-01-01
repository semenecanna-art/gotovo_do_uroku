"use client";

import { GA_ID } from "@/lib/analytics";

export function AnalyticsConsentSettings() {
  if (!GA_ID) return null;
  return (
    <button
      type="button"
      className="analytics-settings-button"
      onClick={() => window.dispatchEvent(new Event("analytics-consent-open"))}
    >
      Змінити вибір щодо аналітики
    </button>
  );
}
