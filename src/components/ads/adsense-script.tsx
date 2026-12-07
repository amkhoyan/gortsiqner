import Script from "next/script";
import { ADSENSE_CLIENT, ADS_ENABLED } from "@/lib/monetization";

/**
 * The AdSense loader, once per page. Renders nothing until a publisher id is
 * set in src/lib/monetization.ts. EEA/UK/Swiss consent is handled by the
 * Google-certified CMP that AdSense serves through this same script once
 * "Privacy & messaging > European regulations" is published in AdSense.
 */
export function AdSenseScript() {
  if (!ADS_ENABLED) return null;
  return (
    <Script
      id="adsense"
      async
      strategy="afterInteractive"
      crossOrigin="anonymous"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
    />
  );
}
