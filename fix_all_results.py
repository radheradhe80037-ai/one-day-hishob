from pathlib import Path
import shutil
from datetime import datetime

def patch(path, old, new, label):
    p = Path(path)
    s = p.read_text()
    count = s.count(old)
    if count != 1:
        raise SystemExit(f"STOP: {label}: expected 1 match, found {count}. No further changes.")
    backup = p.with_name(p.name + ".results-backup-" + datetime.now().strftime("%Y%m%d_%H%M%S"))
    shutil.copy2(p, backup)
    p.write_text(s.replace(old, new, 1))
    print("UPDATED:", path, "| BACKUP:", backup.name)

# 1) Worker: central date, status and closed-market validation
patch(
    "src/index.js",
'''      const market = url.searchParams.get("market");
      const date = url.searchParams.get("date");
      const data = await getResults(env);

      if (!data) {
        return corsJson(
          { error: "Results unavailable" },
          { status: 503 }
        );
      }

      const item =
        (data.updated_at?.slice(0, 10) === date
          ? data.markets?.[market]
          : null) ||
        data.history?.[date]?.[market];

      return corsJson(item || { error: "Result not found" });''',
'''      const market = url.searchParams.get("market");
      const date = url.searchParams.get("date");
      const data = await getResults(env);

      if (!data) {
        return corsJson(
          { error: "Results unavailable" },
          { status: 503 }
        );
      }

      if (!MARKETS.includes(market) || !/^\\d{4}-\\d{2}-\\d{2}$/.test(date || "")) {
        return corsJson({ result: "NOT VERIFIED", status: "NOT VERIFIED" });
      }

      if (isMarketClosedOnDate(date, market)) {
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

      return corsJson(item);''',
    "Worker live-result route"
)

# 2) Customer List: only show results verified by Worker
patch(
    "public/customer_list.html",
'''async function loadResults(){
 renderMarkets();
 const date=today();
 for(let i=0;i<markets.length;i++){
  const m=markets[i],cell=document.getElementById("res"+i);
  cell.textContent="...";
  try{
   const r=await fetch("/api/live-result?market="+encodeURIComponent(m)+"&date="+date);
   const data=await r.json();
   results[m]=data.result||"—";
  }catch(e){results[m]="—";}
  cell.textContent=results[m];
 }
}''',
'''async function loadResults(){
 renderMarkets();
 const date=today();
 for(let i=0;i<markets.length;i++){
  const m=markets[i],cell=document.getElementById("res"+i);
  cell.textContent="...";
  try{
   const r=await fetch("/api/live-result?market="+encodeURIComponent(m)+"&date="+date,{cache:"no-store"});
   const data=await r.json();
   const shortDate=date.slice(5,7)+"-"+date.slice(8,10);
   const validDate=data.result_date===date||data.result_date===shortDate;
   const validStatus=["VERIFIED","OPEN_VERIFIED"].includes(data.status);
   const result=String(data.result||"").trim();
   if(data.status==="CLOSED"&&validDate){
    results[m]="CLOSED";
   }else if(validDate&&validStatus&&result&&!["NOT VERIFIED","—","-"].includes(result.toUpperCase())){
    results[m]=result;
   }else{
    results[m]="—";
   }
  }catch(e){results[m]="—";}
  cell.textContent=results[m];
 }
}''',
    "Customer List loadResults"
)

patch(
    "public/customer_list.html",
''' const market=markets[i],result=results[market];
 if(!result||result==="—"||result==="..."){alert("या मार्केटचा रिजल्ट उपलब्ध नाही.");return;}''',
''' const market=markets[i],result=results[market];
 if(!result||result==="—"||result==="..."||result==="CLOSED"){alert("या मार्केटचा पडताळलेला रिजल्ट उपलब्ध नाही.");return;}''',
    "Customer List openSend guard"
)

# 3) Profit King: use the same validated Worker API as Customer List
patch(
    "public/profit_king.html",
'''async function loadResults(){
  renderMarkets();

  const date = today();
  const cells = [];

  for(let i = 0; i < markets.length; i++){
    const cell = document.getElementById("res" + i);
    if(cell) cell.textContent = "Loading...";
    cells.push(cell);
  }

  try{
    const response = await fetch("/market_results.json?_=" + Date.now(), {
      cache: "no-store"
    });

    if(!response.ok){
      throw new Error("HTTP " + response.status);
    }

    const data = await response.json();
    let dayData = {};

    if(data.updated_at && data.updated_at.slice(0, 10) === date){
      dayData = data.markets || {};
    }else{
      dayData = (data.history && data.history[date]) || {};
    }

    for(let i = 0; i < markets.length; i++){
      const market = markets[i];
      const cell = cells[i];
      const item = dayData[market] || {};

      const result = String(item.result || "").trim();
      const normalized = result.toUpperCase();

      if(
        result &&
        normalized !== "NOT VERIFIED" &&
        normalized !== "—" &&
        normalized !== "-"
      ){
        results[market] = result;
      }else{
        results[market] = "—";
      }

      if(cell) cell.textContent = results[market];
    }

    console.log("Profit King results loaded:", date, results);

  }catch(error){
    console.error("Result loading error:", error);

    for(let i = 0; i < markets.length; i++){
      results[markets[i]] = "—";
      if(cells[i]) cells[i].textContent = "—";
    }
  }
}''',
'''async function loadResults(){
  renderMarkets();
  const date=today();
  const cells=[];
  for(let i=0;i<markets.length;i++){
    const cell=document.getElementById("res"+i);
    if(cell)cell.textContent="Loading...";
    cells.push(cell);
  }
  for(let i=0;i<markets.length;i++){
    const market=markets[i],cell=cells[i];
    try{
      const response=await fetch("/api/live-result?market="+encodeURIComponent(market)+"&date="+date,{cache:"no-store"});
      if(!response.ok)throw new Error("HTTP "+response.status);
      const item=await response.json();
      const shortDate=date.slice(5,7)+"-"+date.slice(8,10);
      const validDate=item.result_date===date||item.result_date===shortDate;
      const validStatus=["VERIFIED","OPEN_VERIFIED"].includes(item.status);
      const result=String(item.result||"").trim();
      if(item.status==="CLOSED"&&validDate){
        results[market]="CLOSED";
      }else if(validDate&&validStatus&&result&&!["NOT VERIFIED","—","-"].includes(result.toUpperCase())){
        results[market]=result;
      }else{
        results[market]="—";
      }
    }catch(error){
      console.error("Result loading error:",market,error);
      results[market]="—";
    }
    if(cell)cell.textContent=results[market];
  }
  console.log("Profit King validated results loaded:",date,results);
}''',
    "Profit King loadResults"
)

print("\nALL PATCHES APPLIED.")
