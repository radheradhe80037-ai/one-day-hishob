const RESULT_URL = "https://sattamatkaopen.com/";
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


const SATURDAY_OPEN_MARKETS = new Set([
  "Sridevi Day", "Time Bazar", "Madhur Day", "Milan Day",
  "Rajdhani Day", "Supreme Day", "Kalyan Day",
  "Sridevi Night", "Madhur Night", "Supreme Night", "Milan Night"
]);

const SUNDAY_OPEN_MARKETS = new Set([
  "Sridevi Day", "Madhur Day", "Supreme Day",
  "Sridevi Night", "Supreme Night"
]);

function isMarketClosedOnDate(date, market) {
  const day = new Date(String(date) + "T00:00:00Z").getUTCDay();
  const name = String(market || "").trim();
  if (day === 6) return !SATURDAY_OPEN_MARKETS.has(name);
  if (day === 0) return !SUNDAY_OPEN_MARKETS.has(name);
  return false;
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

function parseTimePage(html) {
  const found = {};
  const rows = html.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi) || [];

  for (const row of rows) {
    const text = cleanText(row).toUpperCase();

    for (const market of MARKETS) {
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
  const [resultHtml, timeHtml] = await Promise.all([
    fetchPage(RESULT_URL),
    fetchPage(TIME_URL)
  ]);

  const parsedResults = parseResultPage(resultHtml);
  const parsedTimes = parseTimePage(timeHtml);

  const { date, stamp } = indiaDateTime();
  const data = await readCurrentData(env);

  const history = data.history || {};
  const oldMarkets = data.markets || {};
  const todayHistory = history[date] || {};
  const results = {};

  for (const name of MARKETS) {
    const old = todayHistory[name] || {};
    const newResult = parsedResults[name];

    let result = "NOT VERIFIED";
    let status = "NOT VERIFIED";

    const todayResultDate = date.slice(5, 7) + "-" + date.slice(8, 10);
    const marketClosed = isMarketClosedOnDate(date, name);
    if (marketClosed) {
      result = "CLOSED";
      status = "CLOSED";
    }
    const validNewResult = !marketClosed && newResult &&
      newResult.result_date === todayResultDate;

    // निकालाची तारीख आजच्या तारखेशी जुळल्यावरच स्वीकारा.
    if (validNewResult) {
      result = newResult.result;
      status = newResult.status;
    }

    // फक्त तारीख पडताळलेला आजचाच जुना निकाल सुरक्षित ठेवा.
    if (!marketClosed && !validNewResult && old.result_date === todayResultDate &&
        old.status === "VERIFIED" && old.result &&
        old.result !== "NOT VERIFIED") {
      result = old.result;
      status = "VERIFIED";
    } else if (!marketClosed && !validNewResult && old.result_date === todayResultDate &&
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
      result_date: marketClosed ? date : (validNewResult ? date : (old.result_date || "")),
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
      result_date: marketClosed ? date : (validNewResult ? date : (old.result_date || "")),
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
      if (isMarketClosedOnDate(historyDate, name)) {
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
        return Response.json(data, {
          headers: { "Cache-Control": "no-store" }
        });
      }

      return env.ASSETS.fetch(request);
    }

    if (url.pathname === "/api/live-result") {
      const market = url.searchParams.get("market");
      const date = url.searchParams.get("date");
      const data = await getResults(env);

      if (!data) {
        return Response.json(
          { error: "Results unavailable" },
          { status: 503 }
        );
      }

      const item =
        (data.updated_at?.slice(0, 10) === date
          ? data.markets?.[market]
          : null) ||
        data.history?.[date]?.[market];

      return Response.json(item || { error: "Result not found" });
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
