const CANONICAL_HOST = "leix.site";
const HSTS = "max-age=31536000; includeSubDomains";

// Baidu site verification file. Workers assets redirect *.html to the
// extensionless path, which Baidu's verifier may not follow, so serve the
// exact URL directly. Keep in sync with public/baidu_verify_codeva-KfzLWuDMIZ.html.
const BAIDU_VERIFICATION_PATH = "/baidu_verify_codeva-KfzLWuDMIZ.html";
const BAIDU_VERIFICATION_BODY = "7023d3b5bf473a212bb6bdecbfcaade7";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Canonical host: www.leix.site -> leix.site, preserving path and query.
    if (url.hostname === `www.${CANONICAL_HOST}`) {
      url.protocol = "https:";
      url.hostname = CANONICAL_HOST;
      return new Response(null, {
        status: 301,
        headers: {
          Location: url.toString(),
          "Strict-Transport-Security": HSTS,
        },
      });
    }

    if (url.pathname === BAIDU_VERIFICATION_PATH) {
      return new Response(BAIDU_VERIFICATION_BODY, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Strict-Transport-Security": HSTS,
        },
      });
    }

    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    headers.set("Strict-Transport-Security", HSTS);

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
