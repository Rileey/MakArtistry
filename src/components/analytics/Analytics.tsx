"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { onConsentChange } from "@/lib/analytics/consent";
import { flushAnalytics, track, watchForLeave } from "@/lib/analytics/track";
import { ConsentBanner } from "@/components/analytics/ConsentBanner";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";

// The one piece that mounts with the app: it records each page a visitor opens, makes sure whatever
// is queued leaves before the tab does, and asks for consent. Everything it calls is a no-op until
// the visitor has said yes, so this can sit in the layout unconditionally.

function PageViews() {
  const pathname = usePathname();
  const search = useSearchParams().toString();

  useEffect(() => {
    const record = () => track("page_view", { page_path: search ? `${pathname}?${search}` : pathname });
    record();
    // Someone who accepts part-way through a visit should still have that first page counted.
    return onConsentChange((consent) => {
      if (consent === "granted") record();
    });
  }, [pathname, search]);

  return null;
}

export function Analytics() {
  const id = process.env.NEXT_PUBLIC_GA_ID;

  useEffect(() => {
    const stop = watchForLeave();
    return () => {
      flushAnalytics();
      stop();
    };
  }, []);

  return (
    <>
      {/* No measurement id yet means Google is simply absent; the shop's own records continue. */}
      {id ? <GoogleAnalytics id={id} /> : null}
      <Suspense fallback={null}>
        <PageViews />
      </Suspense>
      <ConsentBanner />
    </>
  );
}
