# Cloudflare 状态与收尾

## 已在仓库里完成（随 `wrangler.jsonc` 部署）

- **404**：`assets.not_found_handling: "404-page"`，未知路径返回 `dist/404.html`。
- **www 301**：`src/worker.js` 把 `www.leix.site` 301 到 `leix.site`，保留路径和查询参数。
- **HSTS**：Worker 给所有响应加 `Strict-Transport-Security: max-age=31536000; includeSubDomains`。
- **安全头**：`X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`。
- **sitemap**：`sitemap-index.xml` → `sitemap-0.xml`，robots 已指向索引；所有页面带 `lastmod`。
- **缓存**：HTML `s-maxage=300, stale-while-revalidate=86400`；`/_astro/` 和 `/fonts/` immutable；图片 7 天；RSS/sitemap 10 分钟。
- **重复 URL**：`/index.html` 形式由 Worker 308 到目录 URL。
- **每页独立 OG**：`public/og/`，由 `npm run og` 生成。
- **SEO 回归**：`npm run verify` = build + `scripts/audit-seo.mjs`。

> www 的 301 依赖 `www.leix.site` 已绑定为这个 Worker 的 Custom Domain。如果没有绑定，先在 Worker → Settings → Domains & Routes 里添加。

## 仍建议在 Dashboard 完成

1. **Always Use HTTPS**：SSL/TLS → Edge Certificates 开启。Worker 只处理 HTTPS 请求的响应头，裸 HTTP 入口最好交给 Cloudflare 统一跳转。
2. **SSL/TLS 模式**：确认是 **Full (strict)**。
3. **Google Search Console**：提交 `https://leix.site/sitemap-index.xml`，删除旧的 `/sitemap.xml` 记录；检查 16 个页面的收录与 Core Web Vitals。
4. **Bing Webmaster Tools**：提交同一条 sitemap；可启用 IndexNow（新增文章或指南后推送 URL）。
5. **百度搜索资源平台**：验证文件已在 `public/baidu_verify_codeva-KfzLWuDMIZ.html`，线上地址可直接访问；提交 sitemap 索引，并对新文章或指南使用普通收录/推送 API。
6. **Rich Results Test**：抽测首页、项目页、一篇文章和一篇指南，确认 `Person`、`BlogPosting`、`Article`、`LearningResource`、`ItemList`、`FAQPage`、`BreadcrumbList` 无错误。

## 验证命令

```bash
# HSTS / 安全头
curl -sSI https://leix.site/ | grep -iE "strict-transport-security|x-content-type-options|referrer-policy"

# www 301
curl -sSI "https://www.leix.site/writing/?from=test"
# 期望：301，Location: https://leix.site/writing/?from=test

# /index.html 308
curl -sSI https://leix.site/about/index.html
# 期望：308，Location: https://leix.site/about/

# HTML 边缘缓存
curl -sSI https://leix.site/ | grep -i cache-control
# 期望包含 s-maxage=300

# 自定义 404
curl -sS -o /dev/null -w "%{http_code} %{content_type}\n" https://leix.site/does-not-exist/
# 期望：404 text/html

# 本地构建 + SEO 审计
npm run verify
```
