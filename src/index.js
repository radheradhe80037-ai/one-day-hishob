
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400"
};

function corsJson(data, init = {}) {
  const headers = new Headers(init.headers || {});
  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    headers.set(key, value);
  }
  return Response.json(data, { ...init, headers });
}

const RESULT_URL = "https://sattamatkaopen.com/";
const MAIN_BAZAR_RESULT_URL = "https://sattamatkaopen.com/main-bazar-matka-result-today";
const TIME_URL = "https://mama567.com/satta-matka-live-result";

const MARKETS = [
  "Sridevi Day", "Time Bazar", "Madhur Day",
  "Milan Day", "Rajdhani Day", "Supreme Day",
  "Kalyan Day", "Sridevi Night", "Madhur Night",
  "Supreme Night", "Milan Night", "Rajdhani Night",
  "Kalyan Night", "Main Bazar"
];

const ALIASES = {
  "Sridevi Day": ["SRIDEVI"],
  "Sridevi Night": ["SRIDEVI NIGHT"],
  "Time Bazar": ["TIME BAZAR"],
  "Madhur Day": ["MADHUR DAY"],
  "Madhur Night": ["MADHUR NIGHT"],
  "Milan Day": ["MILAN DAY"],
  "Milan Night": ["MILAN NIGHT"],
  "Rajdhani Day": ["RAJDHANI DAY"],
  "Rajdhani Night": ["RAJDHANI NIGHT"],
  "Supreme Day": ["SUPREME DAY"],
  "Supreme Night": ["SUPREME NIGHT"],
  "Kalyan Day": ["KALYAN"],
  "Kalyan Night": ["KALYAN NIGHT"],
  "Main Bazar": ["MAIN BAZAR"]
};

async function isMarketClosedOnDate(env, date, market) {
  const day = new Date(String(date) + "T00:00:00Z").getUTCDay();
  const name = String(market || "").trim();

  const row = await env.DB.prepare(
    "SELECT open_days FROM weekly_market_rules WHERE market = ?"
  ).bind(name).first();

  if (!row) return false;

  let openDays;
  try {
    openDays = JSON.parse(row.open_days);
  } catch {
    return false;
  }

  if (!Array.isArray(openDays)) return false;
  return !openDays.includes(day);
}
const FIXED_TIMES = {
  "Supreme Day": ["3:35 PM", "5:35 PM"],
  "Supreme Night": ["8:45 PM", "10:45 PM"]
};

function cleanText(s) {
  return String(s || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeName(name) {
  return cleanText(name)
    .replace(/\bLIVE\b/gi, "")
    .trim()
    .toUpperCase();
}

function parseResultPage(html) {
  const found = {};
  const articles = html.match(/<article\b[^>]*>[\s\S]*?<\/article>/gi) || [];

  const nameMap = {
    "SRIDEVI": "Sridevi Day",
    "SRIDEVI NIGHT": "Sridevi Night",
    "TIME BAZAR": "Time Bazar",
    "MADHUR DAY": "Madhur Day",
    "MADHUR NIGHT": "Madhur Night",
    "MILAN DAY": "Milan Day",
    "MILAN NIGHT": "Milan Night",
    "RAJDHANI DAY": "Rajdhani Day",
    "RAJDHANI NIGHT": "Rajdhani Night",
    "SUPREME DAY": "Supreme Day",
    "SUPREME NIGHT": "Supreme Night",
    "KALYAN": "Kalyan Day",
    "KALYAN NIGHT": "Kalyan Night",
    "MAIN BAZAR": "Main Bazar"
  };

  for (const article of articles) {
    const opening = article.match(/^<article\b([^>]*)>/i);
    const attrs = opening ? opening[1] : "";

    if (/\bold\b/i.test(attrs)) continue;
    if (!/\bmk\b/i.test(attrs)) continue;

    const heading = article.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i);
    const resultBox = article.match(/<div\b[^>]*class=["'][^"']*\bres\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);

    if (!heading || !resultBox) continue;

    const name = nameMap[normalizeName(heading[1])];
    if (!name) continue;

    const text = cleanText(resultBox[1]);
    const dateText = article.match(/(?:data-copy|data-share)=["'][^"']*?RESULT\s+(\d{1,2})\/(\d{1,2})/i);
    if (!dateText) continue;

    const resultDate = `${dateText[2].padStart(2, "0")}-${dateText[1].padStart(2, "0")}`;
    const full = text.match(/\b\d{3}-\d{2}-\d{3}\b/);
    const open = text.match(/\b\d{3}-\d{1,2}\b/);

    if (full) {
      found[name] = { result: full[0], status: "VERIFIED", result_date: resultDate };
    } else if (open) {
      found[name] = { result: open[0], status: "OPEN_VERIFIED", result_date: resultDate };
    }
  }

  return found;
}


function parseMainBazarPage(html) {
  const rows = html.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi) || [];

  for (const row of rows) {
    const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)];
    if (cells.length < 3) continue;

    const dateText = cleanText(cells[0][1]);
    const resultText = cleanText(cells[2][1]);
    const dateMatch = dateText.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    const full = resultText.match(/\b\d{3}-\d{2}-\d{3}\b/);

    if (!dateMatch || !full) continue;

    const resultDate = `${dateMatch[3]}-${dateMatch[2].padStart(2, "0")}-${dateMatch[1].padStart(2, "0")}`;

    return {
      result: full[0],
      status: "VERIFIED",
      result_date: resultDate
    };
  }

  return null;
}

function parseTimePage(html) {
  const found = {};
  const rows = html.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi) || [];

  for (const row of rows) {
    const text = cleanText(row).toUpperCase();

    for (const market of MARKETS) {
      // SRIDEVI NIGHT must never be matched as Sridevi Day.
      if (market === "Sridevi Day" && /\bSRIDEVI\s+NIGHT\b/i.test(text)) continue;
      if (market === "Kalyan Day" && /\bKALYAN\s+NIGHT\b/i.test(text)) continue;

      const aliases = ALIASES[market] || [];

      if (!aliases.some(alias => {
        const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp("(^|\\W)" + escaped + "($|\\W)", "i").test(text);
      })) continue;

      const match = text.match(
        /(\d{1,2}:\d{2}\s*[AP]M)\s*[–-]\s*(\d{1,2}:\d{2}\s*[AP]M)/i
      );

      if (match) {
        found[market] = [
          match[1].replace(/\s+/g, " ").trim(),
          match[2].replace(/\s+/g, " ").trim()
        ];
      }
    }
  }

  return found;
}

function indiaDateTime() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date());

  const p = {};
  for (const item of parts) p[item.type] = item.value;

  return {
    date: `${p.year}-${p.month}-${p.day}`,
    stamp: `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`
  };
}

async function readCurrentData(env) {
  const saved = await env.DB.prepare(
    "SELECT data FROM market_data WHERE id = 1"
  ).first();

  if (saved && saved.data) {
    try {
      return JSON.parse(saved.data);
    } catch (_) {}
  }

  const response = await env.ASSETS.fetch(
    new Request("https://assets.local/market_results.json")
  );

  if (response.ok) {
    try {
      return await response.json();
    } catch (_) {}
  }

  return { markets: {}, history: {} };
}

async function saveData(env, data, stamp) {
  await env.DB.prepare(`
    INSERT INTO market_data (id, data, updated_at)
    VALUES (1, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      data = excluded.data,
      updated_at = excluded.updated_at
  `).bind(JSON.stringify(data), stamp).run();
}

async function fetchPage(url) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0",
      "Accept": "text/html,application/xhtml+xml"
    },
    redirect: "follow"
  });

  if (!response.ok) {
    throw new Error(`Source HTTP ${response.status}: ${url}`);
  }

  return await response.text();
}

async function updateResults(env) {
  const [resultHtml, timeHtml, mainBazarHtml] = await Promise.all([
    fetchPage(RESULT_URL),
    fetchPage(TIME_URL),
    fetchPage(MAIN_BAZAR_RESULT_URL)
  ]);

  const parsedResults = parseResultPage(resultHtml);
  const parsedTimes = parseTimePage(timeHtml);
  const parsedMainBazar = parseMainBazarPage(mainBazarHtml);

  const { date, stamp } = indiaDateTime();
  const data = await readCurrentData(env);

  const history = data.history || {};
  const oldMarkets = data.markets || {};
  const todayHistory = history[date] || {};
  const results = {};

  // Main Bazar चा पूर्ण निकाल त्याच्या मूळ तारखेच्या इतिहासात सेव्ह करा.
  if (parsedMainBazar && parsedMainBazar.result_date) {
    const mainDate = parsedMainBazar.result_date;
if (!(await isMarketClosedOnDate(env, mainDate, "Main Bazar"))) {

      if (mainDate === date) {
        parsedResults["Main Bazar"] = parsedMainBazar;
      } else {
        const mainDayHistory = history[mainDate] || {};
        mainDayHistory["Main Bazar"] = {
          ...(mainDayHistory["Main Bazar"] || {}),
          market: "Main Bazar",
          result: parsedMainBazar.result,
          status: "VERIFIED",
          result_date: mainDate,
          source: "MAIN_BAZAR_RESULT_PAGE",
          updated_at: stamp
        };
        history[mainDate] = mainDayHistory;
      }
    }
  }

  for (const name of MARKETS) {
    const old = { ...(todayHistory[name] || {}), ...(oldMarkets[name] || {}) };
    const newResult = parsedResults[name];

    let result = "NOT VERIFIED";
    let status = "NOT VERIFIED";

    const todayResultDate = date.slice(5, 7) + "-" + date.slice(8, 10);
const marketClosed = await isMarketClosedOnDate(env, date, name);
    if (marketClosed) {
      result = "CLOSED";
      status = "CLOSED";
    }
    const validNewResult = !marketClosed && newResult &&
      (newResult.result_date === todayResultDate || newResult.result_date === date);

    // WhatsApp ने दुरुस्त केलेला निकाल Live Result पेक्षा सुरक्षित ठेवा.
    const whatsappCorrected = !marketClosed &&
      old.source === "WHATSAPP_CORRECTION" &&
      (old.result_date === date || old.result_date === todayResultDate) &&
      old.result && old.result !== "NOT VERIFIED";

    if (whatsappCorrected) {
      result = old.result;
      status = old.status;
    } else if (validNewResult) {
      result = newResult.result;
      status = newResult.status;
    }

    // फक्त तारीख पडताळलेला आजचाच जुना निकाल सुरक्षित ठेवा.
    if (!marketClosed && !validNewResult && (old.result_date === date || old.result_date === todayResultDate) &&
        old.status === "VERIFIED" && old.result &&
        old.result !== "NOT VERIFIED") {
      result = old.result;
      status = "VERIFIED";
    } else if (!marketClosed && !validNewResult && (old.result_date === date || old.result_date === todayResultDate) &&
        old.status === "OPEN_VERIFIED" && old.result) {
      result = old.result;
      status = "OPEN_VERIFIED";
    }

    const fixed = FIXED_TIMES[name];
    const timing = fixed || parsedTimes[name] || [];

    const openTime = timing[0] || old.open_time || "";
    const closeTime = timing[1] || old.close_time || "";

    const item = {
      market: name,
      result,
      status,
      source: whatsappCorrected ? "WHATSAPP_CORRECTION" : (old.source || ""),
      result_date: marketClosed ? date : ((validNewResult || whatsappCorrected) ? date : (old.result_date || "")),
      open_time: openTime,
      close_time: closeTime,
      result_source: RESULT_URL,
      time_source: fixed ? "FIXED" : (parsedTimes[name] ? TIME_URL : (old.time_source || "")),
      updated_at: stamp
    };

    results[name] = item;

    todayHistory[name] = {
      ...todayHistory[name],
      market: name,
      open_time: openTime,
      close_time: closeTime,
      status,
      source: whatsappCorrected ? "WHATSAPP_CORRECTION" : (old.source || ""),
      result_date: marketClosed ? date : ((validNewResult || whatsappCorrected) ? date : (old.result_date || "")),
      updated_at: stamp
    };

    if (result !== "NOT VERIFIED") {
      todayHistory[name].result = result;
    } else {
      delete todayHistory[name].result;
    }
  }

  history[date] = todayHistory;

  // जुन्या तारखांमधील बंद मार्केटचे चुकीचे जुने निकाल दुरुस्त करा.
  for (const historyDate of Object.keys(history)) {
    for (const name of MARKETS) {
if (false) {
        const oldItem = history[historyDate][name] || {};
        history[historyDate][name] = {
          ...oldItem,
          market: name,
          result: "CLOSED",
          status: "CLOSED",
          result_date: historyDate,
          updated_at: stamp
        };
      }
    }
  }

  // फक्त मागील 30 दिवसांचा इतिहास ठेवा.
  const cutoffDate = new Date(`${date}T00:00:00Z`);
  cutoffDate.setUTCDate(cutoffDate.getUTCDate() - 29);
  const cutoff = cutoffDate.toISOString().slice(0, 10);

  for (const key of Object.keys(history)) {
    if (key < cutoff) delete history[key];
  }

  data.updated_at = stamp;
  data.source = {
    results: RESULT_URL,
    timings: TIME_URL
  };
  data.markets = results;
  data.history = history;

  await saveData(env, data, stamp);

  return data;
}

async function getResults(env) {
  try {
    return await readCurrentData(env);
  } catch (_) {
    return null;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS" && url.pathname.startsWith("/api/")) {
      return new Response(null, {
        status: 204,
        headers: CORS_HEADERS
      });
    }



    if (url.pathname === "/") {
      return env.ASSETS.fetch(
        new Request(new URL("/index.html", url.origin))
      );
    }

    if (
      url.pathname === "/market_results.json" ||
      url.pathname === "/api/market-results"
    ) {
      const data = await getResults(env);

      if (data) {
        return corsJson(data, {
          headers: { "Cache-Control": "no-store" }
        });
      }

      return env.ASSETS.fetch(request);
    }



    if (url.pathname === "/api/weekly-rules" && request.method === "GET") {
      const result = await env.DB.prepare(
        "SELECT market, open_days FROM weekly_market_rules"
      ).all();

const rules = Object.fromEntries(
  MARKETS.map(market => [market, [0,1,2,3,4,5,6]])
);
      for (const row of result.results || []) {
        if (MARKETS.includes(row.market)) {
          try {
            rules[row.market] = JSON.parse(row.open_days);
          } catch (_) {}
        }
      }

      return corsJson(rules, {
        headers: { "Cache-Control": "no-store" }
      });
    }

    if (url.pathname === "/api/weekly-rules" && request.method === "POST") {
      const auth = request.headers.get("Authorization") || "";

      if (!env.RESULT_CORRECTION_TOKEN ||
          auth !== `Bearer ${env.RESULT_CORRECTION_TOKEN}`) {
        return corsJson({ error: "Unauthorized" }, { status: 401 });
      }

      let body;
      try {
        body = await request.json();
      } catch (_) {
        return corsJson({ error: "Invalid JSON" }, { status: 400 });
      }

      if (!body.rules || typeof body.rules !== "object") {
        return corsJson({ error: "Invalid rules" }, { status: 400 });
      }

      for (const market of MARKETS) {
        const days = body.rules[market];

        if (!Array.isArray(days) ||
            days.some(day => !Number.isInteger(day) || day < 0 || day > 6) ||
            new Set(days).size !== days.length) {
          return corsJson({ error: `Invalid days: ${market}` }, { status: 400 });
        }
      }

      const stamp = new Date().toISOString();

      for (const market of MARKETS) {
        await env.DB.prepare(`
          INSERT INTO weekly_market_rules (market, open_days, updated_at)
          VALUES (?, ?, ?)
          ON CONFLICT(market) DO UPDATE SET
            open_days = excluded.open_days,
            updated_at = excluded.updated_at
        `).bind(
          market,
          JSON.stringify(body.rules[market]),
          stamp
        ).run();
      }

      return corsJson({ success: true, updated_at: stamp });
    }

    if (url.pathname === "/api/correct-results" && request.method === "POST") {
      const auth = request.headers.get("Authorization") || "";

      if (!env.RESULT_CORRECTION_TOKEN ||
          auth !== `Bearer ${env.RESULT_CORRECTION_TOKEN}`) {
        return corsJson({ error: "Unauthorized" }, { status: 401 });
      }

      let body;
      try {
        body = await request.json();
      } catch (_) {
        return corsJson({ error: "Invalid JSON" }, { status: 400 });
      }

      const date = String(body.date || "");
      const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? new Date(date + "T00:00:00Z")
        : null;

      if (!parsedDate || !Number.isFinite(parsedDate.getTime()) ||
          parsedDate.toISOString().slice(0, 10) !== date) {
        return corsJson({ error: "Invalid date" }, { status: 400 });
      }

      if (!Array.isArray(body.approved) ||
          body.approved.length < 1 ||
          body.approved.length > MARKETS.length) {
        return corsJson({ error: "No approved results" }, { status: 400 });
      }

      const data = await getResults(env);
      if (!data) {
        return corsJson({ error: "Results unavailable" }, { status: 503 });
      }

      const isCurrent = indiaDateTime().date === date;

      // जुनी तारीख सेव्ह नसली तरी नवीन इतिहास नोंद तयार करा.
      data.history = data.history || {};

      const target = isCurrent
        ? (data.markets || {})
        : { ...(data.history[date] || {}) };

      const seen = new Set();
      for (const item of body.approved) {
        const market = String(item.market || "").trim();
        const result = String(item.result || "").trim();

        if (!MARKETS.includes(market) || seen.has(market)) {
          return corsJson({ error: "Invalid or duplicate market" }, { status: 400 });
        }
if (await isMarketClosedOnDate(env, date, market)) {
          return corsJson({ error: `Market closed: ${market}` }, { status: 400 });
        }
        if (!/^\d{3}-\d{2}(-\d{3})?$/.test(result)) {
          return corsJson({ error: `Invalid result: ${market}` }, { status: 400 });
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

            if (isCurrent) data.updated_at = stamp;
      await saveData(env, data, stamp);
      return corsJson({
        success: true,
        date,
        corrected: body.approved.length
      });
    }

    if (url.pathname === "/api/ai-rule" && request.method === "POST") {
      const auth = request.headers.get("Authorization") || "";
      if (!env.AI_RULE_TOKEN || auth !== `Bearer ${env.AI_RULE_TOKEN}`) {
        return corsJson({ error: "Unauthorized" }, { status: 401 });
      }
      if (!env.AI) {
        return corsJson({ error: "Workers AI binding unavailable" }, { status: 503 });
      }

      let body;
      try {
        body = await request.json();
      } catch (_) {
        return corsJson({ error: "Invalid JSON" }, { status: 400 });
      }

      const page = String(body.page || "").slice(0, 120);
      const issue = String(body.issue || "").trim();
      const source = String(body.source || "").slice(0, 12000);

      if (!issue || issue.length > 4000) {
        return corsJson({ error: "Issue is required and must be under 4000 characters" }, { status: 400 });
      }

      const prompt = `तुम्ही विद्यमान Hishob वेब अॅपचे अनुभवी JavaScript कोड विश्लेषक आहात.

पेज: ${page || "माहिती दिलेली नाही"}
वापरकर्त्याची समस्या:
${issue}

संबंधित उपलब्ध कोड:
${source || "कोड दिलेला नाही."}

महत्त्वाचे नियम:
1. फक्त दिलेला कोड आणि समस्या यांच्यावर आधारित उत्तर द्या.
2. कोड उपलब्ध नसेल किंवा माहिती अपुरी असेल तर स्पष्ट सांगा. अंदाज लावू नका.
3. विद्यमान व्यवहार, गणित, डेटा, नियम आणि इतर पेजचे काम सुरक्षित ठेवा.
4. अनावश्यक बदल सुचवू नका.
5. कोणताही कोड स्वतः बदलू किंवा लागू करू नका. वापरकर्त्याची स्पष्ट मंजुरी आवश्यक आहे.
6. उत्तर सोप्या मराठीत आणि जास्तीत जास्त 250 शब्दांत द्या.
7. एकच मुद्दा पुन्हा पुन्हा लिहू नका. अनावश्यक प्रस्तावना किंवा प्रश्नांची पुनरावृत्ती करू नका.

उत्तर नेहमी या चार भागांत द्या:
1. समस्या काय आहे?
2. समस्या का येत आहे?
3. नेमका उपाय काय?
4. कोणत्या फाईलमध्ये आणि कोणत्या ठिकाणी बदल करावा?

कोडचा पुरावा नसेल तर फाईल किंवा ओळीचा क्रमांक बनवू नका. दुरुस्ती निश्चित नसेल तर आधी आवश्यक माहिती मागा.`;

      try {
        const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct-fast", {
          prompt,
          max_tokens: 1800
        });
        const answer = result?.response || result?.result || "";
        if (!answer) {
          return corsJson({ error: "AI returned an empty response" }, { status: 502 });
        }
        return corsJson({ success: true, page, answer });
      } catch (error) {
        console.error("AI RULE ERROR:", error);
        return corsJson({ error: "AI request failed" }, { status: 502 });
      }
    }

    if (url.pathname === "/api/live-result") {
      const market = url.searchParams.get("market");
      const date = url.searchParams.get("date");
      const data = await getResults(env);

      if (!data) {
        return corsJson(
          { error: "Results unavailable" },
          { status: 503 }
        );
      }

      if (!MARKETS.includes(market) || !/^\d{4}-\d{2}-\d{2}$/.test(date || "")) {
        return corsJson({ result: "NOT VERIFIED", status: "NOT VERIFIED" });
      }

if (await isMarketClosedOnDate(env, date, market)) {
        return corsJson({
          result: "CLOSED",
          status: "CLOSED",
          result_date: date
        });
      }

      const item =
        (data.updated_at?.slice(0, 10) === date
          ? data.markets?.[market]
          : null) ||
        data.history?.[date]?.[market];

      const shortDate = date.slice(5, 7) + "-" + date.slice(8, 10);
      const validDate = item &&
        (item.result_date === date || item.result_date === shortDate);
      const validStatus = item &&
        ["VERIFIED", "OPEN_VERIFIED"].includes(item.status);
      const result = String(item?.result || "").trim();
      const validResult = result &&
        !["NOT VERIFIED", "—", "-"].includes(result.toUpperCase());

      if (!validDate || !validStatus || !validResult) {
        return corsJson({
          result: "NOT VERIFIED",
          status: "NOT VERIFIED",
          result_date: date
        });
      }

      return corsJson(item);
    }

    return env.ASSETS.fetch(request);
  },

  async scheduled(controller, env, ctx) {
    ctx.waitUntil(
      updateResults(env).catch(error => {
        console.error("MARKET UPDATE ERROR:", error);
      })
    );
  }
};
