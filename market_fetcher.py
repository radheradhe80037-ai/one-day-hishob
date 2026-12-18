import urllib.request
import re
import json
import time
import os
import tempfile
from html.parser import HTMLParser
from datetime import datetime, timedelta

BASE = os.path.expanduser("~")
OUTPUT = os.path.join(BASE, "market_results.json")

RESULT_URL = "https://sattamatkaopen.com/"
TIME_URL = "https://mama567.com/satta-matka-live-result"

MARKETS = [
    "Sridevi Day", "Time Bazar", "Madhur Day",
    "Milan Day", "Rajdhani Day", "Supreme Day",
    "Kalyan Day", "Sridevi Night", "Madhur Night",
    "Supreme Night", "Milan Night", "Rajdhani Night",
    "Kalyan Night", "Main Bazar"
]

ALIASES = {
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
}

FIXED_TIMES = {
    "Supreme Day": ("3:35 PM", "5:35 PM"),
    "Supreme Night": ("8:45 PM", "10:45 PM")
}

def get_page(url):
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0"}
    )
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.read().decode("utf-8", "replace")

class BlockParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.blocks = []
        self.current = []
        self.heading = False

    def handle_starttag(self, tag, attrs):
        if tag in ("h2", "h3", "h4"):
            self.finish()
            self.heading = True

    def handle_endtag(self, tag):
        if tag in ("h2", "h3", "h4"):
            self.heading = False

    def handle_data(self, data):
        value = data.strip()
        if value:
            self.current.append(value)

    def finish(self):
        if self.current:
            self.blocks.append(" ".join(self.current))
            self.current = []


class MarketCardParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_article = False
        self.heading = False
        self.result_div = False
        self.heading_text = []
        self.result_text = []
        self.result_class = ""
        self.cards = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)

        if tag == "article" and "mk" in attrs.get("class", "").split():
            self.in_article = True
            self.heading_text = []
            self.result_text = []
            self.result_class = ""

        if self.in_article and tag == "h3":
            self.heading = True

        if self.in_article and tag == "div":
            classes = attrs.get("class", "").split()
            if "res" in classes:
                self.result_div = True
                self.result_class = " ".join(classes)

    def handle_endtag(self, tag):
        if tag == "h3":
            self.heading = False

        if tag == "div" and self.result_div:
            self.result_div = False

        if tag == "article" and self.in_article:
            name = " ".join(self.heading_text).upper().strip()
            result = " ".join(self.result_text).strip()
            self.cards.append((name, result, self.result_class))
            self.in_article = False

    def handle_data(self, data):
        if not self.in_article:
            return
        value = data.strip()
        if not value:
            return
        if self.heading:
            self.heading_text.append(value)
        if self.result_div:
            self.result_text.append(value)


def parse_result_page(html):
    parser = MarketCardParser()
    parser.feed(html)

    name_map = {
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
    }

    found = {}

    for name, result, result_class in parser.cards:
        if "old" in result_class.split():
            continue
        name = re.sub(r"\s+LIVE$", "", name).strip()
        market = name_map.get(name)
        if not market:
            continue

        result = result.strip()

        # पूर्ण निकाल: Open + Jodi + Close
        full_match = re.fullmatch(r"(\d{3}-\d{2}-\d{3})", result)

        # Open निकाल: Open Panna + Jodi
        open_match = re.fullmatch(r"(\d{3}-\d{1,2})", result)

        if full_match:
            found[market] = full_match.group(1)
        elif open_match:
            found[market] = open_match.group(1)

    return found

class RowParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows = []
        self.current = []
        self.in_row = False

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.in_row = True
            self.current = []

    def handle_endtag(self, tag):
        if tag == "tr" and self.in_row:
            self.rows.append(" ".join(self.current))
            self.in_row = False

    def handle_data(self, data):
        if self.in_row and data.strip():
            self.current.append(data.strip())

def parse_time_page(html):
    parser = RowParser()
    parser.feed(html)

    found = {}

    for row in parser.rows:
        upper = row.upper()

        for market in MARKETS:
            if market in found or market in FIXED_TIMES:
                continue

            for alias in ALIASES[market]:
                if not re.search(
                    r"(?<![A-Z])" + re.escape(alias) + r"(?![A-Z])",
                    upper
                ):
                    continue

                times = re.search(
                    r"(\d{1,2}:\d{2}\s*[AP]M)\s*[–-]\s*"
                    r"(\d{1,2}:\d{2}\s*[AP]M)",
                    row, re.I
                )

                if times:
                    found[market] = (
                        times.group(1).upper(),
                        times.group(2).upper()
                    )
                break

    return found

def load_data():
    try:
        with open(OUTPUT, "r", encoding="utf-8") as f:
            data = json.load(f)
        if not isinstance(data, dict):
            raise ValueError()
    except Exception:
        data = {}

    if not isinstance(data.get("history"), dict):
        data["history"] = {}
    if not isinstance(data.get("markets"), dict):
        data["markets"] = {}

    return data

def save_data(data):
    fd, temp = tempfile.mkstemp(dir=BASE, suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
            f.flush()
            os.fsync(f.fileno())
        os.replace(temp, OUTPUT)
    finally:
        if os.path.exists(temp):
            os.remove(temp)

def fetch():
    result_html = get_page(RESULT_URL)
    time_html = get_page(TIME_URL)

    results_found = parse_result_page(result_html)
    times_found = parse_time_page(time_html)

    now = datetime.now()
    today = now.strftime("%Y-%m-%d")
    stamp = now.isoformat(timespec="seconds")

    data = load_data()
    history = data["history"]
    history.setdefault(today, {})

    results = {}

    for market in MARKETS:
        result = results_found.get(market, "")
        timing = FIXED_TIMES.get(market) or times_found.get(market)

        old = history[today].get(market, {})
        if not isinstance(old, dict):
            old = {}

        result_status = "NOT VERIFIED"
        if re.fullmatch(r"\d{3}-\d{2}-\d{3}", result):
            result_status = "VERIFIED"
        elif re.fullmatch(r"\d{3}-\d{1,2}", result):
            result_status = "OPEN_VERIFIED"

        old_result = str(old.get("result", "")).strip()
        old_status = old.get("status", "")

        old_full = (
            old_status == "VERIFIED"
            and re.fullmatch(r"\d{3}-\d{2}-\d{3}", old_result)
        )

        old_open = (
            old_status == "OPEN_VERIFIED"
            and re.fullmatch(r"\d{3}-\d{1,2}", old_result)
        )

        # नवीन निकाल नसेल तर आधीचा योग्य निकाल सुरक्षित ठेवा.
        # VERIFIED निकाल OPEN_VERIFIED ने बदलू नका.
        if not result and (old_full or old_open):
            result = old_result
            result_status = old_status
        elif result_status == "OPEN_VERIFIED" and old_full:
            result = old_result
            result_status = old_status

        item = {
            "market": market,
            "result": result if result else "NOT VERIFIED",
            "status": result_status,
            "open_time": timing[0] if timing else "",
            "close_time": timing[1] if timing else "",
            "result_source": RESULT_URL,
            "time_source": TIME_URL,
            "updated_at": stamp
        }

        results[market] = item

        old = history[today].get(market, {})
        if not isinstance(old, dict):
            old = {}

        entry = dict(old)
        entry.update({
            "market": market,
            "open_time": item["open_time"],
            "close_time": item["close_time"],
            "status": item["status"],
            "updated_at": stamp
        })

        # पूर्ण निकाल मिळाल्यावरच इतिहास अपडेट करा.
        if result:
            entry["result"] = result

        history[today][market] = entry


    # फक्त शेवटचे 30 दिवसांचे निकाल ठेवा.
    cutoff = (now.date() - timedelta(days=29)).isoformat()
    history = {
        date: records
        for date, records in history.items()
        if date >= cutoff
    }

    data["updated_at"] = stamp
    data["source"] = {
        "results": RESULT_URL,
        "timings": TIME_URL
    }
    data["markets"] = results
    data["history"] = history

    save_data(data)

    print("\nUPDATED:", stamp)
    print("-" * 55)

    for name, item in results.items():
        print(
            name, "|", item["result"],
            "|", item["open_time"], "-", item["close_time"],
            "|", item["status"]
        )

while True:
    try:
        fetch()
    except Exception as e:
        print("ERROR:", e)

    print("\nNext check in 60 seconds...")
    time.sleep(60)
