import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { posts } from "./src/data/posts.js";
import { PAGE_DATES } from "./src/data/site.js";

export default defineConfig({
  site: "https://leix.site",
  output: "static",
  trailingSlash: "always",
  build: {
    format: "directory",
    inlineStylesheets: "always",
  },
  integrations: [
    sitemap({
      serialize(item) {
        const path = new URL(item.url).pathname;
        const post = posts.find((entry) => entry.href === path);
        if (post) item.lastmod = post.updated || post.date;
        else if (PAGE_DATES[path]) item.lastmod = PAGE_DATES[path];
        return item;
      },
    }),
  ],
});
