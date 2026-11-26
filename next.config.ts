import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Maintain the repository's agent guidance explicitly.
  agentRules: false,
  poweredByHeader: false,
  logging: {
    incomingRequests: {
      ignore: [
        /\/join\//,
        /\/api\/(?:public\/)?member-invitations\//,
        /\/invite\//,
        /\/api\/public\/invitations\//,
        /^\/gallery\//,
        /^\/live\//,
        /\/api\/public\/galleries\//,
        /\/api\/gallery\/drive\/callback/,
      ],
    },
  },
  async headers() {
    return [
      "/join/:token",
      "/api/public/member-invitations/:token",
      "/api/member-invitations/:token/accept",
      "/invite/:token",
      "/api/public/invitations/:token",
      "/api/public/invitations/:token/rsvp",
      "/gallery/:token",
      "/live/:token",
      "/api/public/galleries/:path*",
    ].map((source) => ({
      source,
      headers: [
        { key: "Cache-Control", value: "private, no-store" },
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    }));
  },
  turbopack: {
    root: fileURLToPath(new URL(".", import.meta.url)),
  },
};

export default nextConfig;
