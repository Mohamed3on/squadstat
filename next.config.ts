import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig: NextConfig = {
  // build:worker type-checks with tsgo after the build: seconds, where this tsc pass took 18.
  typescript: { ignoreBuildErrors: true },
  transpilePackages: ["geist"],
  // Bundled, Turbopack copied cheerio (~0.9 MB) into each of a dozen server chunks: kept
  // external, OpenNext bundles it into the Worker once.
  serverExternalPackages: ["cheerio"],
  // Dev only: without it Next refuses HMR from a quick tunnel and the page never hydrates.
  allowedDevOrigins: ["*.trycloudflare.com"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "tmssl.akamaized.net",
      },
      {
        protocol: "https",
        hostname: "img.a.transfermarkt.technology",
      },
    ],
  },
  async redirects() {
    return [
      // Transfer Balance became the money half of Club Transfers.
      { source: "/transfer-balance", destination: "/club-transfers", permanent: true },
      // The club tables moved off fee-vs-value; `by` and `loans` carry over as
      // they are, since the new page keeps the same names for both.
      {
        source: "/fee-vs-value",
        has: [{ type: "query", key: "view", value: "clubs" }],
        destination: "/club-transfers",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
