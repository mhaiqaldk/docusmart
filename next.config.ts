import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produce a self-contained server in .next/standalone (used by the Dockerfile).
  // Vercel ignores this and uses its own build output.
  output: "standalone",

  // Load these from node_modules at runtime instead of bundling them.
  // - pdf.js (used by pdf-parse) breaks when bundled by webpack/turbopack.
  // - @napi-rs/canvas is a native (compiled) module used by pdf-parse/worker;
  //   native modules can't be bundled and must stay external so the correct
  //   platform binary (e.g. linux-x64 on Vercel) is traced and deployed.
  serverExternalPackages: ["pdf-parse", "pdfjs-dist", "@napi-rs/canvas"],
};

export default nextConfig;
