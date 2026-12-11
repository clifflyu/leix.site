import rss from "@astrojs/rss";
import { posts } from "../data/posts";
import { learnen } from "../data/site.js";

export function GET(context) {
  return rss({
    title: "Leix",
    description: `工程化英语学习、国藩精听 ${learnen.totalEpisodes} 集听力档案的构建日志与长期项目。`,
    site: context.site,
    items: posts.map((post) => ({
      title: post.title,
      description: post.description,
      pubDate: new Date(post.date),
      link: post.href,
    })),
    customData: "<language>zh-CN</language>",
  });
}
