const CANONICAL_HOST = "leix.site";
const HSTS = "max-age=31536000; includeSubDomains";

const CACHE_HTML = "public, max-age=0, s-maxage=300, stale-while-revalidate=86400";
const CACHE_IMMUTABLE = "public, max-age=31536000, immutable";
const CACHE_MEDIA = "public, max-age=604800, stale-while-revalidate=86400";
const CACHE_FEED = "public, max-age=0, s-maxage=600, stale-while-revalidate=86400";

// Baidu site verification file. Workers assets redirect *.html to the
// extensionless path, which Baidu's verifier may not follow, so serve the
// exact URL directly. Keep in sync with public/baidu_verify_codeva-KfzLWuDMIZ.html.
const BAIDU_VERIFICATION_PATH = "/baidu_verify_codeva-KfzLWuDMIZ.html";
const BAIDU_VERIFICATION_BODY = "7023d3b5bf473a212bb6bdecbfcaade7";

function withBaseHeaders(headers) {
  headers.set("Strict-Transport-Security", HSTS);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return headers;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Canonical host: www.leix.site -> leix.site, preserving path and query.
    if (url.hostname === `www.${CANONICAL_HOST}`) {
      url.protocol = "https:";
      url.hostname = CANONICAL_HOST;
      return new Response(null, {
        status: 301,
        headers: withBaseHeaders(new Headers({ Location: url.toString() })),
      });
    }

    if (url.pathname === BAIDU_VERIFICATION_PATH) {
      return new Response(BAIDU_VERIFICATION_BODY, {
        headers: withBaseHeaders(
          new Headers({
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
          }),
        ),
      });
    }

    // Prefer permanent redirects for the duplicate /index.html form.
    if (url.pathname.endsWith("/index.html")) {
      const target = new URL(url);
      target.pathname = url.pathname.slice(0, -"index.html".length) || "/";
      return new Response(null, {
        status: 308,
        headers: withBaseHeaders(new Headers({ Location: target.toString() })),
      });
    }

    const response = await env.ASSETS.fetch(request);
    const headers = withBaseHeaders(new Headers(response.headers));
    const contentType = headers.get("Content-Type") || "";

    if (
      url.pathname.startsWith("/_astro/") ||
      url.pathname.startsWith("/fonts/")
    ) {
      headers.set("Cache-Control", CACHE_IMMUTABLE);
    } else if (/\.(png|svg|webp|avif|ico|woff2)$/i.test(url.pathname)) {
      headers.set("Cache-Control", CACHE_MEDIA);
    } else if (url.pathname === "/rss.xml" || url.pathname.endsWith(".xml")) {
      headers.set("Cache-Control", CACHE_FEED);
    } else if (response.status === 200 && contentType.includes("text/html")) {
      headers.set("Cache-Control", CACHE_HTML);
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
