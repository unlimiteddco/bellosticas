"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  captureFirstTouchIfNeeded,
  getVisitorId,
} from "@/lib/tracking";

/** Refresh session activity during navigation without losing the original entry. */
export function TrackingBootstrap() {
  const pathname = usePathname();
  useEffect(() => {
    getVisitorId();
    captureFirstTouchIfNeeded();
  }, [pathname]);

  return null;
}
