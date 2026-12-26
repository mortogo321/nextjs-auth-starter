import type { NextConfig } from "next";

// Two things are left out on purpose. script-src, because Next.js puts scripts into the page. And
// form-action, because without JavaScript, Chrome would not let the sign-in form go on to GitHub.
const contentSecurityPolicy = "base-uri 'self'; object-src 'none'; frame-ancestors 'none'";

const nextConfig: NextConfig = {
  output: "standalone",
  typedRoutes: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
