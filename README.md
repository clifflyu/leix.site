# Leix / leix.site

Leix 的个人 IP 站：工程化英语学习、精听指南、国藩精听构建日志与长期项目。

## 开发

```bash
npm install
npm run dev
```

## 构建

```bash
npm run build
npm run preview
```

构建产物在 `dist/`。

## 结构

- `/`：个人主页
- `/guides/`：英语精听、节目使用、四六级/雅思听力指南
- `/writing/`：文章
- `/projects/guofan-english/`：国藩精听项目档案
- `/about/`：关于 Leix
- `/now/`：当前状态
- `/subscribe/`：订阅方式
- `/rss.xml`、`/sitemap-index.xml`

## 数据同步

首页、项目页和 About/Now 里的栏目数与集数来自 `src/data/learnen.json`，
不要手写 985、5 个栏目或各栏目集数。

```bash
# 从相邻的 ../learnen 仓库读取 series.json + manifest.json
npm run sync:learnen
```

`src/data/learnen.json` 是提交进仓库的快照：本地开发会重新生成，
CI 构建则直接使用快照，所以构建环境不需要 `../learnen`。发布内容后请运行一次
`npm run sync:learnen` 并提交变更。

## 指南内容

指南的元数据在 `src/data/guides.js`，页面在 `src/pages/guides/`。新增一篇指南时：

1. 在 `guides.js` 里加一条元数据（标题、描述、分类、时长、OG 图路径、相关栏目）。
2. 在 `src/pages/guides/<slug>.astro` 用 `GuideLayout` 写正文，并通过 `toc` 传入目录。
3. 运行 `npm run og` 生成指南 OG 图，再 `npm run verify`。

指南页会自动进入 sitemap、指南索引和相关推荐；首页精选由 `home: true` 控制。

## 视觉资源

- 设计语言跟随国藩精听：海军蓝、米色纸张、金色、衬线标题。
- 字体在 `public/fonts/`，Source Serif 4 已按本站用字做静态子集；
  源文件和重建命令在 `assets/fonts-src/README.md`。
- `public/og/` 与 `public/og.png` 由 `npm run og` 生成；修改标题、品牌或栏目数据后重新生成。
- 站点图标、LeiX 字标和 GF 品牌图片都在 `public/brand/`。

## 检查

```bash
# 构建 + SEO 回归检查
npm run verify
```

`scripts/audit-seo.mjs` 检查每页唯一 H1、title/description、canonical、JSON-LD、
图片 alt、内链和 sitemap 覆盖。

视觉回归需要先启动 `npm run preview`，再运行：

```bash
node scripts/screenshots.mjs
```

脚本默认使用 Windows 的 Chrome；可通过 `CHROME_PATH` 覆盖，截图输出到 `.shots/`。

## 内容原则

- 先写作品，再写观点
- 英语是入口，工程思维是差异
- 国藩精听是旗舰项目，不是 Leix 的全部
- 不追日更，不卖焦虑，不做速成承诺
