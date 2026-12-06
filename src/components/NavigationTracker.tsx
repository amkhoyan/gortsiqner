"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useRecentToolsStore } from "@/store/recent-tools-store";
import { findToolByHref } from "@/lib/tools-config";
import { splitLocalePath } from "@/lib/locales";

export default function NavigationTracker() {
  const pathname = usePathname();
  const { addRecentTool } = useRecentToolsStore();

  useEffect(() => {
    // Only track tool pages. Tools are keyed by "/tools/<slug>": drop any
    // locale prefix and the trailing slash the static export adds.
    const path = splitLocalePath(pathname || "/").path.replace(/\/$/, "");
    if (path.startsWith("/tools/")) {
      const tool = findToolByHref(path);
      if (tool && tool.available) {
        addRecentTool(path);
      }
    }
  }, [pathname, addRecentTool]);

  return null; // This component doesn't render anything
}
