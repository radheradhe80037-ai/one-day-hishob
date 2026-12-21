from pathlib import Path
files = {
    "src/index.js": Path("src/index.js").read_text(),
    "public/index.html": Path("public/index.html").read_text(),
    "public/market_hishob.html": Path("public/market_hishob.html").read_text(),
    "public/sridevi_day_result.html": Path("public/sridevi_day_result.html").read_text(),
}
def rep(file, old, new, count=1):
    s=files[file]
    n=s.count(old)
    if n != count:
        raise SystemExit(f"बदल थांबवला: {file} मध्ये अपेक्षित {count}, प्रत्यक्ष {n} जुळले.")
    files[file]=s.replace(old,new)

w="src/index.js"
rep(w, "old.result_date === todayResultDate &&",
    "(old.result_date === date || old.result_date === todayResultDate) &&", 3)
rep(w, 'result_date: date.slice(5, 7) + "-" + date.slice(8, 10),',
    "result_date: date,")
rep(w, 'result_date: marketClosed ? date : (validNewResult ? date : (old.result_date || "")),',
    'result_date: marketClosed ? date : ((validNewResult || whatsappCorrected) ? date : (old.result_date || "")),', 2)

i="public/index.html"
rep(i, '      if(\n        result &&\n        normalized !== "NOT VERIFIED" &&',
    '      const shortDate = date.slice(5, 7) + "-" + date.slice(8, 10);\n      const validDate = item.result_date === date || item.result_date === shortDate;\n      const validStatus = ["VERIFIED", "OPEN_VERIFIED"].includes(item.status);\n      if(item.status === "CLOSED"){\n        results[market] = "CLOSED";\n      }else if(\n        validDate && validStatus && result &&\n        normalized !== "NOT VERIFIED" &&')

m="public/market_hishob.html"
rep(m, '   if(!historicalItem || historicalItem.result_date!==date) return "";',
    '   const shortDate=date.slice(5,7)+"-"+date.slice(8,10);\n   if(!historicalItem || (historicalItem.result_date!==date && historicalItem.result_date!==shortDate)) return "";')
rep(m, '  if(!item||!item.result||item.result==="NOT VERIFIED")return "";',
    '  const shortDate=date.slice(5,7)+"-"+date.slice(8,10);\n  if(!item || (item.result_date!==date && item.result_date!==shortDate) || !item.result || item.result==="NOT VERIFIED")return "";')
rep(m, 'current.result_date===date ? current : null',
    '(current.result_date===date || current.result_date===date.slice(5,7)+"-"+date.slice(8,10)) ? current : null')
rep(m, 'historical.result_date===date ? historical : null',
    '(historical.result_date===date || historical.result_date===date.slice(5,7)+"-"+date.slice(8,10)) ? historical : null')

s="public/sridevi_day_result.html"
rep(s, '  if(!item)return "";',
    '  if(!item)return "";\n  const shortDate=date.slice(5,7)+"-"+date.slice(8,10);\n  if(item.result_date!==date && item.result_date!==shortDate)return "";')
rep(s, '    item=resultData.markets[market]||null;',
    '    const current=resultData.markets[market]||null;\n    item=current && (current.result_date===date || current.result_date===date.slice(5,7)+"-"+date.slice(8,10)) ? current : null;')
rep(s, '    item=(resultData.history[date]||{})[market]||null;',
    '    const historical=(resultData.history[date]||{})[market]||null;\n    item=historical && (historical.result_date===date || historical.result_date===date.slice(5,7)+"-"+date.slice(8,10)) ? historical : null;')
rep(s, "if(!item||!['VERIFIED','OPEN_VERIFIED'].includes(item.status)||!item.result||item.result==='NOT VERIFIED')return null;",
    "if(!item||(item.result_date!==date&&item.result_date!==date.slice(5,7)+'-'+date.slice(8,10))||!['VERIFIED','OPEN_VERIFIED'].includes(item.status)||!item.result||item.result==='NOT VERIFIED')return null;")

for name,content in files.items():
    Path(name).write_text(content)
print("सर्व फाइलमध्ये तारीख पडताळणीचे बदल सेव्ह झाले.")
