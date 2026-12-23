"use client";

import posthog, { type BeforeSendFn } from "posthog-js";
import { PostHogProvider as PHProvider, usePostHog } from "posthog-js/react";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, type ReactNode } from "react";

const POSTHOG_PROXY_PATH = "/ingest";
const SAFE_ATTRIBUTION_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "source",
] as const;
const SAFE_ATTRIBUTION_VALUE = /^[a-z0-9][a-z0-9_.-]{0,63}$/i;

// Drop every query parameter except well-formed campaign attribution.
function getSafeAnalyticsUrl(rawUrl: string) {
  const sourceUrl = new URL(rawUrl, window.location.origin);
  const url = new URL(sourceUrl.pathname, sourceUrl.origin);
  for (const key of SAFE_ATTRIBUTION_KEYS) {
    const value = sourceUrl.searchParams.get(key);
    if (value && SAFE_ATTRIBUTION_VALUE.test(value)) {
      url.searchParams.set(key, value);
    }
  }
  return url.toString();
}

const sanitizePostHogEvent: BeforeSendFn = (event) => {
  if (!event) return null;

  const properties = { ...event.properties };
  for (const property of ["$current_url", "$referrer"] as const) {
    const value = properties[property];
    // PostHog uses "$direct" as the referrer of direct visits.
    if (typeof value !== "string" || value === "$direct") continue;
    try {
      properties[property] = getSafeAnalyticsUrl(value);
    } catch {
      delete properties[property];
    }
  }

  return { ...event, properties };
};

const isLocalDev =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1");
const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;

if (typeof window !== "undefined" && !isLocalDev && key) {
  posthog.init(key, {
    api_host: POSTHOG_PROXY_PATH,
    ui_host: process.env.NEXT_PUBLIC_POSTHOG_HOST?.replace(
      ".i.posthog.com",
      ".posthog.com",
    ),
    defaults: "2026-01-30",
    // The site has no cookie banner, so store nothing in the browser. This also
    // has to be enabled in the PostHog project (Settings > Web analytics),
    // otherwise PostHog silently ignores every event.
    cookieless_mode: "always",
    respect_dnt: true,
    person_profiles: "identified_only",
    // Page views are captured below, after the URL is sanitized.
    capture_pageview: false,
    capture_pageleave: true,
    capture_performance: { network_timing: false, web_vitals: true },
    capture_exceptions: true,
    disable_session_recording: true,
    disable_capture_url_hashes: true,
    before_send: sanitizePostHogEvent,
  });
}

function PostHogPageView() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const client = usePostHog();
  const lastUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const url = getSafeAnalyticsUrl(`${pathname}?${searchParams}`);
    if (lastUrlRef.current === url) return;
    lastUrlRef.current = url;
    client.capture("$pageview", { $current_url: url });
  }, [pathname, searchParams, client]);

  return null;
}

export function PostHogProvider({ children }: { children: ReactNode }) {
  return (
    <PHProvider client={posthog}>
      <Suspense>
        <PostHogPageView />
      </Suspense>
      {children}
    </PHProvider>
  );
}
