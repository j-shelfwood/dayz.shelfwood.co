// @ts-check
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import icon from "astro-icon";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://dayz.shelfwood.co",
  trailingSlash: "always",
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
  redirects: { "/deerisle/quests/side-content/": "/deerisle/quests/" },
  integrations: [mdx(), icon({ include: { lucide: ["*"] } }), sitemap()],
});
