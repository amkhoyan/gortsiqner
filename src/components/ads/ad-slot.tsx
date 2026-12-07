"use client";

/**
 * One responsive AdSense unit, labelled as an ad. Placed only outside tool
 * work areas (under the tool, between home sections). Renders nothing until
 * the publisher id and this slot's id are set in src/lib/monetization.ts, and
 * hides itself when AdSense has no ad to fill it.
 */

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { ADSENSE_CLIENT, ADSENSE_SLOTS, ADS_ENABLED } from "@/lib/monetization";
import { useRd } from "@/components/redesign/strings";
import s from "./ad-slot.module.css";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

type Placement = keyof typeof ADSENSE_SLOTS;

export function AdSlot({ placement }: { placement: Placement }) {
  const slot = ADSENSE_SLOTS[placement];
  const pathname = usePathname();
  if (!ADS_ENABLED || !slot) return null;
  // A fresh <ins> per page: AdSense fills each element once, and the tools
  // layout stays mounted across client-side navigation.
  return <AdUnit key={pathname} slot={slot} placement={placement} />;
}

function AdUnit({ slot, placement }: { slot: string; placement: Placement }) {
  const d = useRd();
  const pushed = useRef(false);
  useEffect(() => {
    if (pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      /* blocked by an ad blocker, or the script failed: leave the box empty */
    }
  }, []);
  return (
    <aside className={s.wrap} data-placement={placement} aria-label={d.ad}>
      <span className={s.label}>{d.ad}</span>
      <ins
        className={`adsbygoogle ${s.ins}`}
        style={{ display: "block" }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
