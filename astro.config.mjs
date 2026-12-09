import { defineConfig } from "astro/config"
import sitemap from "@astrojs/sitemap"

export default defineConfig({
  site: "https://samuelswedberg.com",
  integrations: [sitemap()],
  vite: {
    css: {
      modules: {
        localsConvention: "camelCase",
      },
    },
  },
})
