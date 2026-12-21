from pathlib import Path

p = Path("src/index.js")
s = p.read_text()

anchor = '    if (url.pathname === "/api/live-result") {'

if anchor not in s:
    raise SystemExit("ERROR: API insertion point not found. No changes made.")

if "/api/correct-results" in s:
    raise SystemExit("Correction API already exists. No changes made.")

code = r'''
    if (url.pathname === "/api/correct-results" && request.method === "POST") {
      const auth = request.headers.get("Authorization") || "";

      if (!env.RESULT_CORRECTION_TOKEN ||
          auth !== `Bearer ${env.RESULT_CORRECTION_TOKEN}`) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }

      let body;
      try {
        body = await request.json();
      } catch (_) {
        return Response.json({ error: "Invalid JSON" }, { status: 400 });
      }

      const date = String(body.date || "");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
          new Date(date + "T00:00:00Z").toISOString().slice(0, 10) !== date) {
        return Response.json({ error: "Invalid date" }, { status: 400 });
      }

      if (!Array.isArray(body.approved) ||
          body.approved.length < 1 ||
          body.approved.length > MARKETS.length) {
        return Response.json({ error: "No approved results" }, { status: 400 });
      }

      const data = await getResults(env);
      if (!data) {
        return Response.json({ error: "Results unavailable" }, { status: 503 });
      }

      const isCurrent = data.updated_at?.slice(0, 10) === date;
      const target = isCurrent
        ? (data.markets || {})
        : data.history?.[date];

      if (!target) {
        return Response.json({ error: "Date not found in saved history" }, { status: 404 });
      }

      const seen = new Set();
      for (const item of body.approved) {
        const market = String(item.market || "").trim();
        const result = String(item.result || "").trim();

        if (!MARKETS.includes(market) || seen.has(market)) {
          return Response.json({ error: "Invalid or duplicate market" }, { status: 400 });
        }
        if (isMarketClosedOnDate(date, market)) {
          return Response.json({ error: `Market closed: ${market}` }, { status: 400 });
        }
        if (!/^\d{3}-\d{2}(-\d{3})?$/.test(result)) {
          return Response.json({ error: `Invalid result: ${market}` }, { status: 400 });
        }
        seen.add(market);
      }

      const stamp = new Date().toISOString();
      for (const item of body.approved) {
        const market = String(item.market).trim();
        const result = String(item.result).trim();
        target[market] = {
          ...(target[market] || {}),
          market,
          result,
          status: result.split("-").length === 3 ? "VERIFIED" : "OPEN_VERIFIED",
          result_date: date,
          updated_at: stamp,
          source: "WHATSAPP_CORRECTION"
        };
      }

      if (isCurrent) {
        data.markets = target;
        data.history = data.history || {};
        data.history[date] = { ...(data.history[date] || {}), ...target };
      } else {
        data.history[date] = target;
      }

      await saveData(env, data, stamp);
      return Response.json({
        success: true,
        date,
        corrected: body.approved.length
      });
    }

'''

p.write_text(s.replace(anchor, code + anchor, 1))
print("Correction API code added successfully.")
