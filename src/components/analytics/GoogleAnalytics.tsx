"use client";

import Script from "next/script";
import { useEffect } from "react";
import { onConsentChange, readConsent } from "@/lib/analytics/consent";

// Loads Google's tag, but only once a measurement id exists and only in a shape that records
// nothing until the visitor agrees. Consent Mode v2 is the mechanism: every storage signal starts
// denied, so the tag can sit on the page from the first paint without setting a cookie, and the
// `consent: update` below is what switches measurement on.

/** Runs before Google's own script, so the denied defaults are already in the queue when it loads. */
const bootstrap = (id: string) => `window.dataLayer=window.dataLayer||[];
function gtag(){dataLayer.push(arguments)}
window.gtag=gtag;
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});
gtag('js',new Date());
gtag('config','${id}',{send_page_view:false,anonymize_ip:true});`;

/**
 * Queues a consent answer. The queue is read by Google's script whenever it arrives, so this works
 * whether it has loaded yet or never loads at all.
 */
function updateConsent(granted: boolean) {
  const storage = granted ? "granted" : "denied";
  const consent = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: storage };
  if (window.gtag) {
    window.gtag("consent", "update", consent);
    return;
  }
  window.dataLayer = window.dataLayer ?? [];
  window.dataLayer.push(["consent", "update", consent]);
}

export function GoogleAnalytics({ id }: { id: string }) {
  // The stored answer is only read after mount: on the server there is no storage to read, and
  // branching the script's text on it would make the markup differ between server and browser.
  useEffect(() => {
    if (readConsent() === "granted") updateConsent(true);
    return onConsentChange((consent) => updateConsent(consent === "granted"));
  }, []);

  return (
    <>
      {/* The measurement id is public by design and is the only value interpolated here. */}
      <Script id="ga-consent-defaults" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: bootstrap(id) }} />
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`} strategy="afterInteractive" />
    </>
  );
}
