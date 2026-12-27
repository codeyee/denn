import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitroV2Plugin } from "@tanstack/nitro-v2-vite-plugin";
import viteReact from "@vitejs/plugin-react";

const ONE_YEAR_SECONDS = 31_536_000;

export default defineConfig(({ mode }) => ({
  server: { port: 3000 },
  plugins: [
    tsconfigPaths(),
    tailwindcss(),
    tanstackStart({
      router: {
        routeFileIgnorePattern:
          mode === "production" ? "dev\\.moderation-preview" : undefined,
      },
    }),
    // Nitro is what produces the standalone Node bundle in `.output/`. We
    // only enable it during the production build because mounting Nitro
    // for `vitest` swaps the test runtime for h3 and breaks setup files.
    mode === "production"
      ? nitroV2Plugin({
          preset: "node-server",
          // Vite puts a content hash in every file name under /assets, so a
          // browser can keep them for a year. This needs its own entry with
          // `fallthrough: false`: Nitro then removes the header from a 404,
          // which a plain `/assets/**` route rule would cache for a year when
          // a new page asks an old container for its files during a deploy.
          publicAssets: [
            {
              dir: "dist/client/assets",
              baseURL: "/assets",
              maxAge: ONE_YEAR_SECONDS,
              fallthrough: false,
            },
            { dir: "dist/client", baseURL: "/" },
          ],
          routeRules: {
            "/images/cards/**": {
              headers: {
                "cache-control":
                  "public, max-age=604800, stale-while-revalidate=2592000",
              },
            },
          },
        })
      : null,
    viteReact(),
  ],
}));
