const CANONICAL_HOST = "leix.site";
const HSTS = "max-age=31536000; includeSubDomains";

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
