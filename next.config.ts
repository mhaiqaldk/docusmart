import type { NextConfig } from "next";

/**
 * Content-Security-Policy: what the browser may load on our pages.
 * Everything comes from our own site (fonts are self-hosted by next/font).
 * - 'unsafe-inline' scripts/styles: Next.js puts small inline scripts in each page;
 *   blocking them would need per-request nonces, which stops static pages.
 * - 'unsafe-eval' only in dev, where React's fast refresh needs it.
 * - blob: lets /merge and /convert offer their results as downloads.
 * - frame-ancestors 'none': other sites can't show DocuSmart in a frame
 *   (stops "clickjacking": tricking people into clicking a hidden page).
 */
const isDev = process.env.NODE_ENV === "development";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // Older browsers that don't know frame-ancestors
  { key: "X-Frame-Options", value: "DENY" },
  // Don't let the browser guess a file's type (e.g. run a "text" file as script)
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Send only our domain, not full URLs, when people follow a news link
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The app never needs the camera, microphone or location
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // Produce a self-contained server in .next/standalone (used by the Dockerfile).
  // Vercel ignores this and uses its own build output.
  output: "standalone",

  // Don't advertise "X-Powered-By: Next.js" on every response.
  poweredByHeader: false,

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },

  // Load these from node_modules at runtime instead of bundling them.
  // - pdf.js (used by pdf-parse) breaks when bundled by webpack/turbopack.
  // - @napi-rs/canvas is a native (compiled) module used by pdf-parse/worker;
  //   native modules can't be bundled and must stay external so the correct
  //   platform binary (e.g. linux-x64 on Vercel) is traced and deployed.
  serverExternalPackages: ["pdf-parse", "pdfjs-dist", "@napi-rs/canvas"],
};

export default nextConfig;
