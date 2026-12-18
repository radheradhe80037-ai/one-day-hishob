export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/live-result") {
      const market = url.searchParams.get("market");
      const date = url.searchParams.get("date");

      const response = await env.ASSETS.fetch(
        new Request(new URL("/market_results.json", url.origin))
      );

      if (!response.ok) {
        return Response.json({ error: "Results unavailable" }, { status: 503 });
      }

      const data = await response.json();
      const item =
        (data.updated_at?.slice(0, 10) === date ? data.markets?.[market] : null) ||
        data.history?.[date]?.[market];

      return Response.json(item || { error: "Result not found" });
    }

    if (url.pathname === "/") {
      return env.ASSETS.fetch(new Request(new URL("/index.html", url.origin)));
    }

    return env.ASSETS.fetch(request);
  },

  async scheduled(controller, env, ctx) {
    // Automatic result updating will be added next.
  }
};
