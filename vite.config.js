import { defineConfig, loadEnv } from "vite";
import { readdirSync } from "node:fs";

// Only these two public settings can cross into the browser. Never add a
// secret, service_role key, database password or signing key to this list.
export default defineConfig(({ mode, command }) => {
  const demo = mode === "demo" || mode === "showcase";
  const env = demo ? {} : loadEnv(mode, process.cwd(), "VITE_");
  const url = env.VITE_SUPABASE_URL?.trim().replace(/\/$/, "") || "";
  const key = env.VITE_SUPABASE_ANON_KEY?.trim() || "";
  if (
    Object.keys(env).some(
      // Ignore generated Vercel metadata. envPrefix stays disabled so none reaches the client.
      (name) => !name.startsWith("VITE_VERCEL_") && !["VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY"].includes(name),
    )
  ) {
    throw Error(
      "Unexpected VITE_ variable. Only the two public settings in .env.example are permitted.",
    );
  }
  if (
    (key || url) &&
    (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) ||
      !/^sb_publishable_[\w-]{10,}$/.test(key))
  ) {
    throw Error(
      "Use the Supabase HTTPS project URL and a publishable key together. Never supply a secret or legacy JWT.",
    );
  }
  // Public assets bypass the bundler. Keep sensitive files and archives out.
  for (const entry of readdirSync("public", { withFileTypes: true })) {
    if (!entry.isFile() || !/^\d+\.webp$/.test(entry.name))
      throw Error(
        "Unexpected file in public/. Only numbered WebP photos are allowed.",
      );
  }
  const live = !!key;
  if (!live)
    console.info("Demo only. All data stays in memory and resets on reload.");
  return {
    base: "./",
    envPrefix: [],
    define: {
      __PUBLIC_PROJECT__: JSON.stringify(url),
      __PUBLIC_KEY__: JSON.stringify(key),
      __SHOWCASE__: JSON.stringify(mode === "showcase"),
    },
    build: {
      sourcemap: false,
      emptyOutDir: true,
      outDir: mode === "showcase" ? "dist/demo" : "dist",
    },
    plugins: [
      {
        name: "dastarkhan-browser-policy",
        apply: "build",
        transformIndexHtml() {
          const api = live
            ? url + " " + url.replace("https:", "wss:")
            : "'none'";
          const policy =
            "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob: data: " +
            url +
            "; connect-src " +
            api +
            "; object-src 'none'; base-uri 'none'; form-action 'self';";
          return [
            {
              tag: "meta",
              attrs: {
                "http-equiv": "Content-Security-Policy",
                content: policy,
              },
              injectTo: "head-prepend",
            },
            {
              tag: "meta",
              attrs: { name: "referrer", content: "no-referrer" },
              injectTo: "head-prepend",
            },
          ];
        },
      },
    ],
  };
});
