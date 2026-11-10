import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produce a self-contained server in .next/standalone (used by the Dockerfile).
  output: "standalone",

  // Load these from node_modules at runtime instead of bundling them.
  // pdf.js (used by pdf-parse) breaks when bundled by webpack/turbopack.
  serverExternalPackages: ["pdf-parse", "pdfjs-dist"],

  // The pdf.js worker is loaded by file path at runtime, so the standalone
  // file tracer can't detect it — include it explicitly for the PDF routes.
  outputFileTracingIncludes: {
    "/api/summarize": ["./node_modules/pdfjs-dist/legacy/build/**/*"],
    "/api/convert": ["./node_modules/pdfjs-dist/legacy/build/**/*"],
  },
};

export default nextConfig;
