# Cloudflare 状态与收尾

## 已在仓库里完成（随 `wrangler.jsonc` 部署）

- **404**：`assets.not_found_handling: "404-page"`，未知路径返回 `dist/404.html`。
- **www 301**：`src/worker.js` 把 `www.leix.site` 301 到 `leix.site`，保留路径和查询参数。
- **HSTS**：Worker 给所有响应加 `Strict-Transport-Security: max-age=31536000; includeSubDomains`。
- **sitemap**：`sitemap-index.xml` → `sitemap-0.xml`，robots 已指向索引。

> www 的 301 依赖 `www.leix.site` 已绑定为这个 Worker 的 Custom Domain。如果没有绑定，先在 Worker → Settings → Domains & Routes 里添加。

## 仍建议在 Dashboard 完成

1. **Always Use HTTPS**：SSL/TLS → Edge Certificates 开启。Worker 只处理 HTTPS 请求的响应头，裸 HTTP 入口最好交给 Cloudflare 统一跳转。
2. **SSL/TLS 模式**：确认是 **Full (strict)**。
3. **Google Search Console**：提交 `https://leix.site/sitemap-index.xml`，删除旧的 `/sitemap.xml` 记录。
4. **百度搜索资源平台**：验证文件已在 `public/baidu_verify_codeva-KfzLWuDMIZ.html`，线上地址可直接访问。

## 验证命令

```bash
# HSTS
curl -sSI https://leix.site/ | grep -i strict-transport-security

# www 301
curl -sSI "https://www.leix.site/writing/?from=test"
# 期望：301，Location: https://leix.site/writing/?from=test

# 自定义 404
curl -sS -o /dev/null -w "%{http_code} %{content_type}\n" https://leix.site/does-not-exist/
# 期望：404 text/html
```
