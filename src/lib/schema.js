import { SITE, learnen, PAGE_DATES } from "../data/site.js";
import { posts } from "../data/posts.js";
import { guides } from "../data/guides.js";

const PERSON_ID = `${SITE.url}/#person`;
const ORG_ID = `${SITE.url}/#organization`;
const WEBSITE_ID = `${SITE.url}/#website`;
const BLOG_ID = `${SITE.url}/#blog`;
const GUIDES_ID = `${SITE.url}/guides/#webpage`;

const abs = (path) => new URL(path, SITE.url).toString();

function imageObject(url, caption) {
  return {
    "@type": "ImageObject",
    url,
    width: SITE.og.width,
    height: SITE.og.height,
    caption,
  };
}

function breadcrumbList(canonicalUrl, items) {
  return {
    "@type": "BreadcrumbList",
    "@id": `${canonicalUrl}#breadcrumb`,
    itemListElement: items.map((item, index) => {
      const href = item.url || item.href || "";
      return {
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        item: href.startsWith("http") ? href : abs(href),
      };
    }),
  };
}

function pageDate(canonicalUrl) {
  const path = new URL(canonicalUrl).pathname;
  return PAGE_DATES[path] || learnen.generatedAt;
}

/**
 * Build one @graph per page. Keeping a single graph with stable @ids makes
 * the Person/Organization/WebSite/Blog entities consistent across the site.
 */
export function buildStructuredData({
  canonicalUrl,
  title,
  description,
  imageUrl,
  pageType = "website",
  article = false,
  date,
  updated,
  category,
  guide = null,
  breadcrumbs = [],
  extra = [],
}) {
  const person = {
    "@type": "Person",
    "@id": PERSON_ID,
    name: SITE.author.name,
    url: abs("/about/"),
    image: {
      "@type": "ImageObject",
      url: abs("/brand/leix-logo-512.png"),
      width: 512,
      height: 512,
    },
    jobTitle: SITE.author.jobTitle,
    description: SITE.author.description,
    knowsAbout: SITE.author.knowsAbout,
    sameAs: SITE.author.sameAs,
  };

  const organization = {
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE.name,
    url: `${SITE.url}/`,
    description: "Leix 的个人站点与作品档案。",
    logo: {
      "@type": "ImageObject",
      url: abs("/brand/leix-logo-512.png"),
      width: 512,
      height: 512,
    },
    founder: { "@id": PERSON_ID },
    sameAs: SITE.author.sameAs,
  };

  const website = {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: `${SITE.url}/`,
    name: SITE.name,
    description: SITE.description,
    inLanguage: "zh-CN",
    publisher: { "@id": ORG_ID },
    about: {
      "@type": "Thing",
      name: SITE.product.name,
      description: SITE.product.description,
      url: SITE.product.url,
    },
  };

  const blog = {
    "@type": "Blog",
    "@id": BLOG_ID,
    name: "Leix 写作",
    url: abs("/writing/"),
    description: "工程化英语学习、国藩精听构建日志与长期项目。",
    inLanguage: "zh-CN",
    publisher: { "@id": ORG_ID },
  };

  const typeMap = {
    website: "WebPage",
    home: "WebPage",
    project: "CollectionPage",
    about: "AboutPage",
    blog: "CollectionPage",
    article: "WebPage",
    guide: "WebPage",
    guides: "CollectionPage",
    page: "WebPage",
  };

  const page = {
    "@type": typeMap[pageType] || "WebPage",
    "@id": `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    name: title,
    description,
    isPartOf: { "@id": WEBSITE_ID },
    inLanguage: "zh-CN",
    primaryImageOfPage: imageObject(imageUrl, title),
    dateModified: updated || date || pageDate(canonicalUrl),
  };

  if (pageType === "home") {
    page.about = { "@id": PERSON_ID };
  }
  if (pageType === "about") {
    page.mainEntity = { "@id": PERSON_ID };
    page.about = { "@id": PERSON_ID };
  }
  if (pageType === "project") {
    page.mainEntity = { "@id": `${canonicalUrl}#learning-resource` };
    page.about = { "@id": `${canonicalUrl}#learning-resource` };
  }
  if (pageType === "blog") {
    page.mainEntity = { "@id": BLOG_ID };
  }
  if (pageType === "guides") {
    page.mainEntity = { "@id": `${canonicalUrl}#guides` };
  }
  if (breadcrumbs.length) {
    page.breadcrumb = { "@id": `${canonicalUrl}#breadcrumb` };
  }

  const guideCollection = {
    "@type": "CollectionPage",
    "@id": GUIDES_ID,
    url: abs("/guides/"),
    name: "精听指南",
    description: "英语精听方法、节目使用指南与四六级/雅思听力备考。",
    isPartOf: { "@id": WEBSITE_ID },
    inLanguage: "zh-CN",
    publisher: { "@id": ORG_ID },
  };

  const graph = [person, organization, website, blog];
  if (guide) graph.push(guideCollection);
  graph.push(page);

  if (article && guide) {
    graph.push({
      "@type": "Article",
      "@id": `${canonicalUrl}#article`,
      headline: title,
      description,
      image: [imageUrl],
      url: canonicalUrl,
      datePublished: date,
      dateModified: updated || date,
      inLanguage: "zh-CN",
      author: { "@id": PERSON_ID },
      publisher: { "@id": ORG_ID },
      mainEntityOfPage: { "@id": `${canonicalUrl}#webpage` },
      isPartOf: { "@id": GUIDES_ID },
      articleSection: category,
      about: guide.topics || [],
      mentions: (guide.series || [])
        .map((id) => learnen.series.find((item) => item.id === id))
        .filter(Boolean)
        .map((item) => ({
          "@type": "CollectionPage",
          name: item.name,
          url: item.url,
        })),
    });
  } else if (article) {
    graph.push({
      "@type": "BlogPosting",
      "@id": `${canonicalUrl}#article`,
      headline: title,
      description,
      image: [imageUrl],
      url: canonicalUrl,
      datePublished: date,
      dateModified: updated || date,
      inLanguage: "zh-CN",
      author: { "@id": PERSON_ID },
      publisher: { "@id": ORG_ID },
      mainEntityOfPage: { "@id": `${canonicalUrl}#webpage` },
      isPartOf: { "@id": BLOG_ID },
      articleSection: category,
    });
  }

  if (breadcrumbs.length) {
    graph.push(breadcrumbList(canonicalUrl, breadcrumbs));
  }

  graph.push(...extra);

  return { "@context": "https://schema.org", "@graph": graph };
}

export function buildProductSchema(canonicalUrl, imageUrl) {
  return {
    "@type": "LearningResource",
    "@id": `${canonicalUrl}#learning-resource`,
    name: SITE.product.name,
    description: SITE.product.description,
    url: SITE.product.url,
    image: imageUrl,
    inLanguage: ["en", "zh-CN"],
    isAccessibleForFree: true,
    learningResourceType: ["英语听力练习", "中英对照转写档案"],
    educationalUse: ["自学", "听力训练"],
    teaches: "英语听力理解与跟读",
    creator: { "@id": PERSON_ID },
    about: ["英语精听", "英语听力", "雅思听力", "四六级听力"],
    mainEntityOfPage: { "@id": `${canonicalUrl}#webpage` },
    dateModified: learnen.generatedAt,
  };
}

export function buildSeriesItemList(canonicalUrl) {
  return {
    "@type": "ItemList",
    "@id": `${canonicalUrl}#series`,
    isPartOf: { "@id": `${canonicalUrl}#webpage` },
    name: "国藩精听栏目",
    numberOfItems: learnen.series.length,
    itemListElement: learnen.series.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: item.url,
    })),
  };
}

export function buildPostItemList(canonicalUrl) {
  return {
    "@type": "ItemList",
    "@id": `${canonicalUrl}#posts`,
    name: "Leix 的文章",
    numberOfItems: posts.length,
    itemListElement: posts.map((post, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: post.title,
      url: abs(post.href),
    })),
  };
}

export function buildGuideItemList(canonicalUrl) {
  return {
    "@type": "ItemList",
    "@id": `${canonicalUrl}#guides`,
    isPartOf: { "@id": `${canonicalUrl}#webpage` },
    name: "精听指南",
    numberOfItems: guides.length,
    itemListElement: guides.map((guide, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: guide.title,
      url: abs(guide.href),
    })),
  };
}

export function buildFaqSchema(canonicalUrl, items, aboutId = null) {
  return {
    "@type": "FAQPage",
    "@id": `${canonicalUrl}#faq`,
    isPartOf: { "@id": `${canonicalUrl}#webpage` },
    ...(aboutId ? { about: { "@id": aboutId } } : {}),
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}
