# Cloudflare 收尾清单

站内代码已经改完，以下三件事需要在 Cloudflare 控制台完成，线上才会完全生效。

## 1. 让 404 返回自定义页面

Astro 会构建出 `dist/404.html`，但 Worker 的静态资源默认不读取它，所以现在访问不存在的路径会得到 **0 字节的空 404**。

如果这个 Worker 由仓库里的 `wrangler` 配置部署，在仓库根目录新增 `wrangler.jsonc`：

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "leix-site",
  "compatibility_date": "2026-12-01",
  "assets": {
    "directory": "./dist",
    "not_found_handling": "404-page"
  }
}
```

把 `name` 换成 Cloudflare 里实际的 Worker 名称（不要填错，否则会部署出一个新的 Worker）。如果部署是在 Dashboard 的 Workers Builds 里配置的，确认构建命令是 `npm run build`、部署命令是 `npx wrangler deploy`，并让部署命令读取上面这份配置。

验证：

```bash
curl -I https://leix.site/does-not-exist/
# 期望：HTTP/2 404，响应体是站点自己的 404 页面
```

## 2. 绑定 www 并 301 到根域

1. Worker → Settings → Domains & Routes → Add → Custom Domain，添加 `www.leix.site`。
2. Rules → Redirect Rules → 新建规则：
   - 表达式：`(http.host eq "www.leix.site")`
   - 目标：`concat("https://leix.site", http.request.uri.path)`
   - 状态码：`301`，勾选保留查询字符串。

验证：

```bash
curl -I https://www.leix.site/writing/
# 期望：301，Location 为 https://leix.site/writing/
```

## 3. 边缘安全与 HTTPS

- SSL/TLS → Edge Certificates：开启 **Always Use HTTPS** 和 **HSTS**。
- 确认 SSL/TLS 加密模式为 **Full (strict)**。

## 4. 收尾

- Google Search Console 提交 `https://leix.site/sitemap-index.xml`，旧的手写 `/sitemap.xml` 已移除。
- 如果之前提交过 `https://leix.site/sitemap.xml`，在 GSC 里删除那条旧 sitemap。
- 在 GSC 对新页面请求一次收录。
