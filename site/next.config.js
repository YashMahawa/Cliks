import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const siteRoot = dirname(fileURLToPath(import.meta.url));
const workspaceRoot = resolve(siteRoot, "..");

// CLIKS_STATIC_EXPORT=1 builds a plain static copy of the site (used for
// static preview hosts). The default build is unchanged for Vercel.
const staticExport = process.env.CLIKS_STATIC_EXPORT === "1";

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(staticExport ? { output: "export", images: { unoptimized: true } } : {}),
  // Pin turbopack to the monorepo root so hoisted `next` resolves (avoids
  // intermittent "Next.js package not found" HMR panics in workspaces).
  turbopack: {
    root: workspaceRoot,
    resolveAlias: {
      next: resolve(workspaceRoot, "node_modules/next"),
    },
  },
};

export default nextConfig;
