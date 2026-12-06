"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { STATIC_EXPORT } from "./build-target";

/**
 * Read-only query string for client components.
 *
 * `useSearchParams()` needs a <Suspense> boundary under `output: "export"`, or
 * the whole page bails out of static rendering and the build fails. The static
 * build reads `window.location.search` once on mount instead (empty during the
 * prerender). Picked at module load from a build-time constant, so each build
 * calls exactly one hook, always in the same order.
 */
function useLocationSearchParams(): URLSearchParams {
  const [params] = useState(
    () =>
      new URLSearchParams(
        typeof window === "undefined" ? "" : window.location.search,
      ),
  );
  return params;
}

export const useSearchParamsSafe: () => Pick<
  URLSearchParams,
  "get" | "has" | "toString"
> = STATIC_EXPORT ? useLocationSearchParams : useSearchParams;
