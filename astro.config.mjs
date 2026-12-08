import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://leix.site",
  output: "static",
  trailingSlash: "always",
  build: {
    format: "directory",
  },
});
