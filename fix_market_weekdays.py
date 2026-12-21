from pathlib import Path
import re
import shutil
from datetime import datetime

files = [
    Path("src/index.js"),
    Path("public/market_hishob.html"),
    Path("public/profit_king.html"),
    Path("public/customer_list.html"),
    Path("public/index.html"),
]

schedule = r'''const MARKET_CLOSED_DAYS = {
  "Sridevi Day": [],
  "Time Bazar": [0],
  "Madhur Day": [],
  "Milan Day": [0],
  "Rajdhani Day": [0],
  "Supreme Day": [],
  "Kalyan Day": [0],
  "Sridevi Night": [],
  "Madhur Night": [0],
  "Supreme Night": [],
  "Milan Night": [0],
  "Rajdhani Night": [0, 6],
  "Kalyan Night": [0, 6],
  "Main Bazar": [0, 6]
};

function isMarketClosedOnDate(date, market) {
  if (!date) return false;
  const day = new Date(date + "T00:00:00Z").getUTCDay();
  return (MARKET_CLOSED_DAYS[String(market || "").trim()] || []).includes(day);
}'''

changed = []

# Worker: replace its Main Bazar-only closure check
p = Path("src/index.js")
s = p.read_text()
old = re.compile(
    r'const marketClosed = name === "Main Bazar" &&\s*'
    r'new Date\(date \+ "T00:00:00Z"\)\.getUTCDay\(\) === 6;'
)
replacement = '''const closedDays = {
    "Sridevi Day": [],
    "Time Bazar": [0],
    "Madhur Day": [],
    "Milan Day": [0],
    "Rajdhani Day": [0],
    "Supreme Day": [],
    "Kalyan Day": [0],
    "Sridevi Night": [],
    "Madhur Night": [0],
    "Supreme Night": [],
    "Milan Night": [0],
    "Rajdhani Night": [0, 6],
    "Kalyan Night": [0, 6],
    "Main Bazar": [0, 6]
  };
  const weekday = new Date(date + "T00:00:00Z").getUTCDay();
  const marketClosed = (closedDays[name] || []).includes(weekday);'''
s2, n = old.subn(replacement, s, count=1)
if n != 1:
    raise SystemExit("ERROR: src/index.js मधील जुना marketClosed कोड सापडला नाही. कोणताही बदल केलेला नाही.")
shutil.copy2(p, str(p) + ".bak")
p.write_text(s2)
changed.append(str(p))

# Market Hishob page: replace old closure function
p = Path("public/market_hishob.html")
s = p.read_text()
pattern = re.compile(
    r'function isMarketClosedOnDate\(date,market\)\s*\{.*?\n\s*\}',
    re.S
)
s2, n = pattern.subn(schedule, s, count=1)
if n != 1:
    raise SystemExit("ERROR: market_hishob.html मधील closure function सापडले नाही. पुढील बदल थांबवले.")
shutil.copy2(p, str(p) + ".bak")
p.write_text(s2)
changed.append(str(p))

# Weekly schedule information on dashboard pages
old_alert = 'alert("सध्या पडताळलेली सुट्टी: Rajdhani Night — शनिवार. इतर मार्केटचे दिवस अजून पडताळलेले नाहीत.");'
new_alert = 'alert("मार्केट वेळापत्रक: Daily — Sridevi Day, Madhur Day, Supreme Day, Sridevi Night, Supreme Night. Mon-Sat — Time Bazar, Milan Day, Rajdhani Day, Kalyan Day, Madhur Night, Milan Night. Mon-Fri — Rajdhani Night, Kalyan Night, Main Bazar.");'

for p in [Path("public/profit_king.html"),
          Path("public/customer_list.html"),
          Path("public/index.html")]:
    s = p.read_text()
    if old_alert not in s:
        raise SystemExit(f"ERROR: {p} मधील जुनी सूचना सापडली नाही. बदल थांबवले.")
    shutil.copy2(p, str(p) + ".bak")
    p.write_text(s.replace(old_alert, new_alert, 1))
    changed.append(str(p))

print("बदल पूर्ण:")
for f in changed:
    print("OK:", f)
print("सर्व बदललेल्या फाइल्सचा .bak बॅकअप तयार केला.")
