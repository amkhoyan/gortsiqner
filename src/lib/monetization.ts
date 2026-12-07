/**
 * Support and ad settings. Everything here is public (it ends up in the page
 * HTML anyway), so it lives in code rather than in secrets.
 *
 * Leave a value empty and the feature it drives renders nothing: no coffee
 * button, no AdSense script, no ad boxes, an empty ads.txt.
 */

/** Buy Me a Coffee username, as in https://buymeacoffee.com/<username>. */
export const BMC_USERNAME = "";

/** AdSense publisher id, "ca-pub-" followed by 16 digits. */
export const ADSENSE_CLIENT = "";

/**
 * Ad unit ids (AdSense > Ads > By ad unit > Display ads, "Responsive").
 * Ads appear only in these slots, never inside a tool's work area, so Auto
 * ads should stay off in the AdSense dashboard.
 */
export const ADSENSE_SLOTS = {
  /** Under the tool, after its content, on every tool page. */
  tool: "",
  /** Between catalog sections on the home page. */
  home: "",
} as const;

export const BMC_URL = BMC_USERNAME ? `https://buymeacoffee.com/${BMC_USERNAME}` : "";

export const ADS_ENABLED = /^ca-pub-\d{16}$/.test(ADSENSE_CLIENT);

/** The ads.txt line Google asks for: "google.com, pub-…, DIRECT, f08c47fec0942fa0". */
export function adsTxt(): string {
  if (!ADS_ENABLED) return "# No authorized ad sellers yet.\n";
  const pub = ADSENSE_CLIENT.replace(/^ca-/, "");
  return `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n`;
}
