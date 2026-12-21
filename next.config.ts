import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [
      { source: "/:lang(en|he)/about", destination: "/:lang", permanent: true },
      { source: "/:lang(en|he)/blog", destination: "/:lang/notes", permanent: true },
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
