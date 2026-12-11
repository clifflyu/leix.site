import learnen from "./learnen.json";
import { guides } from "./guides.js";

export { learnen };

export const SITE = {
  name: "Leix",
  url: "https://leix.site",
  title: "Leix｜国藩精听作者 · 工程化英语学习与独立开发",
  description:
    `Leix，程序员，雅思 8 分，国藩精听作者。记录英语精听方法、雅思备考、独立开发，以及 ${learnen.totalEpisodes} 集英语听力档案的构建过程。`,
  author: {
    name: "Leix",
    jobTitle: "程序员 / 独立开发者",
    description: "程序员，雅思 8 分，国藩精听作者。用工程思维学英语，也把学习过程做成产品。",
    knowsAbout: [
      "英语精听",
      "雅思备考",
      "英语听力",
      "独立开发",
      "Cloudflare Workers",
      "内容工程",
    ],
    sameAs: ["https://github.com/clifflyu"],
  },
  product: {
    name: "国藩精听",
    url: "https://learnen.leix.site/",
    description:
      "把 BBC 6 Minute English、EnglishPod 365、SBS Learn English 和四六级听力做成可检索、可跟读的逐句中英对照档案。",
  },
  og: {
    width: 1200,
    height: 630,
  },
};

export const PRODUCT_URL = SITE.product.url;

export const NAV = [
  { href: "/guides/", label: "指南", match: "/guides" },
  { href: "/writing/", label: "写作", match: "/writing" },
  { href: "/projects/guofan-english/", label: "项目", match: "/projects" },
  { href: "/about/", label: "关于", match: "/about" },
];

export const SERIES_GROUPS = ["英语节目", "考试听力"].map((name) => ({
  name,
  series: learnen.series.filter((item) => item.group === name),
}));

/**
 * Last meaningful update for pages without an article date. Used by the
 * sitemap and JSON-LD dateModified. Bump when the page copy changes.
 */
export const PAGE_DATES = {
  "/": "2026-12-11",
  "/about/": "2026-12-11",
  "/now/": "2026-12-11",
  "/projects/guofan-english/": learnen.generatedAt,
  "/subscribe/": "2026-12-11",
  "/writing/": "2026-12-11",
  "/guides/": "2026-12-11",
};

for (const guide of guides) {
  PAGE_DATES[guide.href] = guide.updated;
}
