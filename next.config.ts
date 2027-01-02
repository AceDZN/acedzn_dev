import type { NextConfig } from "next";

// Preserve old bookmarks without publishing draft URLs or catching future slugs.
const retiredNotes = [
  "agent-pipelines", "ai-at-work", "ai-lead", "approval-card", "closed-without-merge",
  "context-engineering", "delete-a-rule", "department-of-one", "federated-mcp", "hello-world",
  "manager-model", "merge-button", "missing-tickets", "morning-brief", "next-model",
  "one-more-time", "procedural-ik", "save-a-seat", "second-demo", "third-retry",
  "three-green-branches", "unseen-exam",
];

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  skipTrailingSlashRedirect: true,
  async headers() {
    return [{
      // Content-hashed by scripts/build-lab-rig.mjs.
      source: "/lab/rig/:file*",
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    }];
  },
  async redirects() {
    return [
      { source: "/llm.txt", destination: "/llms.txt", permanent: true },
      // The first address of Red Alert. It was shared, so it has to work for good.
      { source: "/:lang(en|he)/mamad", destination: "/:lang/red-alert", permanent: true },
      { source: "/og/:lang(en|he)/mamad.jpg", destination: "/og/:lang/red-alert.jpg", permanent: true },
      { source: "/:lang(en|he)/about", destination: "/:lang", permanent: true },
      { source: "/:lang(en|he)/blog", destination: "/:lang/notes", permanent: true },
      {
        source: "/:lang(en|he)/notes/:slug(" + retiredNotes.join("|") + ")",
        destination: "/:lang/notes",
        permanent: false,
      },
      { source: "/:lang(en|he)/blog/:slug", destination: "/:lang/notes/:slug", permanent: true },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/ingest/static/:path*",
        destination: "https://us-assets.i.posthog.com/static/:path*",
      },
      {
        source: "/ingest/array/:path*",
        destination: "https://us-assets.i.posthog.com/array/:path*",
      },
      {
        source: "/ingest/:path*",
        destination: "https://us.i.posthog.com/:path*",
      },
    ];
  },
};

export default nextConfig;
