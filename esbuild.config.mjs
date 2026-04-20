import * as esbuild from "esbuild";

// Worker bundle
await esbuild.build({
  entryPoints: ["src/worker.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: "dist/worker.js",
  external: ["@paperclipai/plugin-sdk"],
  target: "es2022",
  banner: {
    js: 'import { createRequire } from "module"; const require = createRequire(import.meta.url);',
  },
});

// Manifest bundle
await esbuild.build({
  entryPoints: ["src/manifest.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: "dist/manifest.js",
  target: "es2022",
});

// UI bundle
await esbuild.build({
  entryPoints: ["src/ui/index.tsx"],
  bundle: true,
  platform: "browser",
  format: "esm",
  outdir: "dist/ui",
  splitting: true,
  jsx: "automatic",
  external: ["react", "react-dom", "@paperclipai/plugin-sdk/ui"],
  target: "es2022",
});

console.log("Build complete.");
