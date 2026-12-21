

const customerParams = new URLSearchParams(location.search);
const customerName = customerParams.get("name") || "ग्राहक";
const customerPhone = (customerParams.get("phone") || "").replace(/\D/g,"");
const customerId = customerParams.get("id") || customerPhone || "default";
document.addEventListener("DOMContentLoaded",()=>{
 const nameEl=document.getElementById("customerNameDisplay");
 const phoneEl=document.getElementById("customerPhoneDisplay");
 if(nameEl) nameEl.textContent=customerName;
 if(phoneEl){
   phoneEl.textContent=customerPhone;
   phoneEl.href=customerPhone ? "tel:"+customerPhone : "#";
 }
});


const categories=[
"Open Transactions","Close Transactions","Single / Jodi",
"SP / DP / TP / DPT","Family","Previous Balance",
"Payment History","Past Account History"
];
let unknownMessages=[];
let savedResults=JSON.parse(localStorage.getItem("customerHishobResults")||"{}");

function formatDate(value){
 if(!value)return;
 const d=new Date(value+"T12:00:00");
 document.getElementById("dateText").textContent=
 String(d.getDate()).padStart(2,"0")+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+d.getFullYear();
 const days=["रविवार","सोमवार","मंगळवार","बुधवार","गुरुवार","शुक्रवार","शनिवार"];
 document.getElementById("weekday").textContent=days[d.getDay()];
}
const picker=document.getElementById("datePicker");
const marketDatePicker=document.getElementById("marketDatePicker");
const now=new Date();
marketDatePicker.value=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");
marketDatePicker.addEventListener("change",showResults);
picker.value=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");
picker.addEventListener("change",()=>{formatDate(picker.value);
showResults();if(typeof pkEnsureCarryForwardForDate==="function")pkEnsureCarryForwardForDate(picker.value);if(typeof pkUpdateBusinessTotal==="function")pkUpdateBusinessTotal();});
formatDate(picker.value);

let resultEditMode=false;

function editOrSaveResult(){
 const input=document.getElementById("resultInput");
 const button=document.getElementById("editResultButton");
 const market=document.getElementById("marketSelect").value;
 const key=document.getElementById("marketDatePicker").value+"|"+market;

 if(!resultEditMode){
  if(savedResults[key] && savedResults[key].manual){
   delete savedResults[key];
   localStorage.setItem("customerHishobResults",JSON.stringify(savedResults));
   showResults();
   return;
  }
  resultEditMode=true;
  input.readOnly=false;
  button.textContent="SAVE";
  button.className="green";
  input.focus();
  return;
 }

 const value=input.value.trim();
 if(!value){alert("निकाल लिहा.");return;}

 savedResults[key]={value:value,manual:true};
 localStorage.setItem("customerHishobResults",JSON.stringify(savedResults));

 resultEditMode=false;
 input.readOnly=true;
 showResults();
}

async function getStoredMarketResult(date,market){
 try{
  const response=await fetch("/market_results.json",{cache:"no-store"});
  if(!response.ok)return "";
  const data=await response.json();
  const sourceDate=data.updated_at ? data.updated_at.slice(0,10) : "";

  // आजच्या तारखेसाठी फक्त नवीन VERIFIED निकाल दाखवा.
  if(sourceDate===date){
   const current=data.markets && data.markets[market];
   if(current &&
      (current.status==="VERIFIED" || current.status==="OPEN_VERIFIED") &&
      current.result && current.result!=="NOT VERIFIED"){
    return current.result;
   }
   return "";
  }

  // जुन्या तारखांसाठी इतिहासातील निकाल वापरा.
  const old=data.history && data.history[date] && data.history[date][market];
  if(old && old.result)return old.result;

 }catch(e){console.log("Stored result read error:",e);}
 return "";
}

let liveRequestNumber=0;

async function showResults(){
 const date=marketDatePicker.value;
 const market=document.getElementById("marketSelect").value;
 const key=date+"|"+market;
 const item=savedResults[key];
 const input=document.getElementById("resultInput");
 const button=document.getElementById("editResultButton");

 resultEditMode=false;
 input.readOnly=true;

 if(item && item.manual){
  input.value=item.value||"";
  button.textContent="CLEAR";
  button.className="blue";
  return;
 }

 button.textContent="EDIT";
 button.className="blue";
 input.value="";

 

 const requestNumber=++liveRequestNumber;
 const result=await getStoredMarketResult(date,market);
 if(requestNumber!==liveRequestNumber)return;
 if(marketDatePicker.value!==date ||
    document.getElementById("marketSelect").value!==market)return;
 if(result && !savedResults[key])input.value=result;
}

let livePollInFlight=false;

async function pollSelectedResult(){
 if(livePollInFlight || resultEditMode) return;

 const date=marketDatePicker.value;
 const market=document.getElementById("marketSelect").value;
 const key=date+"|"+market;

 if(savedResults[key] && savedResults[key].manual) return;

 livePollInFlight=true;
 try{
  const result=await getStoredMarketResult(date,market);
  if(marketDatePicker.value!==date ||
     document.getElementById("marketSelect").value!==market ||
     resultEditMode ||
     (savedResults[key] && savedResults[key].manual)) return;
  if(result)document.getElementById("resultInput").value=result;
 }catch(error){
  console.log("Stored result polling error:",error);
 }finally{
  livePollInFlight=false;
 }
}

setInterval(pollSelectedResult,2000);

document.getElementById("marketSelect").addEventListener("change",showResults);

const marketDisplayTimes = {
 "Sridevi Day":["11:35 AM","12:35 PM"],
 "Time Bazar":["1:05 PM","2:05 PM"],
 "Madhur Day":["1:30 PM","2:30 PM"],
 "Milan Day":["3:05 PM","5:05 PM"],
 "Rajdhani Day":["3:15 PM","5:15 PM"],
 "Supreme Day":["3:35 PM","5:35 PM"],
 "Kalyan Day":["3:45 PM","5:45 PM"],
 "Sridevi Night":["7:15 PM","8:15 PM"],
 "Madhur Night":["8:30 PM","10:30 PM"],
 "Supreme Night":["8:45 PM","10:45 PM"],
 "Milan Night":["9:05 PM","11:05 PM"],
 "Rajdhani Night":["9:35 PM","11:45 PM"],
 "Kalyan Night":["9:40 PM","11:40 PM"],
 "Main Bazar":["10:00 PM","12:10 AM"]
};

function updateSelectedMarketTimes(){
 const market = document.getElementById("marketSelect").value;
 const t = marketDisplayTimes[market];
 const nameBox = document.getElementById("selectedMarketName");
 const timeBox = document.getElementById("selectedMarketClock");
 if(nameBox && timeBox && t){
  nameBox.textContent = market;
  timeBox.textContent = " | Open: " + t[0] + " | Close: " + t[1];
 }
}
document.getElementById("marketSelect").addEventListener("change",updateSelectedMarketTimes);
updateSelectedMarketTimes();


function openList(){
 document.getElementById("listItems").innerHTML=categories.map((c,i)=>
 `<button class="menuitem" onclick="showCategory(${i})">${i+1}. ${c}</button>`
 ).join("");
 document.getElementById("listModal").style.display="flex";
}
function showCategory(i){
 closeModal("listModal");
 document.getElementById("detailTitle").textContent=categories[i];
 document.getElementById("detailContent").innerHTML=
 `<p>${categories[i]} ची नोंद येथे दिसेल.</p>
 <p class="muted">व्यवहारांचा डेटाबेस पुढील टप्प्यात जोडला जाईल.</p>`;
 document.getElementById("detailModal").style.display="flex";
}
function closeModal(id){document.getElementById(id).style.display="none";}

function clearMessages(){
 document.getElementById("messages").value="";
 document.getElementById("processStatus").textContent="";
 document.getElementById("pkReviewArea").innerHTML="";
 pkStagedTransactions=[];
 const b=document.getElementById("pkPasteButton");
 b.textContent="PASTE"; b.onclick=pasteWhatsAppText;
 pkUpdateBusinessTotal();
}
const marketAliases = [
 ["Sridevi Day","श्रीदेवी डे","sridevi day","sheridevi","sheridevi day","sheridevi close","श्रीदेवी","शेरिदेवी"],
 ["Time Bazar","टाईम बाजार","टाइम बाजार","time bazar","time","टाईम","टाइम"],
 ["Madhur Day","मधुर डे","madhur day","madhur"],
 ["Milan Day","मिलन डे","milan day","milan"],
 ["Rajdhani Day","राजधानी डे","rajdhani day","rajdhani"],
 ["Supreme Day","सुप्रीम डे","supreme day","supreme"],
 ["Kalyan Day","कल्याण डे","kalyan day","kalyan","कल्याण"],
 ["Sridevi Night","श्रीदेवी नाईट","sridevi night","sheridevi night"],
 ["Madhur Night","मधुर नाईट","madhur night"],
 ["Supreme Night","सुप्रीम नाईट","supreme night"],
 ["Milan Night","मिलन नाईट","milan night"],
 ["Rajdhani Night","राजधानी नाईट","rajdhani night"],
 ["Kalyan Night","कल्याण नाईट","kalyan night"],
 ["Main Bazar","मेन बाजार","main bazar","main bazaar"]
];

const officialMarketSchedule = {
 "Sridevi Day": ["11:35 AM","12:35 PM",[0,1,2,3,4,5,6]],
 "Time Bazar": ["1:00 PM","2:00 PM",[1,2,3,4,5,6]],
 "Madhur Day": ["1:30 PM","2:30 PM",[1,2,3,4,5,6]],
 "Milan Day": ["3:05 PM","5:05 PM",[1,2,3,4,5,6]],
 "Rajdhani Day": ["3:10 PM","5:10 PM",[1,2,3,4,5,6]],
 "Supreme Day": ["3:35 PM","5:35 PM",[1,2,3,4,5,6]],
 "Kalyan Day": ["4:05 PM","6:05 PM",[1,2,3,4,5,6]],
 "Sridevi Night": ["7:15 PM","8:15 PM",[0,1,2,3,4,5,6]],
 "Madhur Night": ["8:30 PM","10:30 PM",[1,2,3,4,5,6]],
 "Supreme Night": ["8:45 PM","10:45 PM",[1,2,3,4,5,6]],
 "Milan Night": ["9:05 PM","11:05 PM",[1,2,3,4,5]],
 "Rajdhani Night": ["9:35 PM","11:45 PM",[1,2,3,4,5]],
 "Kalyan Night": ["9:45 PM","11:45 PM",[1,2,3,4,5]],
 "Main Bazar": ["9:50 PM","12:10 AM",[1,2,3,4,5]]
};


function getMessageClock(message){
 const m=message.match(/^\s*\[(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?,\s*(\d{1,2}):(\d{2})\s*(am|pm)\]/i);
 if(!m) return null;

 let hour=Number(m[4]);
 const minute=Number(m[5]);
 const ampm=m[6].toUpperCase();
 if(ampm==="PM" && hour!==12) hour+=12;
 if(ampm==="AM" && hour===12) hour=0;

 const selectedDate=(document.getElementById("datePicker")||{}).value||"";
 const year=m[3] ? (Number(m[3])<100 ? 2000+Number(m[3]) : Number(m[3])) :
   (selectedDate ? Number(selectedDate.slice(0,4)) : new Date().getFullYear());

 const date=new Date(year,Number(m[2])-1,Number(m[1]));
 return {
   minutes:hour*60+minute,
   weekday:date.getDay()
 };
}

function resolveAmbiguousMD(message){
 const clock=getMessageClock(message);
 if(!clock) return "";

 const candidates=["Madhur Day","Milan Day"];
 let best=null;

 candidates.forEach(name=>{
   const schedule=officialMarketSchedule[name];
   if(!schedule || !schedule[2].includes(clock.weekday)) return;

   let open=schedule[0].match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
   let close=schedule[1].match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
   if(!open || !close) return;

   function toMinutes(m){
     let h=Number(m[1]);
     if(m[3].toUpperCase()==="PM" && h!==12) h+=12;
     if(m[3].toUpperCase()==="AM" && h===12) h=0;
     return h*60+Number(m[2]);
   }

   const openMin=toMinutes(open);
   let closeMin=toMinutes(close);
   if(closeMin<=openMin) closeMin+=1440;

   [openMin,closeMin].forEach((eventMin,index)=>{
     if(eventMin<=clock.minutes) return;
     const distance=eventMin-clock.minutes;
     if(!best || distance<best.distance){
       best={name,distance};
     }
   });
 });

 return best ? best.name : "";
}


function pkNormalizeMarketText(value){
 return String(value||"").toLowerCase()
  .replace(/[०-९]/g,"")
  .replace(/[^a-z\u0900-\u097f]+/g," ")
  .replace(/\s+/g," ").trim();
}
function pkEditDistance(a,b){
 const x=Array.from(a), y=Array.from(b);
 let prev=Array.from({length:y.length+1},(_,i)=>i);
 for(let i=1;i<=x.length;i++){
  const cur=[i];
  for(let j=1;j<=y.length;j++){
   cur[j]=Math.min(cur[j-1]+1,prev[j]+1,
    prev[j-1]+(x[i-1]===y[j-1]?0:1));
  }
  prev=cur;
 }
 return prev[y.length];
}
function pkMarketTimeDistance(name,clock){
 if(!clock || !officialMarketSchedule[name]) return 99999;
 const sc=officialMarketSchedule[name];
 if(!sc[2].includes(clock.weekday)) return 99999;
 function mins(v){
  const m=v.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if(!m)return null;
  let h=Number(m[1]);
  if(m[3].toUpperCase()==="PM"&&h!==12)h+=12;
  if(m[3].toUpperCase()==="AM"&&h===12)h=0;
  return h*60+Number(m[2]);
 }
 const op=mins(sc[0]),cl=mins(sc[1]);
 if(op===null||cl===null)return 99999;
 let close=cl;
 if(close<=op)close+=1440;
 let now=clock.minutes;
 if(close>=1440 && now<op)now+=1440;
 return Math.min(Math.abs(now-op),Math.abs(now-close));
}
function detectMarket(message){
 const lines=String(message||"").split(/\r?\n/);
 const header=lines.map(line=>{
  const hm=line.match(/\]\s*[^:]+:\s*(.*)$/);
  return (hm?hm[1]:line).trim();
 }).join(" ");
 const text=pkNormalizeMarketText(header);
 const words=text.split(" ").filter(Boolean);
 const clock=getMessageClock(message);

 const hasNight=/(night|नाईट|रात)/i.test(text);
 const hasDay=/(day|डे)/i.test(text);

 const compact=text.replace(/\s/g,"");
 if(compact==="sdnk"||compact==="sdn")return "Sridevi Night";
 if(compact==="tbk"||compact==="tb")return "Time Bazar";
 if(compact==="mn")return "Milan Night";
 if(compact==="mbk")return "Main Bazar";
 if(compact==="md")return resolveAmbiguousMD(message);

 // Day/Night शब्द मार्केटचे नाव ओळखण्यासाठी वापरू नयेत.
 const ignored=["day","night","डे","नाईट","रात"];
 const marketWords=words.filter(w=>!ignored.includes(w));
 if(!marketWords.length)return "";

 const bestByName=new Map();

 for(const group of marketAliases){
  const name=group[0];
  const base=name.replace(/ (Day|Night)$/,"");
  let bestScore=999;

  for(const aliasRaw of group.slice(1)){
   const aliasWords=pkNormalizeMarketText(aliasRaw)
    .split(" ")
    .filter(w=>w && !ignored.includes(w));

   for(const w of marketWords){
    for(const a of aliasWords){
     let score=999;

     if(w===a) score=0;
     else if(w.length>=1 && a.startsWith(w)) score=1;
     else if(a.length>=2 && w.startsWith(a)) score=1;
     else if(w.length>=4 && a.length>=4 &&
       pkEditDistance(w,a)<=
       (Math.max(w.length,a.length)>=7?2:1)) score=2;

     if(score<bestScore)bestScore=score;
    }
   }
  }

  if(bestScore<999){
   bestByName.set(name,{name,base,score:bestScore});
  }
 }

 let candidates=[...bestByName.values()];
 if(!candidates.length)return "";

 if(hasNight)candidates=candidates.filter(c=>c.name.includes("Night"));
 else if(hasDay)candidates=candidates.filter(c=>c.name.includes("Day"));

 if(!candidates.length)return "";

 const bestScore=Math.min(...candidates.map(c=>c.score));
 candidates=candidates.filter(c=>c.score===bestScore);

 const families=[...new Set(candidates.map(c=>c.base))];

 // वेगवेगळी मार्केट नावे सारखी जुळल्यास Review.
 if(families.length>1)return "";

 // एकाच मार्केटच्या Day/Night पर्यायांतच वेळ वापरा.
 if(candidates.length>1){
  candidates.sort((a,b)=>
   pkMarketTimeDistance(a.name,clock)-
   pkMarketTimeDistance(b.name,clock));

  const d1=pkMarketTimeDistance(candidates[0].name,clock);
  const d2=pkMarketTimeDistance(candidates[1].name,clock);

  if(d1===d2 || d1===99999)return "";
 }

 return candidates[0].name;
}

function detectMessageType(message,market=""){
 const lines=String(message||"").split(/\r?\n/);
 const header=lines.map(line=>{
  const hm=line.match(/\]\s*[^:]+:\s*(.*)$/);
  return (hm?hm[1]:line).trim();
 }).join(" ").replace(/[\u00a0\u202f]/g," ")
   .trim().toUpperCase().replace(/\s+/g," ");

 // Customer short codes: explicit K means Close
 if(/^(TB K|SD N K|MB K)$/.test(header)) return "Final / Close";
 if(/^(TB|SD N|MN)$/.test(header)) return "Open";

 const t=message.toLowerCase();
 const hasClose=/close|क्लोज|क्लोज़|final|फायनल|class/.test(t);
 const hasOpen=/open|ओपन/.test(t);

const headerText=header;
const headerWords=headerText.split(/\s+/).filter(Boolean);
const hasCWord=headerWords.some(w=>/^c[a-z]*/i.test(w));
const hasOWord=headerWords.some(w=>/^o[a-z]*/i.test(w));


 if((hasClose||hasCWord) && (hasOpen||hasOWord)) return "व्यवहार / इतर मेसेज";
 if(hasClose||hasCWord) return "Final / Close";
 if(hasOpen||hasOWord) return "Open";

 const clock=getMessageClock(message);
 if(clock && market && officialMarketSchedule[market]){
   const schedule=officialMarketSchedule[market];
   if(!schedule[2].includes(clock.weekday)) return "व्यवहार / इतर मेसेज";

   function toMinutes(value){
     const m=value.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
     if(!m) return null;
     let h=Number(m[1]);
     if(m[3].toUpperCase()==="PM" && h!==12) h+=12;
     if(m[3].toUpperCase()==="AM" && h===12) h=0;
     return h*60+Number(m[2]);
   }

   const openMin=toMinutes(schedule[0]);
   let closeMin=toMinutes(schedule[1]);
   if(openMin===null || closeMin===null) return "व्यवहार / इतर मेसेज";
   if(closeMin<=openMin) closeMin+=1440;

   if(clock.minutes<openMin) return "Open";
   if(clock.minutes<closeMin) return "Final / Close";
 }
 return "व्यवहार / इतर मेसेज";
}
function escapeHtml(s){
 return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

function pkWinEscape(value){
 return String(value==null?"":value).replace(/[&<>"']/g,c=>({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
 }[c]));
}

function pkWinPanelInfo(panel){
 const value=String(panel||"").replace(/\D/g,"");
 if(value.length!==3)return null;
 const digits=value.split("").map(Number);
 const counts={};
 digits.forEach(n=>counts[n]=(counts[n]||0)+1);
 const same=Object.values(counts).sort((a,b)=>b-a);
 const kind=same[0]===3?"TP":same[0]===2?"DP":"SP";
 return {
  panel:value,
  single:String(digits.reduce((a,b)=>a+b,0)%10),
  kind
 };
}

function pkWinGetBets(tx){
 if(Array.isArray(tx.parsedBets))return tx.parsedBets;
 if(Array.isArray(tx.bets))return tx.bets;
 try{
  const parsed=pkParseEditableBets(tx.message||"");
  if(Array.isArray(parsed))return parsed;
  if(parsed && Array.isArray(parsed.bets))return parsed.bets;
 }catch(e){console.log("Winning bet parse error:",e);}
 return [];
}

function pkWinPayout(kind,points){
 const p=Number(points)||0;
 if(p<=0)return 0;
 if(kind==="Single"){
  if(p%11===0)return (p/11)*100;
  return (Number(customerRates.single10)||0)*(p/10);
 }
 if(kind==="Jodi"){
  if(p%11===0)return (p/11)*1000;
  return (Number(customerRates.jodi10)||0)*(p/10);
 }
 const rate={
  SP:Number(customerRates.panelSingle)||0,
  DP:Number(customerRates.panelDouble)||0,
  TP:Number(customerRates.panelTriple)||0
 }[kind]||0;
 return rate*(p/10);
}

async function pkCalculateWinning(date,sourceTransactions){
 const resultData={markets:{},history:{},updated_at:""};
 try{
  const response=await fetch("/market_results.json",{cache:"no-store"});
  if(response.ok){
   const data=await response.json();
   resultData.markets=data.markets||{};
   resultData.history=data.history||{};
   resultData.updated_at=data.updated_at||"";
  }
 }catch(e){
  console.log("Winning result read error:",e);
 }

 const totals={Open:0,Close:0};
 const points={Open:0,Close:0};
 const details={Open:[],Close:[]};
 const ids=Array.isArray(pkCurrentBatchIds)?pkCurrentBatchIds:[];
 const txs=Array.isArray(sourceTransactions)
 ?sourceTransactions.filter(x=>!x.date||x.date===date)
 :(Array.isArray(pkTransactions)
 ?pkTransactions.filter(x=>ids.includes(x.id)&&x.date===date):[]);

 const marketCache={};

 for(const tx of txs){
  const side=tx.type==="Open"?"Open":
   tx.type==="Final / Close"?"Close":null;
  if(!side)continue;

  const market=tx.market;
  const key=date+"|"+market;
  if(!marketCache[key]){
   let item=null;
   const manual=typeof savedResults!=="undefined"?savedResults[key]:null;

   if(manual && manual.manual && manual.value){
    item={result:String(manual.value),status:"VERIFIED"};
   }else if(resultData.updated_at.slice(0,10)===date){
    item=resultData.markets[market]||null;
   }else{
    item=(resultData.history[date]||{})[market]||null;
   }

   if(!item || !["VERIFIED","OPEN_VERIFIED"].includes(item.status) ||
      !item.result || item.result==="NOT VERIFIED"){
    marketCache[key]={valid:false};
   }else{
    const parts=String(item.result).split("-").map(x=>x.trim());
    marketCache[key]={
     valid:true,
     status:item.status,
     open:parts[0]||"",
     jodi:parts.length>=3?parts[1]:"",
     close:parts.length>=3?parts[2]:""
    };
   }
  }

  const result=marketCache[key];
  if(!result.valid)continue;
  if(side==="Close" && result.status!=="VERIFIED")continue;

  const panel=side==="Open"?result.open:result.close;
  const info=pkWinPanelInfo(panel);
  if(!info)continue;

  const bets=pkWinGetBets(tx);
  for(const bet of bets){
   const number=String(bet.bet==null?"":bet.bet).trim();
   const kind=String(bet.kind||"").toUpperCase();
   const unit=Number(bet.unitAmount)||Number(bet.amount)||0;
   if(!number || unit<=0)continue;

   let wonKind="";
   let winningPoints=unit;

   if(kind==="SINGLE" || kind==="SINGLE "){
    if(number===info.single)wonKind="Single";
   }else if(kind==="JODI"){
    if(result.jodi && number===result.jodi)wonKind="Jodi";
   }else if(["SP","DP","TP","DPT"].includes(kind)){
    if(number===info.single){
     if(kind==="DPT"){
      if(info.kind==="DP" || info.kind==="TP")wonKind=info.kind;
     }else if(kind===info.kind){
      wonKind=kind;
     }
    }
   }else if(kind==="PANA"){
    if(number===info.panel)wonKind=info.kind;
   }else{
    if(number.length===1 && number===info.single)wonKind="Single";
    else if(number.length===2 && result.jodi && number===result.jodi)wonKind="Jodi";
    else if(number.length===3 && number===info.panel)wonKind=info.kind;
   }

   if(!wonKind)continue;

   const amount=pkWinPayout(wonKind,winningPoints);
   if(amount<=0)continue;

   totals[side]+=amount;
   points[side]+=winningPoints;
   const originalText=String(tx.originalMessage||tx.message||"");
 details[side].push({
  market,kind:wonKind,bet:number,points:winningPoints,amount,
  message:originalText,
  messageNumber:pkWinMessageNumber(originalText,tx),
  winningLine:pkWinFindWinningLine(originalText,number,tx.message||"")
 });
  }
 }

 return {totals,points,details};
}


function pkWinMessageNumber(originalText,tx){
 const messages=[];
 try{
  (Array.isArray(pkCurrentBatchRaw)?pkCurrentBatchRaw:[]).forEach(raw=>{
   pkSplitWhatsAppMessages(raw).forEach(m=>messages.push(String(m||"").trim()));
  });
 }catch(e){}
 const target=String(originalText||"").trim();
 if(target){
  let i=messages.findIndex(m=>m===target);
  if(i<0)i=messages.findIndex(m=>m.includes(target)||target.includes(m));
  if(i>=0)return i+1;
 }
 const all=[
  ...(Array.isArray(pkTransactions)?pkTransactions:[]),
  ...(Array.isArray(pkPendingTransactions)?pkPendingTransactions:[]),
  ...(Array.isArray(pkStagedTransactions)?pkStagedTransactions:[])
 ];
 const i=all.findIndex(x=>x===tx);
 return i>=0?i+1:1;
}

function pkWinFindWinningLine(originalText,number,fallbackText){
 const escaped=String(number||"").replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
 if(!escaped)return "";
 const re=new RegExp("(^|[^0-9])"+escaped+"([^0-9]|$)");
 let found=String(originalText||"").split(/\r?\n/).filter(line=>re.test(line));
 if(!found.length){
  found=String(fallbackText||"").split(/\r?\n/).filter(line=>re.test(line));
 }
 return found.join("\n");
}

async function pkShowWinningReview(){
 try{
  const dateInput=document.getElementById("datePicker");
  const date=dateInput?dateInput.value:new Date().toISOString().slice(0,10);
  const ids=Array.isArray(pkCurrentBatchIds)?pkCurrentBatchIds:[];
  const saved=Array.isArray(pkTransactions)
   ?pkTransactions.filter(x=>ids.includes(x.id)&&(!x.date||x.date===date)):[];
  const pending=Array.isArray(pkPendingTransactions)
   ?pkPendingTransactions.filter(x=>!x.date||x.date===date):[];
  const staged=Array.isArray(pkStagedTransactions)
   ?pkStagedTransactions.filter(x=>!x.date||x.date===date):[];

  const combined=[...saved,...pending,...staged];
  const unique=[];
  const seenTx=new Set();

  combined.forEach(x=>{
   const bets=pkWinGetBets(x);
   const key=[
    x.market||"",x.type||"",
    String(x.originalMessage||x.message||"").trim(),
    JSON.stringify(bets)
   ].join("|");
   if(!seenTx.has(key)){
    seenTx.add(key);
    unique.push(x);
   }
  });

  const win=await pkCalculateWinning(date,unique);
  const all=[
   ...win.details.Open.map(x=>({...x,side:"OPEN"})),
   ...win.details.Close.map(x=>({...x,side:"CLOSE"}))
  ];

  // Remove repeated winning entries from the same original WhatsApp message.
  const seenWins=new Set();
  const clean=[];
  all.forEach(x=>{
   const key=[
    x.side,x.market,x.kind,x.bet,x.points,x.amount,
    x.messageNumber,String(x.message||"").trim()
   ].join("|");
   if(!seenWins.has(key)){
    seenWins.add(key);
    clean.push(x);
   }
  });

  let modal=document.getElementById("pkWinningModal");
  if(!modal){
   modal=document.createElement("div");
   modal.id="pkWinningModal";
   modal.style.cssText="display:none;position:fixed;inset:0;background:rgba(0,0,0,.78);z-index:100001;overflow:auto;padding:10px;box-sizing:border-box";
   document.body.appendChild(modal);
  }

  const money=n=>"₹"+Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:2});
  const closeButton="<button onclick=\"document.getElementById('pkWinningModal').style.display='none'\">✕</button>";

  if(!clean.length){
   modal.innerHTML='<div style="background:white;color:#222;max-width:650px;margin:15px auto;padding:16px;border-radius:12px"><div style="display:flex;justify-content:space-between"><b>🏆 WINNING MESSAGES</b>'+closeButton+'</div><p>सध्या VERIFIED निकालानुसार विनिंग मेसेज मिळाला नाही.</p></div>';
  }else{
   const groups=new Map();

   clean.forEach(x=>{
    const key=String(x.messageNumber)+"|"+x.message;
    if(!groups.has(key)){
     groups.set(key,{number:x.messageNumber,message:x.message,lines:[],wins:[]});
    }
    const g=groups.get(key);
    String(x.winningLine||"").split(/\r?\n/).forEach(line=>{
     if(line.trim()&&!g.lines.includes(line.trim()))g.lines.push(line.trim());
    });
    g.wins.push(x);
   });

   
const makeSideSummary=(side)=>{
  const rows=clean.filter(x=>x.side===side);
  const totalBet=rows.reduce((sum,x)=>sum+Number(x.points||0),0);
  const kindOrder=["SINGLE","JODI","SP","DP","TP"];
  let items=[];

  kindOrder.forEach(kind=>{
    const matches=rows.filter(x=>String(x.kind||"").toUpperCase()===kind);
    if(!matches.length)return;

    const bet=matches.reduce((sum,x)=>sum+Number(x.points||0),0);
    const winning=matches.reduce((sum,x)=>sum+Number(x.amount||0),0);

    items.push(
      '<b>'+kind+'</b> - '+money(bet)+' = '+
      '<b style="color:#c00000">'+money(winning)+'</b>'
    );
  });

  const isOpen=side==="OPEN";
  const bg=isOpen?"#eaf2ff":"#fff0ee";
  const color=isOpen?"#2459a6":"#c0392b";
  const label=isOpen?"🔵 OPEN":"🔴 CLOSE";

  return '<div style="background:'+bg+';padding:10px;border-radius:8px;margin:8px 0;line-height:1.9;color:#222">'+
    '<b style="color:'+color+'">'+label+'</b> | '+
    '<b>टोटल बेट - '+money(totalBet)+'</b>'+
    (items.length?' | '+items.join(' | '):' | विनिंग नाही')+
    '</div>';
};

const summaryHtml=makeSideSummary("OPEN")+makeSideSummary("CLOSE");

// Restore winning WhatsApp messages with their original sequence numbers.
const messageGroups=new Map();

clean.forEach(x=>{
  const key=String(x.messageNumber)+"|"+String(x.message||"");
  if(!messageGroups.has(key)){
    messageGroups.set(key,{
      number:x.messageNumber,
      message:x.message||"",
      lines:[],
      wins:[]
    });
  }
  const g=messageGroups.get(key);
  String(x.winningLine||"").split(/\r?\n/).forEach(line=>{
    const t=line.trim();
    if(t&&!g.lines.includes(t))g.lines.push(t);
  });
  g.wins.push(x);
});

let cardsHtml="";

[...messageGroups.values()].sort((a,b)=>{
  const na=Number(a.number), nb=Number(b.number);
  if(Number.isFinite(na)&&Number.isFinite(nb))return na-nb;
  return String(a.number).localeCompare(String(b.number),undefined,{numeric:true});
}).forEach(g=>{
  const messageHtml=String(g.message).split(/\r?\n/).map(line=>{
    const green=g.lines.includes(line.trim())&&line.trim()!=="";
    return '<div style="padding:3px 5px;'+
      (green?'background:#d8f7df;color:#08752b;font-weight:bold;border-radius:4px;':'color:#222;')+
      '">'+(pkWinEscape(line)||"&nbsp;")+'</div>';
  }).join("");

  const detailsHtml=g.wins.map(x=>
    '<div style="margin-top:5px;padding:6px;border-radius:6px;background:'+
    (x.side==="OPEN"?'#e4f5e8':'#fde9e7')+';color:#111">'+
    '<b>'+(x.side==="OPEN"?'🔵 OPEN':'🔴 CLOSE')+'</b> | '+
    pkWinEscape(x.market)+' | '+pkWinEscape(x.kind)+' | '+
    pkWinEscape(x.bet)+' — <b>'+pkWinEscape(x.points)+
    ' पॉइंट</b> = <b style="color:#c00000">'+money(x.amount)+'</b></div>'
  ).join("");

  cardsHtml+='<div style="border:1px solid #ccc;border-radius:9px;padding:10px;margin:10px 0;background:#fff;color:#222">'+
    '<div style="font-weight:bold;margin-bottom:7px">📩 WhatsApp मेसेज क्रमांक: '+
    pkWinEscape(g.number)+'</div>'+
    '<div style="white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6">'+
    messageHtml+'</div>'+
    '<div style="border-top:1px solid #ddd;margin-top:8px;padding-top:7px">'+
    detailsHtml+'</div></div>';
});


const total=clean.reduce((sum,x)=>sum+Number(x.amount||0),0);
   const openTotal=clean.filter(x=>x.side==="OPEN").reduce((sum,x)=>sum+Number(x.amount||0),0);
   const closeTotal=clean.filter(x=>x.side==="CLOSE").reduce((sum,x)=>sum+Number(x.amount||0),0);

   modal.innerHTML='<div style="background:#f8fafc;color:#222;max-width:650px;margin:12px auto;padding:14px;border-radius:12px;max-height:94vh;overflow:auto">'+
    '<div style="display:flex;justify-content:space-between;align-items:center"><b>🏆 WINNING MESSAGES</b>'+closeButton+'</div>'+
    '<div style="margin:10px 0;padding:10px;background:#e8f5e9;border-radius:8px;font-weight:bold">एकूण विनिंग: '+money(total)+'</div>'+
    '<div style="padding:8px;background:#eef5ff;border-radius:7px;margin-bottom:8px"><b>🟢 OPEN:</b> '+money(openTotal)+'<br><b>🔴 CLOSE:</b> '+money(closeTotal)+'</div>'+
    '<div style="font-size:12px;color:#08752b;margin-bottom:8px">हिरव्या रंगातील ओळी विनिंग झालेल्या आहेत.</div>'+
    summaryHtml+cardsHtml+'</div>';
  }

  modal.style.display="block";
 }catch(e){
  console.error("Winning review error:",e);
  alert("WINNING दाखवताना त्रुटी आली: "+e.message);
 }
}


function pkGetExternalPaymentTotals(date){
 const totals={onlineReceived:0,onlinePaid:0,cashReceived:0,cashPaid:0,total:0};
 const phone=String(customerPhone||"").replace(/\D/g,"").slice(-10);
 if(!phone || !date) return totals;
 try{
  const list=JSON.parse(localStorage.getItem("pkTransactions")||"[]");
  if(!Array.isArray(list)) return totals;
  list.forEach(x=>{
   const txnPhone=String(x.customerPhone||"").replace(/\D/g,"").slice(-10);
   if(txnPhone!==phone || x.date!==date) return;
   const amount=Number(x.amount)||0;
   if(amount<=0) return;
   if(x.type==="in" && x.method==="online") totals.onlineReceived+=amount;
   else if(x.type==="out" && x.method==="online") totals.onlinePaid+=amount;
   else if(x.type==="in" && x.method==="cash") totals.cashReceived+=amount;
   else if(x.type==="out" && x.method==="cash") totals.cashPaid+=amount;
  });
  totals.total=totals.onlineReceived+totals.onlinePaid+totals.cashReceived+totals.cashPaid;
 }catch(e){console.warn("External payment read failed:",e);}
 return totals;
}

async function previewPopup(){
 const date=picker.value||new Date().toISOString().slice(0,10);
 const dateLabel=document.getElementById("dateText").textContent;
 const businessTotal=pkUpdateBusinessTotal();
 const win=await pkCalculateWinning(date);
 const totalWinning=win.totals.Open+win.totals.Close;
 const data=pkGetSettlement(date);

 const previousReceivable=Number(data.previousReceivable ?? (data.previousType==="receivable"?data.previousAmount:0))||0;
 const previousCredit=Number(data.previousCredit ?? (data.previousType==="credit"?data.previousAmount:0))||0;

 const externalPayments=pkGetExternalPaymentTotals(date);
 const onlineReceived=(Number(data.onlineReceived)||0)+externalPayments.onlineReceived;
 const onlinePaid=(Number(data.onlinePaid)||0)+externalPayments.onlinePaid;
 const cashReceived=(Number(data.cashReceived)||0)+externalPayments.cashReceived;
 const cashPaid=(Number(data.cashPaid)||0)+externalPayments.cashPaid;

 const calculatedBalance=previousReceivable-previousCredit+
  Number(businessTotal||0)-Number(totalWinning||0)-
  onlineReceived-cashReceived+onlinePaid+cashPaid;

 const balance=calculatedBalance;

 const amount=n=>Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:2});
 const rows=[];

 rows.push("   ➦ *पूर्ण बेपार* ⟹\t\t"+amount(businessTotal)+"\t☚");

 if(previousReceivable>0)
  rows.push("   ❖ मागील बाकी होते ⟹\t\t"+amount(previousReceivable)+"\t☚");

 if(previousCredit>0)
  rows.push("   ❖ मागील शिल्लक होते ⟹\t\t"+amount(previousCredit)+"\t☚");

 if(onlineReceived>0)
  rows.push("   ❖ फोन पे मिळाले  ⟹\t\t"+amount(onlineReceived)+"\t☚");

 if(onlinePaid>0)
  rows.push("   ❖ फोन पे केले ⟹\t\t"+amount(onlinePaid)+"\t☚");

 if(cashReceived>0)
  rows.push("   ❖ नगद रक्कम मिळाले ⟹\t\t"+amount(cashReceived)+"\t☚");

 if(cashPaid>0)
  rows.push("   ❖ नगद रक्कम दिले ⟹\t\t"+amount(cashPaid)+"\t☚");

 if(totalWinning>0)
  rows.push("   ❖ आपली विनींग ⟹\t\t"+amount(totalWinning)+"\t☚");

 if(balance>0)
  rows.push("   ➥ _*आज मला घेणे*_ ⟹\t\t"+amount(balance)+"\t☚");
 else if(balance<0)
  rows.push("   ➥ _*आज शिल्लक आहे*_ ⟹\t\t-"+amount(Math.abs(balance))+"\t☚");

 const lines=[
  "⊶───────⊱◈◈◈⊰──────⊶\t\t",
  "        📖 ◦•●◉✿ *हिशोब* ✿◉●•◦ 📖\t\t",
  "┎───────⊱◈◈◈⊰───────┒",
  "     📅 तारीख          : "+dateLabel,
  " |───────⊱◈◈◈⊰────────|",
  ...rows,
  "┖────────⊱◈◈◈⊰──────┚",
  "     🙏🏻🙏🏻 🌹 *धन्यवाद* 🌹🙏🏻🙏🏻",
  "⊶───────⊱◈◈◈⊰──────⊶"
 ];

 window.pkCurrentHishobMessage=lines.join("\n");

 const summary=document.getElementById("summary");
 summary.style.whiteSpace="pre-wrap";
 summary.style.lineHeight="1.8";
 summary.textContent=window.pkCurrentHishobMessage;

 document.getElementById("previewModal").style.display="flex";
}


// CUSTOMER MANAGER
let hishobCustomers = JSON.parse(localStorage.getItem("customerHishobCustomers_"+customerId) || "[]");
let hishobEditingCustomer = -1;
let hishobMarketResults = {};

function saveHishobCustomer(){
 const name=document.getElementById("newCustomerName").value.trim();
 const phone=document.getElementById("newCustomerPhone").value.replace(/\D/g,"");
 if(!name){alert("ग्राहकाचे नाव टाका.");return;}
 if(!/^[6-9]\d{9}$/.test(phone)){alert("योग्य 10 अंकी मोबाईल नंबर टाका.");return;}
 if(hishobEditingCustomer>=0){
   hishobCustomers[hishobEditingCustomer]={name,phone};
   hishobEditingCustomer=-1;
 }else{
   if(hishobCustomers.some(c=>c.phone===phone)){alert("हा नंबर आधीच नोंदवला आहे.");return;}
   hishobCustomers.push({name,phone});
 }
 localStorage.setItem("customerHishobCustomers_"+customerId,JSON.stringify(hishobCustomers));
 document.getElementById("newCustomerName").value="";
 document.getElementById("newCustomerPhone").value="";
 renderHishobCustomers();
}
function renderHishobCustomers(){
 const box=document.getElementById("hishobCustomerList");
 if(!hishobCustomers.length){box.innerHTML='<p class="customer-small">अजून ग्राहक जोडलेले नाहीत.</p>';return;}
 box.innerHTML=hishobCustomers.map((c,i)=>`
 <div class="customer-list-row">
  <span>${escapeHtml(c.name)}</span><span>${escapeHtml(c.phone)}</span>
  <span><button onclick="editHishobCustomer(${i})">EDIT</button><button onclick="deleteHishobCustomer(${i})">DEL</button></span>
 </div>`).join("");
}
function editHishobCustomer(i){
 hishobEditingCustomer=i;
 document.getElementById("newCustomerName").value=hishobCustomers[i].name;
 document.getElementById("newCustomerPhone").value=hishobCustomers[i].phone;
 document.getElementById("newCustomerName").scrollIntoView({behavior:"smooth",block:"center"});
}
function deleteHishobCustomer(i){
 if(!confirm("हा ग्राहक Delete करायचा आहे का?"))return;
 hishobCustomers.splice(i,1);
 localStorage.setItem("customerHishobCustomers_"+customerId,JSON.stringify(hishobCustomers));
 renderHishobCustomers();
}
function hishobToday(){
 const d=new Date();
 return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
function renderHishobMarketRows(){
 const box=document.getElementById("hishobMarketRows");
 if(typeof marketAliases==="undefined"){box.textContent="मार्केट यादी लोड होत आहे...";return;}
 box.innerHTML=marketAliases.map((m,i)=>`
 <div class="market-send-row">
  <span>${escapeHtml(m[0])}</span>
  <strong id="hishobResult${i}">${escapeHtml(hishobMarketResults[m[0]]||"—")}</strong>
  <button class="gold-btn" onclick="openHishobMarketSend(${i})">SEND RESULT</button>
 </div>`).join("");
}
async function loadAllMarketResults(){
 if(typeof marketAliases==="undefined")return;
 const date=(typeof picker!=="undefined" && picker.value)?picker.value:hishobToday();
 const box=document.getElementById("hishobMarketRows");
 box.innerHTML=marketAliases.map((m,i)=>`
 <div class="market-send-row"><span>${escapeHtml(m[0])}</span><strong id="hishobResult${i}">Loading...</strong><button class="gold-btn" onclick="openHishobMarketSend(${i})">SEND RESULT</button></div>`).join("");
 for(let i=0;i<marketAliases.length;i++){
   const market=marketAliases[i][0];
   try{
     const key=date+"|"+market;
     const saved=(typeof savedResults!=="undefined")?savedResults[key]:null;
     let result=(saved && saved.value)?saved.value:"";
     if(!result){
       result=await getStoredMarketResult(date,market);
     }
     hishobMarketResults[market]=result||"—";
   }catch(e){hishobMarketResults[market]="—";}
   const cell=document.getElementById("hishobResult"+i);
   if(cell)cell.textContent=hishobMarketResults[market];
 }
}
function openHishobMarketSend(i){
 const market=marketAliases[i][0];
 const result=hishobMarketResults[market];
 if(!result || result==="—" || result==="Loading..."){
   alert("या मार्केटचा रिजल्ट उपलब्ध नाही. आधी REFRESH ALL RESULTS करा.");
   return;
 }
 if(!hishobCustomers.length){alert("आधी ग्राहकाचे नाव आणि मोबाईल नंबर जोडा.");return;}
 const msg=`🎭 *PROFIT KING* 🎭

*${market.toUpperCase()}*

*${result}*

⊶───●⊱◈◈◈⊰●───⊶
<●> ☺️ ☺️ ☺️ ☺️ <●>
⊶───●⊱◈◈◈⊰●───⊶`;
 document.getElementById("hishobSendDetails").innerHTML=
 `<p><b>${escapeHtml(market)}</b> — ${escapeHtml(result)}</p>
 <p class="customer-small">प्रत्येक ग्राहकासाठी WhatsApp उघडेल. मेसेज पाठवण्यासाठी WhatsApp मधील SEND दाबा.</p>`+
 hishobCustomers.map(c=>`<div class="customer-list-row"><span>${escapeHtml(c.name)}</span><span>${escapeHtml(c.phone)}</span><button class="gold-btn" onclick="window.open('https://wa.me/91${c.phone}?text='+encodeURIComponent(${JSON.stringify(msg)}),'_blank')">WHATSAPP</button></div>`).join("");
 document.getElementById("hishobSendModal").style.display="flex";
}

async function sendWhatsApp(){
 const msg=window.pkCurrentHishobMessage||document.getElementById("summary").textContent;
 const date=picker.value||new Date().toISOString().slice(0,10);

 // Open WhatsApp immediately from the button click.
 window.open("https://wa.me/91"+customerPhone+"?text="+encodeURIComponent(msg),"_blank");

 try{
  const data=pkGetSettlement(date);
  const previousChanged=Number(data.previousBalanceUpdatedAt||0)>Number(data.closingBalanceAt||0);
  if(previousChanged || (!data.closingBalanceManual && (!data.hishobSent || !Number.isFinite(Number(data.closingBalance)) || pkGetExternalPaymentTotals(date).total>0))){
   const ids=Array.isArray(pkCurrentBatchIds)?pkCurrentBatchIds:[];
   const batch=pkTransactions.filter(x=>ids.includes(x.id)&&x.date===date);
   const businessTotal=batch.reduce((sum,x)=>sum+pkTransactionBusiness(x),0);
   const win=await pkCalculateWinning(date,batch);
   const winning=Number(win.totals.Open||0)+Number(win.totals.Close||0);
   const receivable=Number(data.previousReceivable ?? (data.previousType==="receivable"?data.previousAmount:0))||0;
   const credit=Number(data.previousCredit ?? (data.previousType==="credit"?data.previousAmount:0))||0;
   const externalPayments=pkGetExternalPaymentTotals(date);
   const onlineReceived=(Number(data.onlineReceived)||0)+externalPayments.onlineReceived;
   const onlinePaid=(Number(data.onlinePaid)||0)+externalPayments.onlinePaid;
   const cashReceived=(Number(data.cashReceived)||0)+externalPayments.cashReceived;
   const cashPaid=(Number(data.cashPaid)||0)+externalPayments.cashPaid;

   data.closingBalance=receivable-credit+businessTotal-winning
     -onlineReceived-cashReceived+onlinePaid+cashPaid;
   data.closingBalanceAt=Date.now();
  }

  data.card3DisplayZero=false;
  data.hishobSent=true;
  data.hishobSentAt=Date.now();
  pkSaveSettlement(date,data);
  pkUpdateBusinessTotal();
 }catch(e){
  console.error("Settlement finalization failed:",e);
  alert("अंतिम बाकी सेव्ह करताना त्रुटी आली. हिशोब तपासा.");
 }
}

function getCurrentCustomerWhatsAppGroup(){
 try{
  const phone=String(customerPhone||"").replace(/\D/g,"").slice(-10);
  const customers=JSON.parse(localStorage.getItem("pkCustomers")||"[]");
  if(!phone||!Array.isArray(customers))return null;
  return customers.find(c=>String(c.phone||"").replace(/\D/g,"").slice(-10)===phone)||null;
 }catch(e){
  console.error("Customer group lookup failed:",e);
  return null;
 }
}

function sendWhatsAppGroup(){
 const customer=getCurrentCustomerWhatsAppGroup();
 const link=String(customer?.whatsappGroupLink||"").trim();

 if(!link || !/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9_-]+(?:[/?#].*)?$/i.test(link)){
  alert("या ग्राहकाची योग्य WhatsApp Group Link सेव्ह केलेली नाही.");
  return;
 }

 const msg=String(
  window.pkCurrentHishobMessage ||
  document.getElementById("summary")?.textContent ||
  ""
 ).trim();

 if(!msg){
  alert("हिशोबाचा मेसेज तयार झालेला नाही.");
  return;
 }

 window.open(link,"_blank");

 function fallbackCopy(){
  const area=document.createElement("textarea");
  area.value=msg;
  area.style.position="fixed";
  area.style.opacity="0";
  document.body.appendChild(area);
  area.select();
  let copied=false;
  try{ copied=document.execCommand("copy"); }catch(e){}
  area.remove();

  if(copied){
   alert("हिशोब कॉपी झाला आहे. WhatsApp ग्रुपमध्ये Paste करा आणि SEND दाबा.");
  }else{
   alert("मेसेज कॉपी झाला नाही. कृपया पुन्हा प्रयत्न करा.");
  }
 }

 if(navigator.clipboard && navigator.clipboard.writeText){
  navigator.clipboard.writeText(msg)
   .then(()=>{
    alert("हिशोब कॉपी झाला आहे. WhatsApp ग्रुपमध्ये Paste करा आणि SEND दाबा.");
   })
   .catch(fallbackCopy);
 }else{
  fallbackCopy();
 }
}

document.addEventListener("DOMContentLoaded",()=>{
 const input=document.getElementById("whatsappGroupName");
 const customer=getCurrentCustomerWhatsAppGroup();
 if(input){
  input.value=customer?.whatsappGroupName||"";
  input.readOnly=true;
 }
});

let savedRules = JSON.parse(localStorage.getItem("customerHishobRules") || "[]");
let editingRuleIndex = -1;

function openRuleManager(){
 editingRuleIndex = -1;
 document.getElementById("ruleName").value = "";
 document.getElementById("ruleType").value = "fixed";
 document.getElementById("rulePoints").value = "";
 document.getElementById("ruleAmount").value = "";
 document.getElementById("ruleFormula").value = "";
 changeRuleType();
 document.getElementById("ruleModal").style.display = "flex";
}

function changeRuleType(){
 const type = document.getElementById("ruleType").value;
 document.getElementById("fixedFields").style.display = type === "fixed" ? "block" : "none";
 document.getElementById("formulaFields").style.display = type === "formula" ? "block" : "none";
}

function saveRule(){
 const name = document.getElementById("ruleName").value.trim();
 const type = document.getElementById("ruleType").value;
 if(!name){alert("नियमाचे नाव लिहा.");return;}

 let rule = {name, type, enabled:true, updatedAt:new Date().toISOString()};

 if(type === "fixed"){
  const points = Number(document.getElementById("rulePoints").value);
  const amount = Number(document.getElementById("ruleAmount").value);
  if(!points || !amount || points < 0 || amount < 0){
   alert("Points आणि रक्कम योग्य लिहा.");return;
  }
  rule.points = points;
  rule.amount = amount;
 }else{
  const formula = document.getElementById("ruleFormula").value.trim();
  if(!formula || !/^[0-9points+\-*/().\s]+$/i.test(formula) || !/points/i.test(formula)){
   alert("Formula मध्ये फक्त points, अंक आणि + - * / ( ) वापरा.");return;
  }
  rule.formula = formula;
 }

 if(editingRuleIndex >= 0){
  rule.enabled = savedRules[editingRuleIndex].enabled;
  savedRules[editingRuleIndex] = rule;
 }else{
  savedRules.push(rule);
 }

 localStorage.setItem("customerHishobRules",JSON.stringify(savedRules));
 closeModal("ruleModal");
 renderRules();
 alert("नियम सेव्ह झाला.");
}

function renderRules(){
 const box = document.getElementById("ruleList");
 if(!savedRules.length){
  box.textContent = "अजून कोणतेही नियम सेव्ह केलेले नाहीत.";
  return;
 }
 box.innerHTML = savedRules.map((r,i)=>`
  <div class="messagebox">
   <b>${escapeHtml(r.name)}</b>
   <div class="muted">${r.type === "fixed" ? "Fixed Rate: "+r.points+" Points = ₹"+r.amount : "Formula: "+escapeHtml(r.formula)}</div>
   <div class="muted">${r.enabled ? "Enabled" : "Disabled"}</div>
   <div class="modalbuttons">
    <button onclick="editRule(${i})">EDIT</button>
    <button class="gray" onclick="toggleRule(${i})">${r.enabled ? "DISABLE" : "ENABLE"}</button>
    <button class="gray" onclick="deleteRule(${i})">DELETE</button>
   </div>
  </div>`).join("");
}

function editRule(i){
 const r = savedRules[i];
 editingRuleIndex = i;
 document.getElementById("ruleName").value = r.name;
 document.getElementById("ruleType").value = r.type;
 document.getElementById("rulePoints").value = r.points || "";
 document.getElementById("ruleAmount").value = r.amount || "";
 document.getElementById("ruleFormula").value = r.formula || "";
 changeRuleType();
 document.getElementById("ruleModal").style.display = "flex";
}

function toggleRule(i){
 savedRules[i].enabled = !savedRules[i].enabled;
 localStorage.setItem("customerHishobRules",JSON.stringify(savedRules));
 renderRules();
}

function deleteRule(i){
 if(!confirm("हा नियम Delete करायचा आहे का?")) return;
 savedRules.splice(i,1);
 localStorage.setItem("customerHishobRules",JSON.stringify(savedRules));
 renderRules();
}


let marketTimings = JSON.parse(localStorage.getItem("customerHishobTimings") || "{}");

function openTimingSettings(){
 renderMarketTimings();
 document.getElementById("timingSettingsCard").style.display = "flex";
}


// Weekly market closure rules
const marketWeeklyClosures = {
 "Rajdhani Night": [6]
};

function isMarketOpenOnDate(marketName, date = new Date()){
 const closedDays = marketWeeklyClosures[marketName] || [];
 return !closedDays.includes(date.getDay());
}



function toggleTopMenu(force){
 const menu=document.getElementById("topMenu");
 menu.style.display = typeof force === "boolean" ? (force ? "block" : "none") : (menu.style.display === "block" ? "none" : "block");
}

document.addEventListener("click", function(event){
 const menu = document.getElementById("topMenu");
 const button = document.getElementById("topMenuButton");
 if(menu && button && !menu.contains(event.target) && !button.contains(event.target)){
  toggleTopMenu(false);
 }
});
function openRuleManagerPanel(){
 toggleTopMenu(false);
 renderRules();
 document.getElementById("ruleManagerCard").style.display="flex";
}
function openWeeklyMarketPanel(){
 toggleTopMenu(false);
 renderWeeklyMarketStatus();
 document.getElementById("weeklyMarketCard").style.display="flex";
}
function renderWeeklyMarketStatus(){
 const today = new Date();
 const day = today.getDay();
 const dayNames = ["रविवार","सोमवार","मंगळवार","बुधवार","गुरुवार","शुक्रवार","शनिवार"];

 let closed = 0;
 let unknown = 0;

 const list = marketAliases.map(group=>{
  const name = group[0];
  const days = marketWeeklyClosures[name];

  if(days && days.includes(day)){
   closed++;
   return `<div class="messagebox"><b>${escapeHtml(name)}</b> <span style="color:#dc2626">CLOSED</span></div>`;
  }

  unknown++;
  return `<div class="messagebox"><b>${escapeHtml(name)}</b> <span style="color:#b7791f">NOT VERIFIED</span></div>`;
 }).join("");

 document.getElementById("weeklyMarketSummary").innerHTML =
  "आज: <b>"+dayNames[day]+"</b> | बंद: <b>"+closed+
  "</b> | स्थिती तपासायची बाकी: <b>"+unknown+"</b>";

 document.getElementById("weeklyMarketList").innerHTML = list;
}


// PK CUSTOMER RATE SETTINGS
const customerRateKey = "customerHishobRates_" + customerId;
const defaultCustomerRates = {
 single10: 90, jodi10: 900, panelSingle: 1200,
 panelDouble: 2400, panelTriple: 3600
};
let customerRates = Object.assign(
 {}, defaultCustomerRates,
 JSON.parse(localStorage.getItem(customerRateKey) || "{}")
);

function openRateSettings(){
 toggleTopMenu(false);
 renderRateSettings();
 document.getElementById("rateSettingsCard").style.display = "flex";
}

function formatRateAmount(value){
 return Number(value||0).toLocaleString("en-IN",{maximumFractionDigits:2});
}

function fillRateSelect(id, savedAmount, multiplier){
 const select=document.getElementById(id);
 select.innerHTML="";
 for(let i=0;i<=44;i++){
  const value=Number((9+i*0.25).toFixed(2));
  const option=document.createElement("option");
  option.value=String(value);
  option.textContent=value.toFixed(2).replace(/\.?0+$/,"");
  select.appendChild(option);
 }
 const selected=Number(((Number(savedAmount)||0)/multiplier).toFixed(2));
 select.value=String(selected>=9 && selected<=20 ? selected : 9);
}

function updateRatePreview(selectId, previewId, multiplier){
 const select=document.getElementById(selectId);
 const preview=document.getElementById(previewId);
 if(!select || !preview) return;
 const amount=Number(select.value)*multiplier;
 preview.textContent="10 पॉइंट = ₹"+formatRateAmount(amount);
}

function updatePanelPreview(){
 const single=Number(document.getElementById("ratePanelSingle").value)||0;
 document.getElementById("ratePanelDoublePreview").textContent=
  "₹"+formatRateAmount(single*2);
 document.getElementById("ratePanelTriplePreview").textContent=
  "₹"+formatRateAmount(single*3);
}

function renderRateSettings(){
 fillRateSelect("rateSingle10",customerRates.single10,10);
 fillRateSelect("rateJodi10",customerRates.jodi10,100);
 document.getElementById("ratePanelSingle").value=customerRates.panelSingle;
 updateRatePreview("rateSingle10","rateSingle10Preview",10);
 updateRatePreview("rateJodi10","rateJodi10Preview",100);
 updatePanelPreview();
 document.getElementById("ratePanelSingle").oninput=updatePanelPreview;
}

function saveRateSettings(){
 const singleRate=Number(document.getElementById("rateSingle10").value);
 const jodiRate=Number(document.getElementById("rateJodi10").value);
 const panelSingle=Number(document.getElementById("ratePanelSingle").value);

 if(!Number.isFinite(singleRate) || singleRate<9 || singleRate>20 ||
    !Number.isFinite(jodiRate) || jodiRate<9 || jodiRate>20 ||
    !Number.isFinite(panelSingle) || panelSingle<0){
  alert("कृपया योग्य रेट भरा."); return;
 }

 const updated={
  single10:singleRate*10,
  jodi10:jodiRate*100,
  panelSingle:panelSingle,
  panelDouble:panelSingle*2,
  panelTriple:panelSingle*3
 };

 customerRates=updated;
 localStorage.setItem(customerRateKey,JSON.stringify(customerRates));
 alert("रेट यशस्वीरीत्या सेव्ह झाले.");
 closeModal("rateSettingsCard");
}

// Business total refresh is called after transaction storage initializes.

function renderMarketTimings(){
 const box = document.getElementById("marketTimingList");
 const dayNames = ["रविवार","सोमवार","मंगळवार","बुधवार","गुरुवार","शुक्रवार","शनिवार"];

 function toInputTime(value){
  if(!value) return "";
  const m = value.match(/(\\d{1,2}):(\\d{2})\\s*(AM|PM)/i);
  if(!m) return "";
  let h = Number(m[1]) % 12;
  if(m[3].toUpperCase() === "PM") h += 12;
  return String(h).padStart(2,"0") + ":" + m[2];
 }

 box.innerHTML = marketAliases.map((group,i)=>{
  const name = group[0];
  const timing = marketTimings[name] || {};
  const schedule = officialMarketSchedule[name];
  const days = schedule ? schedule[2].map(d=>dayNames[d]).join("، ") : "दिवस उपलब्ध नाहीत";
  const openTime = timing.open || (schedule ? toInputTime(schedule[0]) : "");
  const closeTime = timing.close || (schedule ? toInputTime(schedule[1]) : "");

  return `
   <div class="messagebox">
    <b>${escapeHtml(name)}</b>
    <div class="muted" style="margin:5px 0">चालू दिवस: ${days}</div>
    <label>Open Time</label>
    <input class="field" type="time" id="marketOpen${i}" value="${openTime}">
    <label>Close Time</label>
    <input class="field" type="time" id="marketClose${i}" value="${closeTime}">
   </div>`;
 }).join("");
}

function saveMarketTimings(){
 marketAliases.forEach((group,i)=>{
  const name = group[0];
  const open = document.getElementById("marketOpen"+i).value;
  const close = document.getElementById("marketClose"+i).value;

  marketTimings[name] = {open,close};
 });

 localStorage.setItem("customerHishobTimings",JSON.stringify(marketTimings));
 alert("Market timings सेव्ह झाल्या.");
}

renderMarketTimings();

renderRules();
showResults();

// PK_TRANSACTION_STORAGE_V1
// प्रत्येक ग्राहकाचे व्यवहार स्वतंत्र सेव्ह
const pkTransactionKey="pkTransactions_"+customerId;
let pkTransactions=JSON.parse(localStorage.getItem(pkTransactionKey)||"[]");
let pkPendingUnknown=[];
// PROCESS मधील व्यवहार अंतिम CONFIRM होईपर्यंत फक्त तात्पुरते राहतात.
let pkStagedTransactions=[];
let pkPendingTransactions=[]; // DONE केलेले, अंतिम CONFIRM बाकी


function pkSaveTransactions(){
 localStorage.setItem(pkTransactionKey,JSON.stringify(pkTransactions));
}

// CUSTOMER MARKET LEARNING - separate storage
const pkMarketLearningKey="customerHishobMarketLearning_"+customerId;

function pkMarketLearningSignature(value){
 return String(value||"").replace(/\r/g,"").split(/\n/).map(line=>{
  line=line.replace(/^\s*\[\d{1,2}[\/-]\d{1,2}(?:[\/-]\d{2,4})?,\s*\d{1,2}:\d{2}\s*(?:am|pm)\]\s*[^:]+:\s*/i,"");
  return line.toLowerCase()
   .replace(/[^\p{L}\s]/gu," ")
   .replace(/\s+/g," ").trim();
 }).filter(Boolean).join(" ").trim();
}

function pkLoadMarketLearning(){
 try{
  const data=JSON.parse(localStorage.getItem(pkMarketLearningKey)||"[]");
  return Array.isArray(data)?data:[];
 }catch(e){return [];}
}

function pkSaveMarketLearning(x){
 if(!x || !x.learningCorrection) return;
 const original=String(x.originalMessage||"").trim();
 const signature=pkMarketLearningSignature(original);
 const market=String(x.market||"").trim();
 const type=String(x.type||"").trim();
 if(!original || !market || !["Open","Final / Close"].includes(type)) return;

 const rules=pkLoadMarketLearning();
 const existing=rules.findIndex(r=>
  (r.signature && r.signature===signature) ||
  (!r.signature && r.originalMessage===original)
 );
 const entry={
  originalMessage:original,
  signature:signature,
  market:market,
  type:type,
  updatedAt:new Date().toISOString()
 };
 if(existing>=0) rules[existing]=entry;
 else rules.push(entry);

 localStorage.setItem(pkMarketLearningKey,JSON.stringify(rules));
}


function pkCategory(message,type){
 const t=message.toLowerCase();
 if(/previous balance|मागील बाकी|मागील शिल्लक|जुनी बाकी/.test(t))
   return "Previous Balance";
 if(/phonepe|phone pe|फोन पे|cash|रोख|payment|पेमेंट|जमा|मिळाले/.test(t))
   return "Payment History";
 if(/family|फॅमिली|फॅमिली खाते/.test(t))
   return "Family";
 if(/\b(dpt|sp|dp|tp)\b|एसपी|डीपी|टीपी/.test(t))
   return "SP / DP / TP / DPT";
 if(/\bsingle\b|\bjodi\b|सिंगल|जोडी/.test(t))
   return "Single / Jodi";
 if(type==="Final / Close") return "Close Transactions";
 if(type==="Open") return "Open Transactions";
 return "Past Account History";
}

// BUSINESS AMOUNT PARSER V1
// Confirmed format: a bet number followed by a symbol and an amount.
// A later bet with an empty amount inherits the last valid amount.
// Text-only symbols and amounts without a bet number are ignored.

function pkParseBusiness(message){
 const bets=pkParseEditableBets(message);
 return {
  bets:bets,
  total:bets.reduce((sum,b)=>sum+(Number(b.amount)||0),0)
 };
}

const pkCurrentBatchKey="pkCurrentBatch_"+customerId;
let pkCurrentBatchState={ids:[],raw:[]};
try{
 const storedBatch=JSON.parse(localStorage.getItem(pkCurrentBatchKey)||"null");
 if(storedBatch && Array.isArray(storedBatch.ids) && Array.isArray(storedBatch.raw)){
  pkCurrentBatchState=storedBatch;
 }
}catch(e){}
let pkCurrentBatchIds=pkCurrentBatchState.ids;
let pkCurrentBatchRaw=pkCurrentBatchState.raw;
function pkSaveCurrentBatch(){
 try{
  localStorage.setItem(pkCurrentBatchKey,JSON.stringify({ids:pkCurrentBatchIds,raw:pkCurrentBatchRaw}));
 }catch(e){
  console.warn("Current hishob batch could not be persisted:",e);
 }
}

function pkTransactionBusiness(x){
 if(Array.isArray(x.parsedBets)) return x.parsedBets.reduce((a,b)=>a+(Number(b.amount)||0),0);
 return pkParseBusiness(x.message||"").total;
}
function pkUpdateBusinessTotal(){
 const saved=pkTransactions.filter(x=>pkCurrentBatchIds.includes(x.id)).reduce((sum,x)=>sum+pkTransactionBusiness(x),0);
 const staged=pkStagedTransactions.reduce((sum,x)=>sum+(x.bets||[]).reduce((a,b)=>a+(Number(b.amount)||0),0),0);
 const pending=pkPendingTransactions.reduce((sum,x)=>sum+(x.bets||[]).reduce((a,b)=>a+(Number(b.amount)||0),0),0);
 const total=saved+staged+pending;
 const el=document.getElementById("pkBusinessTotal");
 if(el) el.textContent="₹"+total.toLocaleString("en-IN");
 const reviewTotal=document.getElementById("pkReviewTotal");
 if(reviewTotal) reviewTotal.textContent="₹"+staged.toLocaleString("en-IN");
 if(typeof pkUpdateSettlementSummary==="function") pkUpdateSettlementSummary(total);
 return total;
}


function pkEditClosingBalance(){
 const date=picker.value||new Date().toISOString().slice(0,10);
 const data=pkGetSettlement(date);

 const old=document.getElementById("pkClosingEditModal");
 if(old)old.remove();

 const modal=document.createElement("div");
 modal.id="pkClosingEditModal";
 modal.style.cssText="position:fixed;inset:0;background:#0009;z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;";

 modal.innerHTML=`
  <div style="background:var(--card-bg,#fff);color:var(--text-color,#222);padding:18px;border-radius:14px;width:100%;max-width:360px">
   <h3 style="margin-top:0">EDIT CLOSING BALANCE</h3>

   <label>प्रकार निवडा</label>
   <select id="pkClosingType" style="display:block;width:100%;padding:12px;margin:10px 0;border:1px solid #999;border-radius:8px;background:#fff;color:#222;pointer-events:auto">
    <option value="receivable">बाकी — आज मला घेणे</option>
    <option value="credit">शिल्लक — आज शिल्लक आहे</option>
   </select>

   <label>रक्कम (₹)</label>
   <input id="pkClosingAmount" type="text" inputmode="decimal" autocomplete="off"
    style="display:block;width:100%;box-sizing:border-box;padding:12px;margin:10px 0;border:1px solid #999;border-radius:8px;background:#fff;color:#222;pointer-events:auto;user-select:text"
    placeholder="रक्कम टाका">

   <button class="green" id="pkClosingSave" style="width:100%;margin-top:10px">SAVE</button>
   <button id="pkClosingCancel" style="width:100%;margin-top:8px;padding:10px;background:#777;color:white;border:0;border-radius:8px">CANCEL</button>
  </div>`;

 document.body.appendChild(modal);

 document.getElementById("pkClosingType").value=
  Number(data.closingBalance)<0?"credit":"receivable";

 document.getElementById("pkClosingAmount").value=
  String(Math.abs(Number(data.closingBalance)||0));

 document.getElementById("pkClosingCancel").onclick=()=>modal.remove();

 document.getElementById("pkClosingSave").onclick=()=>{
  const type=document.getElementById("pkClosingType").value;
  const raw=document.getElementById("pkClosingAmount").value.trim().replace(/,/g,"");
  const amount=Number(raw);

  if(raw===""||!Number.isFinite(amount)||amount<0){
   alert("कृपया योग्य रक्कम टाका.");
   return;
  }

  data.closingBalance=type==="receivable"?amount:-amount;
  data.closingBalanceManual=true;
  data.closingBalanceAt=Date.now();

  pkSaveSettlement(date,data);
  modal.remove();
  pkUpdateBusinessTotal();
  alert(type==="receivable"?"बाकी सेव्ह झाली.":"शिल्लक सेव्ह झाली.");
 };
}

function pkShowTodayBalance(type){
 if(!["receivable","credit"].includes(type))return;

 const title=type==="receivable"?"मागील बाकी होते":"मागील शिल्लक होते";
 const box=document.getElementById("pkTodayBalanceInfo");
 const date=picker.value||new Date().toISOString().slice(0,10);
 const data=pkGetSettlement(date);
 const amount=type==="receivable"
  ?Number(data.previousReceivable ?? (data.previousType==="receivable"?data.previousAmount:0))||0
  :Number(data.previousCredit ?? (data.previousType==="credit"?data.previousAmount:0))||0;

 if(box)box.innerHTML=`
  <b>${title}</b>
  <label style="display:block;margin-top:12px">योग्य रक्कम (₹)</label>
  <input id="pkTodayBalanceAmount" type="number" min="0" step="0.01"
   value="${amount}" style="width:100%;box-sizing:border-box;padding:12px;margin-top:7px;border:1px solid #999;border-radius:8px">
  <button class="green" style="width:100%;margin-top:12px" onclick="pkSaveTodayBalance('${type}')">SAVE</button>`;
}

function pkSaveTodayBalance(type){
 const date=picker.value||new Date().toISOString().slice(0,10);
 const raw=(document.getElementById("pkTodayBalanceAmount")?.value||"").trim().replace(/,/g,"");
 const amount=Number(raw);

 if(!["receivable","credit"].includes(type)||raw===""||!Number.isFinite(amount)||amount<0){
  alert("कृपया योग्य रक्कम टाका.");
  return;
 }

 let items=pkGetPreviousBalanceHistory().filter(x=>!(x.date===date&&x.type===type));

 if(amount>0){
  items.push({
   id:"manual-"+type+"-"+date+"-"+Date.now(),
   date:date,
   type:type,
   amount:amount,
   createdAt:Date.now()
  });
 }

 pkSavePreviousBalanceHistory(items);
 pkSyncPreviousBalanceForDate(date);
 const savedData=pkGetSettlement(date);
 savedData.previousBalanceUpdatedAt=Date.now();
 pkSaveSettlement(date,savedData);

 const previousLabel=document.getElementById("pkPreviousBalanceLabel");
 const previousValue=document.getElementById("pkPreviousBalanceValue");
 const currentData=pkGetSettlement(date);
 const receivable=Number(currentData.previousReceivable)||0;
 const credit=Number(currentData.previousCredit)||0;

 if(receivable>0){
  if(previousLabel)previousLabel.textContent="मागील बाकी होते";
  if(previousValue)previousValue.textContent="₹"+receivable.toLocaleString("en-IN",{maximumFractionDigits:2});
 }else if(credit>0){
  if(previousLabel)previousLabel.textContent="मागील शिल्लक होते";
  if(previousValue)previousValue.textContent="₹"+credit.toLocaleString("en-IN",{maximumFractionDigits:2});
 }else{
  if(previousLabel)previousLabel.textContent="मागील बाकी / शिल्लक";
  if(previousValue)previousValue.textContent="₹0";
 }

 const title=type==="receivable"?"मागील बाकी होते":"मागील शिल्लक होते";
 const box=document.getElementById("pkTodayBalanceInfo");
 if(box)box.innerHTML="<b>"+title+"</b><div style='font-size:22px;margin-top:8px'>₹"+amount.toLocaleString("en-IN",{maximumFractionDigits:2})+"</div><p>रक्कम सेव्ह झाली.</p>";

 alert(title+" ची रक्कम सेव्ह झाली.");
}

async function pkUpdateSettlementSummary(businessTotal){
 try{
  const date=picker.value||new Date().toISOString().slice(0,10);
  const data=pkGetSettlement(date);
  if(data.card3DisplayZero===true){
   data.card3DisplayZero=false;
   pkSaveSettlement(date,data);
  }
  const win=await pkCalculateWinning(date);
  const winning=Number(win.totals.Open||0)+Number(win.totals.Close||0);

  const receivable=Number(data.previousReceivable ?? (data.previousType==="receivable"?data.previousAmount:0))||0;
  const credit=Number(data.previousCredit ?? (data.previousType==="credit"?data.previousAmount:0))||0;
  const externalPayments=pkGetExternalPaymentTotals(date);
  const onlineReceived=(Number(data.onlineReceived)||0)+externalPayments.onlineReceived;
  const onlinePaid=(Number(data.onlinePaid)||0)+externalPayments.onlinePaid;
  const cashReceived=(Number(data.cashReceived)||0)+externalPayments.cashReceived;
  const cashPaid=(Number(data.cashPaid)||0)+externalPayments.cashPaid;

  const calculatedBalance=receivable-credit+Number(businessTotal||0)-winning
    -onlineReceived-cashReceived+onlinePaid+cashPaid;
  const balance=data.card3DisplayZero ? 0 :
    data.closingBalanceManual && Number.isFinite(Number(data.closingBalance))
     ?Number(data.closingBalance)-onlineReceived-cashReceived+onlinePaid+cashPaid
     :calculatedBalance;

  const money=n=>"₹"+Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:2});

  const previousLabel=document.getElementById("pkPreviousBalanceLabel");
  const previousValue=document.getElementById("pkPreviousBalanceValue");
  if(receivable>0){
   if(previousLabel) previousLabel.textContent="मागील बाकी होते";
   if(previousValue) previousValue.textContent=money(receivable);
  }else if(credit>0){
   if(previousLabel) previousLabel.textContent="मागील शिल्लक होते";
   if(previousValue) previousValue.textContent=money(credit);
  }else{
   if(previousLabel) previousLabel.textContent="मागील बाकी / शिल्लक";
   if(previousValue) previousValue.textContent=money(0);
  }

  const finalized=!!data.hishobSent || !!data.closingBalanceManual;

  const balanceLabel=document.getElementById("pkBalanceLabel");
  const balanceValue=document.getElementById("pkBalanceValue");

  if(balance>0){
   if(balanceLabel) balanceLabel.textContent="आज मला घेणे";
   if(balanceValue) balanceValue.textContent=money(balance);
  }else if(balance<0){
   if(balanceLabel) balanceLabel.textContent="आज शिल्लक आहे";
   if(balanceValue) balanceValue.textContent=money(Math.abs(balance));
  }else{
   if(balanceLabel) balanceLabel.textContent="आज शिल्लक आहे";
   if(balanceValue) balanceValue.textContent=money(0);
  }

  const receivedValue=document.getElementById("pkReceivedValue");
  const cashLabel=document.getElementById("pkCashLabel");
  const cashValue=document.getElementById("pkCashValue");
  if(receivedValue) receivedValue.textContent=money(onlineReceived);
  if(cashLabel && cashValue){
   if(cashReceived>0 && cashPaid>0){
    cashLabel.textContent="नगद मिळाले / दिले";
    cashValue.textContent="मिळाले "+money(cashReceived)+" | दिले "+money(cashPaid);
   }else if(cashPaid>0){
    cashLabel.textContent="नगद दिले";
    cashValue.textContent=money(cashPaid);
   }else{
    cashLabel.textContent="नगद मिळाले";
    cashValue.textContent=money(cashReceived);
   }
  }

  const winningEl=document.getElementById("pkWinningTotal");
  if(winningEl) winningEl.textContent=money(winning);
 }catch(e){
  console.warn("Settlement summary update failed:",e);
 }
}

pkUpdateBusinessTotal();

function pkAddTransaction(message,market,manual=false,selectedType=""){
 const type=selectedType || detectMessageType(message,market);
 const category=pkCategory(message,type);
 const date=(document.getElementById("datePicker")||{}).value||new Date().toISOString().slice(0,10);
 const transaction={
   id:Date.now()+"_"+Math.random().toString(36).slice(2,8),
   date:date,
   market:market,
   type:type,
   category:category,
   message:message.trim(),
   manual:manual
 };
 pkTransactions.push(transaction);
 pkCurrentBatchIds.push(transaction.id);
 pkSaveTransactions();
 pkSaveCurrentBatch();
 pkUpdateBusinessTotal();
}

function pkSplitWhatsAppMessages(raw){
 const normalized=String(raw||"").replace(/\r\n/g,"\n").replace(/\r/g,"\n");
 const ts=/^\s*\[\d{1,2}\/\d{1,2}(?:\/\d{2,4})?,\s*\d{1,2}:\d{2}\s*(?:am|pm)\]/i;
 const lines=normalized.split("\n");
 if(!lines.some(x=>ts.test(x))) return [normalized.trim()].filter(Boolean);
 const out=[]; let current=[];
 lines.forEach(line=>{ if(ts.test(line)&&current.length){out.push(current.join("\n").trim());current=[];} if(line.trim()) current.push(line); });
 if(current.length) out.push(current.join("\n").trim());
 return out;
}
// 123=50 मध्ये 123 हा पूर्ण पॅनल क्रमांकच राहतो; तो अंकांमध्ये विभागला जात नाही.

function pkParseEditableBets(message){
 const bets=[];
 const lastAmounts={Single:null,Jodi:null,Pana:null,SP:null,DP:null,TP:null,DPT:null};
 const panels={Single:1,Jodi:1,Pana:1,SP:12,DP:9,TP:1,DPT:10};

 const lines=String(message||"").replace(/\r/g,"\n").split("\n");
 for(let originalLine of lines){
  let line=originalLine.trim();
  line=line.replace(/^\s*\[[^\]]+\]\s*/,"");
  if(!line || line.endsWith("..")) continue;


  // Combined SP + DP: calculate both independently.
  const combinedSPDP=/^(\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*(?:sp[\s=₹:.,;\-–\/|+_*#@]*dp|dp[\s=₹:.,;\-–\/|+_*#@]*sp)[\s=₹:.,;\-–\/|+_*#@]*(\d+)$/i.exec(line);
  if(combinedSPDP){
   const bet=combinedSPDP[1],unit=Number(combinedSPDP[2]);
   if(Number.isFinite(unit)&&unit>0){
    lastAmounts.SP=unit;
    lastAmounts.DP=unit;
    bets.push({bet:bet,kind:"SP",unitAmount:unit,panels:12,amount:unit*12});
    bets.push({bet:bet,kind:"DP",unitAmount:unit,panels:9,amount:unit*9});
   }
   continue;
  }

  // Combined SP + DPT: calculate both independently.
  const combined=/^(\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*(?:sp[\s=₹:.,;\-–\/|+_*#@]*dpt|dpt[\s=₹:.,;\-–\/|+_*#@]*sp)[\s=₹:.,;\-–\/|+_*#@]*(\d+)$/i.exec(line);
  if(combined){
   const bet=combined[1],unit=Number(combined[2]);
   if(Number.isFinite(unit)&&unit>0){
    lastAmounts.SP=unit;
    lastAmounts.DPT=unit;
    bets.push({bet:bet,kind:"SP",unitAmount:unit,panels:12,amount:unit*12});
    bets.push({bet:bet,kind:"DPT",unitAmount:unit,panels:10,amount:unit*10});
   }
   continue;
  }

  // Explicit panel type: DPT must be checked before DP.
  const typed=/^(\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*(dpt|sp|dp|tp)[\s=₹:.,;\-–\/|+_*#@]*(\d+)$/i.exec(line);
  if(typed){
   const bet=typed[1];
   const kind=typed[2].toUpperCase();
   const unit=Number(typed[3]);
   if(!Number.isFinite(unit)||unit<=0) continue;
   lastAmounts[kind]=unit;
   bets.push({
    bet:bet,kind:kind,unitAmount:unit,
    panels:panels[kind],amount:unit*panels[kind]
   });
   continue;
  }


  // Multiple numbers in one line share the ending amount.
  const multi=/^\s*[-,;|/]*(\d{1,3}(?:\s*[-,;|/]+\s*\d{1,3})+)\s*[-,;|/]*(?:=\s*|[,;|/]+\s*)(\d+)\s*₹?\s*$/i.exec(line);
  if(multi){
   const unit=Number(multi[2]);
   if(Number.isFinite(unit)&&unit>0){
    const nums=multi[1].split(/[-,;|/]+/).map(v=>v.trim()).filter(Boolean);
    for(const bet of nums){
     const kind=bet.length===1?"Single":bet.length===2?"Jodi":"Pana";
     lastAmounts[kind]=unit;
     bets.push({bet:bet,kind:kind,unitAmount:unit,panels:1,amount:unit});
    }
   }
   continue;
  }

  // Ordinary number=amount entries; ignore text headings and names.
  if(/[A-Za-z\u0900-\u097F]/.test(line)) continue;

  // Standalone number: inherit previous amount of the same bet type.
  if(/^\d{1,3}$/.test(line)){
   const bet=line;
   const kind=bet.length===1?"Single":bet.length===2?"Jodi":"Pana";
   const unit=lastAmounts[kind];
   if(unit!==null){
    bets.push({bet:bet,kind:kind,unitAmount:unit,panels:1,amount:unit});
   }
   continue;
  }
  // Standalone number: inherit previous amount of the same bet type.
  if(/^\d{1,3}$/.test(line)){
   const bet=line;
   const kind=bet.length===1?"Single":bet.length===2?"Jodi":"Pana";
   const unit=lastAmounts[kind];
   if(unit!==null){
    bets.push({bet:bet,kind:kind,unitAmount:unit,panels:1,amount:unit});
   }
   continue;
  }
  const re=/(\d{1,3})\s*([₹=.,;\-–\/|+_*#]+)\s*(\d*)/g;
  let m;
  while((m=re.exec(line))!==null){
   const bet=m[1];
   const kind=bet.length===1?"Single":bet.length===2?"Jodi":"Pana";
   let unit=null;

   if(m[3]){
    unit=Number(m[3]);
    if(Number.isFinite(unit)&&unit>0) lastAmounts[kind]=unit;
    else unit=null;
   }else{
    unit=lastAmounts[kind];
   }

   if(unit!==null){
    bets.push({
     bet:bet,kind:kind,unitAmount:unit,
     panels:1,amount:unit
    });
   }
  }
 }
 return bets;
}




function pkRenderColoredMessage(message){
    const lines=String(message||"").replace(/\r\n?/g,"\n").split("\n");
    let lastAmount=null;

    return '<div style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;line-height:1.65;padding:10px;border:1px solid #ddd;border-radius:8px;background:#fff">'
    + lines.map(original=>{
        const isWinning=/(winning|विनींग|विनिंग|जिंकले)/i.test(original);

        if(isWinning){
            return '<div style="color:#16803c;background:#e9f8ed;white-space:pre-wrap;overflow-wrap:anywhere;min-height:1em">'+
                (original===""?"&nbsp;":escapeHtml(original))+'</div>';
        }

        // Complete WhatsApp header line: date, time, customer and market.
        if(/^\s*\[[^\]]+\]\s*.+$/.test(original)){
            return '<div style="color:#1565c0;font-weight:600;white-space:pre-wrap;overflow-wrap:anywhere;min-height:1em">'+
                escapeHtml(original)+'</div>';
        }

        // Text headings remain black.
        if(/[A-Za-z\u0900-\u097F]/.test(original) || !original.trim()){
            return '<div style="color:#222;white-space:pre-wrap;overflow-wrap:anywhere;min-height:1em">'+
                (original===""?"&nbsp;":escapeHtml(original))+'</div>';
        }

        // Show inherited amount for entries such as 28= and 38=.
        const re=/(\d{1,3})(\s*[₹=.,;\-–\/|+_*#]+\s*)(\d*)/g;
        let html="", last=0, m;
        while((m=re.exec(original))!==null){
            html+=escapeHtml(original.slice(last,m.index));
            html+=escapeHtml(m[1]+m[2]);

            let amount=m[3];
            if(amount){
                const n=Number(amount);
                if(Number.isFinite(n)&&n>0) lastAmount=n;
            }else if(lastAmount!==null){
                amount=String(lastAmount);
                html+= '<span style="color:#d00000;font-weight:bold">'+escapeHtml(amount)+'</span>';
            }

            if(m[3]){
                html+='<span style="color:#d00000;font-weight:bold">'+escapeHtml(m[3])+'</span>';
            }
            last=re.lastIndex;
        }
        html+=escapeHtml(original.slice(last));

        return '<div style="color:#222;white-space:pre-wrap;overflow-wrap:anywhere;min-height:1em">'+
            (html||"&nbsp;")+'</div>';
    }).join("")+'</div>';
}

function pkAutoResizeReviewMessage(el){
    if(!el) return;
    el.style.height="auto";
    el.style.height=Math.max(el.scrollHeight,75)+"px";
}


function pkRenderEditableMessage(message){
    const lines=String(message||"").replace(/\r\n?/g,"\n").split("\n");
    const lastAmounts={Single:null,Jodi:null,Pana:null};

    return lines.map(line=>{
        const isWinning=/(winning|विनींग|विनिंग|जिंकले)/i.test(line);
        if(isWinning){
            return '<span style="color:#16803c;font-weight:bold">'+escapeHtml(line)+'</span>';
        }

        // Date/time/customer/market header stays visible in blue.
        if(/^\s*\[[^\]]+\]\s*.+$/.test(line)){
            return '<span style="color:#1565c0;font-weight:600">'+escapeHtml(line)+'</span>';
        }

        const combinedSPDPCalc=/^\s*(\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*(?:sp[\s=₹:.,;\-–\/|+_*#@]*dp|dp[\s=₹:.,;\-–\/|+_*#@]*sp)[\s=₹:.,;\-–\/|+_*#@]*(\d+)\s*$/i.exec(line);
        if(combinedSPDPCalc){
            const unit=Number(combinedSPDPCalc[2]);
            const sp=unit*12, dp=unit*9;
            return escapeHtml(line)+' <span data-pk-calc="1" contenteditable="false" style="color:#15803d;font-weight:bold">(SP: '+unit+' × 12 = '+sp+' + DP: '+unit+' × 9 = '+dp+' = '+(sp+dp)+')</span>';
        }

        const combinedCalc=/^\s*(\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*(?:sp[\s=₹:.,;\-–\/|+_*#@]*dpt|dpt[\s=₹:.,;\-–\/|+_*#@]*sp)[\s=₹:.,;\-–\/|+_*#@]*(\d+)\s*$/i.exec(line);
        if(combinedCalc){
            const unit=Number(combinedCalc[2]);
            const sp=unit*12, dpt=unit*10;
            return escapeHtml(line)+' <span data-pk-calc="1" contenteditable="false" style="color:#15803d;font-weight:bold">(SP: '+unit+' × 12 = '+sp+' + DPT: '+unit+' × 10 = '+dpt+' = '+(sp+dpt)+')</span>';
        }

        const typedCalc=/^(\s*\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*(dpt|sp|dp|tp)[\s=₹:.,;\-–\/|+_*#@]*(\d+)\s*$/i.exec(line);
        if(typedCalc){
            const kind=typedCalc[2].toUpperCase();
            const unit=Number(typedCalc[3]);
            const panels={SP:12,DP:9,TP:1,DPT:10}[kind];
            return escapeHtml(line)+' <span data-pk-calc="1" contenteditable="false" style="color:#15803d;font-weight:bold">('+unit+' × '+panels+' = '+(unit*panels)+')</span>';
        }


        // Display multiple numbers with one shared ending amount.
        const multiCalc=/^\s*[-,;|/]*(\d{1,3}(?:\s*[-,;|/]+\s*\d{1,3})+)\s*[-,;|/]*(?:=\s*|[,;|/]+\s*)(\d+)\s*₹?\s*$/i.exec(line);
        if(multiCalc){
            const nums=multiCalc[1].split(/[-,;|/]+/).map(v=>v.trim()).filter(Boolean);
            const unit=Number(multiCalc[2]);
            const total=nums.length*unit;
            return escapeHtml(multiCalc[1]+' = '+multiCalc[2])+
                ' <span data-pk-calc="1" contenteditable="false" style="color:#15803d;font-weight:bold">('+nums.length+' × '+unit+' = '+total+')</span>';
        }

        // Keep headings and ordinary text black.
        if(/[A-Za-z\u0900-\u097F]/.test(line) || !line.trim()){
            return escapeHtml(line)||"&nbsp;";
        }

        // Standalone number: show previous amount of the same type.
        if(/^\d{1,3}$/.test(line)){
            const betKind=line.length===1?"Single":line.length===2?"Jodi":"Pana";
            const inherited=lastAmounts[betKind];
            if(inherited!==null){
                return escapeHtml(line)+'<span data-pk-inherited="1" contenteditable="false" style="color:#d00000;font-weight:bold">='+escapeHtml(String(inherited))+'</span>';
            }
            return escapeHtml(line)||"&nbsp;";
        }

        const re=/(\d{1,3})(\s*[₹=.,;\-–\/|+_*#]+\s*)(\d*)/g;
        let html="", last=0, m;
        while((m=re.exec(line))!==null){
            html+=escapeHtml(line.slice(last,m.index));
            html+=escapeHtml(m[1]+m[2]);

            let amount=m[3];
            const betKind=m[1].length===1?"Single":m[1].length===2?"Jodi":"Pana";
            if(amount){
                const n=Number(amount);
                if(Number.isFinite(n)&&n>0) lastAmounts[betKind]=n;
            }else if(lastAmounts[betKind]!==null){
                amount=String(lastAmounts[betKind]);
                html+='<span style="color:#d00000;font-weight:bold">'+escapeHtml(amount)+'</span>';
            }

            if(m[3]){
                html+='<span style="color:#d00000;font-weight:bold">'+escapeHtml(m[3])+'</span>';
            }
            last=re.lastIndex;
        }
        html+=escapeHtml(line.slice(last));
        return html||"&nbsp;";
    }).join("<br>");
}


function pkEditableTextWithLineBreaks(root){
    let result = "";
    function walk(node){
        if(node.nodeType === 3){
            result += node.nodeValue || "";
            return;
        }
        if(node.nodeName === "BR"){
            result += "\n";
            return;
        }
        for(const child of node.childNodes) walk(child);
        if(node !== root && /^(DIV|P)$/.test(node.nodeName)){
            result += "\n";
        }
    }
    walk(root);
    return result.replace(/\r\n?/g,"\n").replace(/\n+$/,"");
}

function pkColorEditableMessage(el){
    if(!el) return;
    const clean=el.cloneNode(true);
    clean.querySelectorAll('[data-pk-calc="1"],[data-pk-inherited="1"]').forEach(n=>n.remove());
    const value=pkEditableTextWithLineBreaks(clean);
    el.innerHTML=pkRenderEditableMessage(value);
}
function pkRenderReview(){
 if(!pkStagedTransactions.length){
   alert("तपासण्यासाठी व्यवहार नाहीत.");
   return;
 }

 let modal=document.getElementById("pkReviewModal");
 if(!modal){
   modal=document.createElement("div");
   modal.id="pkReviewModal";
   modal.style.cssText="display:none;position:fixed;inset:0;background:rgba(0,0,0,.72);z-index:99999;overflow:auto;padding:10px;box-sizing:border-box";
   modal.innerHTML='<div style="background:#fff;color:#222;max-width:650px;margin:12px auto;padding:14px;border-radius:12px;max-height:94vh;overflow:hidden;display:flex;flex-direction:column"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>📋 मेसेज तपासणी</b><button type="button" onclick="pkCloseReviewPopup()">✕</button></div><div id="pkReviewMarketFixed" style="flex:0 0 auto;max-height:42vh;overflow-y:auto;border-bottom:2px solid #ddd;padding-bottom:8px"></div><div id="pkReviewPopupContent" style="flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain"></div></div>';
   document.body.appendChild(modal);
 }

 const box=document.getElementById("pkReviewPopupContent");
 const marketCard=document.getElementById("marketSelect")?.closest(".card");
 const fixedMarket=document.getElementById("pkReviewMarketFixed");
 if(marketCard && fixedMarket && !marketCard.dataset.pkReviewMarketMoved){
   const placeholder=document.createElement("div");
   placeholder.id="pkReviewMarketPlaceholder";
   placeholder.style.display="none";
   marketCard.parentNode.insertBefore(placeholder,marketCard);
   marketCard.dataset.pkReviewMarketMoved="1";
   fixedMarket.appendChild(marketCard);
 }

 const marketNames=Object.keys(officialMarketSchedule);
 let html="";

 pkStagedTransactions.forEach((x,i)=>{
   if(!x.originalMessage) x.originalMessage=x.message||"";
   if(!Array.isArray(x.bets)) x.bets=[];

   html+=`
   <div class="messagebox" style="margin-top:12px;padding:10px;border:1px solid #ddd;border-radius:9px">
     <b>मेसेज ${i+1}</b>

     <div style="margin-top:8px;font-weight:bold">अंक / मेसेज दुरुस्त करा</div>
     <div contenteditable="true" class="field"
       data-stage-message="${i}"
       oninput="pkUpdateStagedFromUI()"
       onblur="pkColorEditableMessage(this)"
       style="width:100%;box-sizing:border-box;min-height:75px;padding:10px;
       border:1px solid #bbb;border-radius:7px;background:#fff;color:#222;
       white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.65;
       font-size:14px;outline:none">${pkRenderEditableMessage(x.message||"")}</div>

     
     <div style="margin-top:8px;padding:7px;background:#f1f5f9;border-radius:6px">
       मेसेजची एकूण रक्कम: <b id="pkStageTotal${i}">₹${(x.bets||[]).reduce((a,b)=>a+(Number(b.amount)||0),0).toLocaleString("en-IN")}</b>
     </div>
     <div style="margin-top:10px;font-weight:bold">MARKET निवडा</div>
     <select class="field" data-stage-market="${i}"
       onchange="pkUpdateStagedFromUI()"
       style="width:100%;box-sizing:border-box">
       <option value="">-- MARKET निवडा --</option>
       ${marketNames.map(m=>`<option value="${escapeHtml(m)}" ${x.market===m?"selected":""}>${escapeHtml(m)}</option>`).join("")}
     </select>

     <div style="margin-top:12px;font-weight:bold">OPEN / CLOSE निवडा</div>
     <div style="display:flex;gap:22px;flex-wrap:wrap;margin-top:8px">
       <label style="display:flex;align-items:center;gap:6px">
         <input type="radio" name="pk-stage-type-${i}" data-stage-type="${i}" value="Open" ${x.type==="Open"?"checked":""} onchange="pkUpdateStagedFromUI()">
         OPEN
       </label>
       <label style="display:flex;align-items:center;gap:6px">
         <input type="radio" name="pk-stage-type-${i}" data-stage-type="${i}" value="Final / Close" ${x.type==="Final / Close"?"checked":""} onchange="pkUpdateStagedFromUI()">
         CLOSE
       </label>
     </div>
   </div>`;
 });

 box.innerHTML=html+
   '<div class="messagebox" style="margin-top:10px;padding:10px">पूर्ण बेपार: <b id="pkReviewTotal">₹0</b></div>'+
   '<div style="display:flex;gap:8px;margin-top:12px"><button type="button" class="green" style="flex:1;padding:12px" onclick="pkDoneReview()">DONE</button><button type="button" style="flex:1;padding:12px;background:#d6a400;color:#111;border:0;border-radius:7px;font-weight:bold" onclick="pkShowWinningReview()">🏆 WINNING</button></div>';

 modal.style.display="block";
    box.querySelectorAll("[data-stage-message]").forEach(pkAutoResizeReviewMessage);
 pkUpdateStagedFromUI();
}



function pkGuessBetKind(message){
 const t=String(message||"").toLowerCase();
 if(/\bdpt\b/.test(t))return "DPT";
 if(/\bsp\b|एसपी/.test(t))return "SP";
 if(/\bdp\b|डीपी/.test(t))return "DP";
 if(/\btp\b|टीपी/.test(t))return "TP";
 if(/\bsingle\b|सिंगल/.test(t))return "Single";
 if(/\bjodi\b|जोडी/.test(t))return "Jodi";
 return "Single";
}

function pkCloseReviewPopup(){const m=document.getElementById("pkReviewModal");if(m)m.style.display="none";}
function pkRenderPending(){
 const box=document.getElementById("pkReviewArea");if(!box)return;
 if(!pkPendingTransactions.length){box.innerHTML="";pkUpdateBusinessTotal();return;}
 box.innerHTML='<div class="messagebox"><b>DONE केलेले व्यवहार — अंतिम CONFIRM बाकी: '+pkPendingTransactions.length+'</b><div>पूर्ण बेपार: <b id="pkPendingTotal">₹0</b></div></div>'+
 pkPendingTransactions.map((x,i)=>'<div class="messagebox" style="margin-top:6px"><b>'+(i+1)+'. '+escapeHtml(x.market)+' — '+escapeHtml(x.type)+'</b><div>'+escapeHtml(x.message)+'</div><div>रक्कम: ₹'+x.bets.reduce((a,b)=>a+(Number(b.amount)||0),0).toLocaleString("en-IN")+'</div></div>').join("");
 const total=pkPendingTransactions.reduce((sum,x)=>sum+x.bets.reduce((a,b)=>a+(Number(b.amount)||0),0),0);
 const el=document.getElementById("pkPendingTotal");if(el)el.textContent="₹"+total.toLocaleString("en-IN");pkUpdateBusinessTotal();
}
function pkDoneReview(){
 pkUpdateStagedFromUI();
 if(!pkStagedTransactions.length){alert("आधी CHECK करा.");return;}
 const incomplete=pkStagedTransactions.filter(x=>!x.market||!x.type);
 if(incomplete.length){alert(incomplete.length+" मेसेजसाठी मार्केट आणि Open/Close निवडा.");return;}
 pkPendingTransactions=pkPendingTransactions.concat(pkStagedTransactions.map(x=>({...x,bets:x.bets.map(b=>({...b}))})));
 const count=pkStagedTransactions.length;pkStagedTransactions=[];pkCloseReviewPopup();pkRenderPending();
 document.getElementById("processStatus").textContent=count+" व्यवहार DONE झाले. अजून ग्राहक खात्यात सेव्ह नाहीत. अंतिम सेव्हसाठी CONFIRM दाबा.";
}



function pkUpdateReviewMessageStatus(i){
  const x=pkStagedTransactions[i];
  const el=document.querySelector(`[data-stage-message="${i}"]`);
  if(!x || !el) return;

  const unknown=!x.market || !x.type;
  const state=unknown?"unknown":"known";

  if(el.dataset.pkReviewColorState===state) return;

  const clean=el.cloneNode(true);
  clean.querySelectorAll('[data-pk-calc="1"],[data-pk-inherited="1"]').forEach(n=>n.remove());
  const value=pkEditableTextWithLineBreaks(clean);

  el.innerHTML=pkRenderEditableMessage(value);

  if(unknown){
    el.style.setProperty("color","#d00000","important");
    el.style.background="#fff0f0";
    el.style.borderColor="#dc2626";
    el.querySelectorAll("*").forEach(child=>{
      child.style.setProperty("color","#d00000","important");
      child.style.setProperty("background-color","transparent","important");
    });
  }else{
    el.style.removeProperty("color");
    el.style.background="";
    el.style.borderColor="";
  }

  el.dataset.pkReviewColorState=state;
}

function pkUpdateStagedFromUI(){
 pkStagedTransactions.forEach((x,i)=>{
   const message=document.querySelector(`[data-stage-message="${i}"]`);
   const market=document.querySelector(`[data-stage-market="${i}"]`);
   const selectedType=document.querySelector(`input[name="pk-stage-type-${i}"]:checked`);

   let currentMessage="";
   if(message){
     if(message.isContentEditable){
       const clean=message.cloneNode(true);
       clean.querySelectorAll('[data-pk-calc="1"],[data-pk-inherited="1"]').forEach(n=>n.remove());
       currentMessage=pkEditableTextWithLineBreaks(clean);
     }else{
       currentMessage=message.value;
     }
   }

        if(message && currentMessage!==x.message){
          x.message=currentMessage;
          const parsed=pkParseEditableBets(x.message);
          x.bets=parsed.map(b=>({
            bet:String(b.bet),
            amount:Number(b.amount)||0,
            kind:b.kind||pkGuessBetKind(x.message),
            unitAmount:Number(b.unitAmount)||0,
            panels:Number(b.panels)||1
          }));
        }
   if(market) x.market=market.value;
   if(selectedType) x.type=selectedType.value;
   x.learningCorrection =
      !!(market && market.value && selectedType &&
         ["Open","Final / Close"].includes(selectedType.value));
    pkUpdateReviewMessageStatus(i);
 });


 pkStagedTransactions.forEach((x,i)=>{
   const el=document.getElementById("pkStageTotal"+i);
   if(el){
     const total=(x.bets||[]).reduce((a,b)=>a+(Number(b.amount)||0),0);
     el.textContent="₹"+total.toLocaleString("en-IN");
   }
 const calcEl=document.getElementById("pkStageCalc"+i);
   if(calcEl){
     const calcBets=(x.bets||[]).filter(b=>
       ["SP","DP","TP","DPT"].includes(String(b.kind||"").toUpperCase()) &&
       Number(b.unitAmount)>0
     );
     calcEl.innerHTML=calcBets.length ? calcBets.map(b=>{
       const kind=String(b.kind).toUpperCase();
       const unit=Number(b.unitAmount);
       const panels=Number(b.panels)||({SP:12,DP:9,TP:1,DPT:10}[kind]||1);
       const amount=Number(b.amount)||unit*panels;
       return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 1px;font-size:13px;border-bottom:1px dashed #bbf7d0">
         <span style="color:#222;font-weight:600">${escapeHtml(String(b.bet))} = ${kind} ${unit}</span>
         <b style="color:#15803d;white-space:nowrap">${unit} × ${panels} = ${amount}</b>
       </div>`;
     }).join("") : '<span style="color:#64748b;font-size:12px">SP / DP / TP / DPT गणना</span>';
   }
 });
 
   

 pkUpdateBusinessTotal();
}


function processMessages(){
 const box=document.getElementById("messages");
 const raw=box.value.trim();
 if(!raw){
  alert("नवीन मेसेज पेस्ट करा.");
  return;
 }

 // MODIFY: DONE केलेले जुने व्यवहार पुन्हा EDIT साठी उघडा.
 if(pkPendingTransactions.length){
  const oldPending=pkPendingTransactions.map(x=>({
   ...x,
   bets:(x.bets||[]).map(b=>({...b}))
  }));
  pkStagedTransactions=oldPending.concat(pkStagedTransactions);
  pkPendingTransactions=[];
  pkRenderPending();
 }

 const allMessages=pkSplitWhatsAppMessages(raw);
 const savedInBatch=pkTransactions.filter(x=>pkCurrentBatchIds.includes(x.id));
 const existingMessages=new Set([
  ...pkStagedTransactions,
  ...pkPendingTransactions,
  ...savedInBatch
 ].map(x=>String(x.originalMessage||x.message||"").trim()).filter(Boolean));

 const seen=new Set(existingMessages);
 const newMessages=allMessages.filter(message=>{
  const key=String(message||"").trim();
  if(!key || seen.has(key)) return false;
  seen.add(key);
  return true;
 });

 if(!newMessages.length){
  alert("हे सर्व मेसेज आधीच तपासलेले किंवा सेव्ह केलेले आहेत. डुप्लिकेट जोडलेले नाहीत.");
  return;
 }

 const marketLearning=pkLoadMarketLearning();
 const added=newMessages.map(message=>{
  const detectedMarket=detectMarket(message);
  const detectedType=detectMessageType(message,detectedMarket);
  const messageSignature=pkMarketLearningSignature(message);
  const learned=marketLearning.find(r=>
   (r.signature && r.signature===messageSignature) ||
   (!r.signature && r.originalMessage===String(message||"").trim())
  );
  const useLearning=!!(learned && learned.market &&
   ["Open","Final / Close"].includes(learned.type));
  const market=useLearning?learned.market:detectedMarket;
  const type=useLearning?learned.type:detectedType;

  return {
   message:message,
   originalMessage:message,
   market:market||"",
   type:(type==="Open"||type==="Final / Close")?type:"",
   detectedMarket:detectedMarket||"",
   detectedType:(detectedType==="Open"||detectedType==="Final / Close")?detectedType:"",
   learningCorrection:false,
   manual:!market||!(type==="Open"||type==="Final / Close"),
   bets:pkParseEditableBets(message).map(b=>({
    bet:String(b.bet),
    amount:Number(b.amount)||0,
    kind:b.kind||pkGuessBetKind(message),
    unitAmount:Number(b.unitAmount)||0,
    panels:Number(b.panels)||1
   }))
  };
 });

 pkStagedTransactions=pkStagedTransactions.concat(added);
 pkPendingUnknown=pkStagedTransactions.filter(x=>!x.market||!x.type).map(x=>x.message);

 box.value="";
 const pasteButton=document.getElementById("pkPasteButton");
 if(pasteButton){
  pasteButton.textContent="PASTE";
  pasteButton.onclick=pasteWhatsAppText;
 }
 const checkButton=document.getElementById("pkCheckButton");
 if(checkButton) checkButton.textContent="MODIFY";

 pkRenderReview();
 document.getElementById("processStatus").textContent=
  added.length+" नवीन मेसेज जोडले. आधीचे व्यवहार सुरक्षित ठेवले आहेत. तपासून DONE दाबा.";
}
function confirmUnknown(){
 if(!pkPendingTransactions.length){alert("आधी CHECK करून popup मध्ये DONE दाबा.");return;}
 const incomplete=pkPendingTransactions.filter(x=>!x.market||!x.type);
 if(incomplete.length){alert(incomplete.length+" व्यवहार अपूर्ण आहेत. मार्केट आणि Open/Close तपासा.");return;}
 const date=(document.getElementById("datePicker")||{}).value||new Date().toISOString().slice(0,10);
 const raw=document.getElementById("messages").value.trim();
 if(raw&&!pkCurrentBatchRaw.includes(raw))pkCurrentBatchRaw.push(raw);
 pkPendingTransactions.forEach(x=>{
  const tx={id:Date.now()+"_"+Math.random().toString(36).slice(2,8),date,market:x.market,type:x.type,category:pkCategory(x.message,x.type),message:x.message,originalMessage:x.originalMessage||x.message,manual:!!x.manual,parsedBets:x.bets.map(b=>({bet:String(b.bet),amount:Number(b.amount)||0,kind:b.kind||pkGuessBetKind(x.message),unitAmount:Number(b.unitAmount)||Number(b.amount)||0,panels:Number(b.panels)||({SP:12,DP:9,TP:1,DPT:10}[b.kind]||1)}))};
  pkTransactions.push(tx);pkCurrentBatchIds.push(tx.id);
 });
 pkSaveTransactions();pkSaveCurrentBatch();
 pkPendingTransactions.forEach(x=>pkSaveMarketLearning(x));
 const saved=pkPendingTransactions.length;pkPendingTransactions=[];pkRenderPending();
 document.getElementById("processStatus").textContent=saved+" व्यवहार अंतिम CONFIRM नंतर ग्राहकाच्या खात्यात सेव्ह झाले.";
 pkUpdateBusinessTotal();alert(saved+" व्यवहार सेव्ह झाले.");
}
function openList(){
 document.getElementById("listItems").innerHTML=categories.map((c,i)=>{
   const count=c==="Past Account History"?pkTransactions.length:
     pkTransactions.filter(x=>x.category===c).length;
   return `<button class="menuitem" onclick="showCategory(${i})">
     ${i+1}. ${escapeHtml(c)} (${count})
   </button>`;
 }).join("");
 document.getElementById("listModal").style.display="flex";
}

// PK_SETTLEMENT_V2
function pkSettlementKey(){return "customerHishobSettlement_"+customerId;}
function pkGetAllSettlements(){
 try{return JSON.parse(localStorage.getItem(pkSettlementKey())||"{}");}
 catch(e){return {};}
}
function pkGetSettlement(date){
 const all=pkGetAllSettlements();
 const current={...(all[date]||{})};

 // Use separate totals from all history entries for this date.
 const historyItems=pkGetPreviousBalanceHistory().filter(x=>x.date===date && !x.inactive);
 if(historyItems.length){
  current.previousReceivable=historyItems
   .filter(x=>x.type==="receivable")
   .reduce((sum,x)=>sum+(Number(x.amount)||0),0);
  current.previousCredit=historyItems
   .filter(x=>x.type==="credit")
   .reduce((sum,x)=>sum+(Number(x.amount)||0),0);
  current.previousType="";
  current.previousAmount=0;
  return current;
 }

 // Keep already-saved separate totals, including intentional zero totals.
 if((Number(current.previousReceivable)||0)>0 ||
    (Number(current.previousCredit)||0)>0){
  return current;
 }

 // Support older explicitly entered previous balances.
 if(Number(current.previousAmount)>0 &&
    ["receivable","credit"].includes(current.previousType)){
  current.previousReceivable=current.previousType==="receivable"?Number(current.previousAmount):0;
  current.previousCredit=current.previousType==="credit"?Number(current.previousAmount):0;
  return current;
 }

 // Read previous balance saved from customer_list.html.
 const phone=String(customerPhone||"").replace(/\D/g,"");
 let listBalances={};
 try{
  listBalances=JSON.parse(localStorage.getItem("pkPreviousBalances")||"{}");
 }catch(e){
  listBalances={};
 }
 const listPrevious=listBalances[phone];
 if(listPrevious &&
    Number(listPrevious.amount)>0 &&
    ["receivable","credit"].includes(listPrevious.type)){
  current.previousType=listPrevious.type;
  current.previousAmount=Number(listPrevious.amount);
  current.previousReceivable=listPrevious.type==="receivable"?Number(listPrevious.amount):0;
  current.previousCredit=listPrevious.type==="credit"?Number(listPrevious.amount):0;
  current.previousFromDate=listPrevious.date||"";
  return current;
 }

 // Carry forward the latest earlier finalized balance.
 const earlierDates=Object.keys(all)
  .filter(d=>d<date && all[d] && (all[d].hishobSent || all[d].closingBalanceIsFinal || all[d].closingBalanceManual) &&
    Number.isFinite(Number(all[d].closingBalance)))
  .sort();

 if(earlierDates.length){
  const latest=all[earlierDates[earlierDates.length-1]];
  const closing=Number(latest.closingBalance)||0;
  current.previousType=closing>0?"receivable":closing<0?"credit":"";
  current.previousAmount=Math.abs(closing);
  current.previousReceivable=closing>0?closing:0;
  current.previousCredit=closing<0?Math.abs(closing):0;
  current.previousFromDate=earlierDates[earlierDates.length-1];
 }
 return current;
}
function pkSaveSettlement(date,data){
 const all=pkGetAllSettlements();
 all[date]=data;
 localStorage.setItem(pkSettlementKey(),JSON.stringify(all));
}

function pkOpenCard3Popup(){
 const date=picker.value||new Date().toISOString().slice(0,10);
 const data=pkGetSettlement(date);
 const value=document.getElementById("pkBalanceValue");
 const label=document.getElementById("pkBalanceLabel");
 const box=document.getElementById("detailContent");

 document.getElementById("detailTitle").textContent="कार्ड नंबर 3 — आजचा हिशोब";
 box.innerHTML=`
  <p>तारीख: ${escapeHtml(date)}</p>
  <div style="border:1px solid #ddd;border-radius:10px;padding:14px;margin-top:10px">
   <b>${escapeHtml(label?.textContent||"आज मला घेणे")}</b>
   <h2 style="margin:10px 0">${escapeHtml(value?.textContent||"₹0")}</h2>
   <button type="button" class="danger" style="width:100%;margin-top:10px"
    onclick="pkZeroCard3()">0 करा</button>
  </div>
  <p class="muted">याचा परिणाम फक्त कार्ड नंबर 3 वर होईल. कार्ड 4 आणि मागील बाकीचा इतिहास बदलणार नाही.</p>`;
 document.getElementById("detailModal").style.display="flex";
}

function pkZeroCard3(){
 const date=picker.value||new Date().toISOString().slice(0,10);
 if(!confirm("फक्त कार्ड नंबर 3 ची रक्कम 0 करायची आहे का?")) return;

 const data=pkGetSettlement(date);
 data.card3DisplayZero=true;
 pkSaveSettlement(date,data);

 const value=document.getElementById("pkBalanceValue");
 const label=document.getElementById("pkBalanceLabel");
 if(value) value.textContent="₹0";
 if(label) label.textContent="आज शिल्लक आहे";

 const box=document.getElementById("detailContent");
 if(box){
  const amount=box.querySelector("h2");
  const title=box.querySelector("b");
  if(amount) amount.textContent="₹0";
  if(title) title.textContent="आज शिल्लक आहे";
 }
 alert("कार्ड नंबर 3 ची रक्कम 0 झाली.");
}
let pkPreviousBalanceEditingId = "";

function pkPreviousBalanceHistoryKey(){
 return "pkPreviousBalanceHistory_"+customerId;
}
function pkGetPreviousBalanceHistory(){
 try{
  const value=JSON.parse(localStorage.getItem(pkPreviousBalanceHistoryKey())||"[]");
  return Array.isArray(value)?value:[];
 }catch(e){return [];}
}
function pkSavePreviousBalanceHistory(items){
 localStorage.setItem(pkPreviousBalanceHistoryKey(),JSON.stringify(items));
}





function pkEnsureCarryForwardForDate(date){
 const all=pkGetAllSettlements();
 const items=pkGetPreviousBalanceHistory();

 // आधीच्या दिवसाचा अंतिम Card 3 शोधा.
 const earlierDates=Object.keys(all)
  .filter(d=>d<date && all[d] &&
   (all[d].hishobSent ||
    all[d].closingBalanceIsFinal ||
    all[d].closingBalanceManual) &&
   all[d].closingBalance!==null &&
   all[d].closingBalance!==undefined &&
   all[d].closingBalance!=="" &&
   Number.isFinite(Number(all[d].closingBalance)))
  .sort();

 if(earlierDates.length){
  const sourceDate=earlierDates[earlierDates.length-1];
  const closing=Number(all[sourceDate].closingBalance)||0;

  if(closing!==0){
   const id="carryforward-"+sourceDate+"-"+date;
   let entry=items.find(x=>String(x.id)===id);

   if(!entry){
    items.push({
     id:id,date:date,
     type:closing>0?"receivable":"credit",
     amount:Math.abs(closing),
     createdAt:Date.now(),
     source:"carryforward",
     sourceDate:sourceDate
    });
   }else{
    entry.type=closing>0?"receivable":"credit";
    entry.amount=Math.abs(closing);
    entry.sourceDate=sourceDate;
   }

   pkSavePreviousBalanceHistory(items);
   pkSyncPreviousBalanceForDate(date);
   return;
  }
 }

 // अंतिम Card 3 शून्य/उपलब्ध नसल्यास मागील Card 4 शोधा.
 const previousDates=Object.keys(all)
  .filter(d=>d<date && all[d])
  .sort()
  .reverse();

 for(const d of previousDates){
  const data=all[d];
  let r=Number(data.previousReceivable ??
    (data.previousType==="receivable"?data.previousAmount:0))||0;
  let c=Number(data.previousCredit ??
    (data.previousType==="credit"?data.previousAmount:0))||0;

  const oldItems=items.filter(x=>x.date===d && x.type);
  if(oldItems.length){
   r=oldItems.filter(x=>x.type==="receivable")
    .reduce((a,x)=>a+(Number(x.amount)||0),0);
   c=oldItems.filter(x=>x.type==="credit")
    .reduce((a,x)=>a+(Number(x.amount)||0),0);
  }

  const net=r-c;
  if(net===0)continue;

  // जुनी तारीख History नसल्यास Settlement मधून पुनर्संचयित करा.
  if(!oldItems.length){
   items.push({
    id:"legacy-recovered-"+d,
    date:d,
    type:net>0?"receivable":"credit",
    amount:Math.abs(net),
    createdAt:Date.now(),
    source:"recovered"
   });
  }

  const id="previous-balance-forward-"+d+"-"+date;
  let entry=items.find(x=>String(x.id)===id);

  if(!entry){
   items.push({
    id:id,date:date,
    type:net>0?"receivable":"credit",
    amount:Math.abs(net),
    createdAt:Date.now(),
    source:"carryforward",
    sourceDate:d
   });
  }else{
   entry.type=net>0?"receivable":"credit";
   entry.amount=Math.abs(net);
   entry.sourceDate=d;
  }

  pkSavePreviousBalanceHistory(items);
  pkSyncPreviousBalanceForDate(date);
  return;
 }

 // मागील रक्कम उपलब्ध नसेल तर काहीही बदलू नका.
}

function pkSyncPreviousBalanceForDate(date){
 const items=pkGetPreviousBalanceHistory()
  .filter(x=>x.date===date && !x.inactive);

 const data=pkGetSettlement(date);

 // फक्त आजच्या सक्रिय History मधील रक्कम मोजा.
 const receivable=items
  .filter(x=>x.type==="receivable")
  .reduce((sum,x)=>sum+(Number(x.amount)||0),0);

 const credit=items
  .filter(x=>x.type==="credit")
  .reduce((sum,x)=>sum+(Number(x.amount)||0),0);

 // आज History उपलब्ध असल्यास ती वापरा.
 if(items.length){
  data.previousReceivable=receivable;
  data.previousCredit=credit;
  data.previousType="";
  data.previousAmount=0;
 }else{
  // आज History नसेल तर आधीची सेव्ह केलेली Card 4 रक्कम पुसू नका.
  const oldReceivable=Number(data.previousReceivable)||0;
  const oldCredit=Number(data.previousCredit)||0;

  if(oldReceivable===0 && oldCredit===0){
   const all=pkGetAllSettlements();
   const history=pkGetPreviousBalanceHistory();

   const dates=[...new Set(
    history.filter(x=>x.date<date && !x.inactive)
           .map(x=>x.date)
   )].sort().reverse();

   for(const d of dates){
    const oldItems=history.filter(x=>x.date===d && !x.inactive);
    const r=oldItems.filter(x=>x.type==="receivable")
     .reduce((a,x)=>a+(Number(x.amount)||0),0);
    const c=oldItems.filter(x=>x.type==="credit")
     .reduce((a,x)=>a+(Number(x.amount)||0),0);

    if(r>0 || c>0){
     const id="previous-balance-forward-"+d+"-"+date;
     let existing=history.find(x=>String(x.id)===id);

     if(!existing){
      history.push({
       id:id,
       date:date,
       type:r>0?"receivable":"credit",
       amount:r>0?r:c,
       createdAt:Date.now(),
       source:"carryforward",
       sourceDate:d,
       inactive:false
      });
     }else{
      existing.type=r>0?"receivable":"credit";
      existing.amount=r>0?r:c;
      existing.inactive=false;
     }

     pkSavePreviousBalanceHistory(history);
     data.previousReceivable=r;
     data.previousCredit=c;
     break;
    }
   }
  }
 }

 data.previousType="";
 data.previousAmount=0;
 pkSaveSettlement(date,data);
}

function pkRenderPreviousBalanceHistory(){
 const area=document.getElementById("pkPreviousHistory");
 if(!area)return;
 const items=pkGetPreviousBalanceHistory()
  .sort((a,b)=>(Number(b.createdAt)||0)-(Number(a.createdAt)||0));
 if(!items.length){
  area.innerHTML='<p class="muted">अजून व्यवहारांचा इतिहास उपलब्ध नाही.</p>';
  return;
 }
 area.innerHTML=items.map(x=>`
  <div style="border:1px solid #ddd;border-radius:10px;padding:10px;margin-top:9px">
   <b>${escapeHtml(x.date||"")}</b>
   <div>${x.type==="receivable"?"मागील बाकी होते":"मागील शिल्लक होते"} : ₹${(Number(x.amount)||0).toFixed(2)}</div>
   <div style="display:flex;gap:8px;margin-top:8px">
    <button class="green" onclick="pkEditPreviousBalance('${x.id}')">EDIT</button>
    <button class="danger" onclick="pkDeletePreviousBalance('${x.id}')">DELETE</button>
   </div>
  </div>`).join("");
}
function pkEditPreviousBalance(id){
 const item=pkGetPreviousBalanceHistory().find(x=>String(x.id)===String(id));
 if(!item)return;
 picker.value=item.date;
 pkPreviousBalanceEditingId=String(item.id);
 document.getElementById("pkPreviousType").value=item.type;
 document.getElementById("pkPreviousAmount").value=item.amount;
 const btn=document.getElementById("pkPreviousSaveButton");
 if(btn)btn.textContent="UPDATE PREVIOUS BALANCE";
 const cancel=document.getElementById("pkPreviousCancelButton");
 if(cancel)cancel.style.display="block";
 document.getElementById("detailTitle").textContent="Edit Previous Balance";
}
function pkCancelPreviousBalanceEdit(){
 pkPreviousBalanceEditingId="";
 showCategory(5);
}
function pkDeletePreviousBalance(id){
 if(!confirm("ही नोंद DELETE करायची आहे का?"))return;
 const items=pkGetPreviousBalanceHistory();
 const item=items.find(x=>String(x.id)===String(id));
 if(!item)return;
 const remaining=items.filter(x=>String(x.id)!==String(id));
 pkSavePreviousBalanceHistory(remaining);
 pkSyncPreviousBalanceForDate(item.date);
 pkUpdateBusinessTotal();
 pkRenderPreviousBalanceHistory();
 alert("नोंद DELETE झाली.");
}
function pkSavePreviousBalance(){
 const date=picker.value;
 const type=document.getElementById("pkPreviousType").value;
 const amount=Math.max(0,Number(document.getElementById("pkPreviousAmount").value)||0);
 let items=pkGetPreviousBalanceHistory();

 if(pkPreviousBalanceEditingId){
  const index=items.findIndex(x=>String(x.id)===pkPreviousBalanceEditingId);
  if(index>=0){
   if(amount>0){
    items[index].type=type;
    items[index].amount=amount;
    items[index].createdAt=Date.now();
   }else{
    items.splice(index,1);
   }
  }
  pkSavePreviousBalanceHistory(items);
  pkSyncPreviousBalanceForDate(date);
  pkPreviousBalanceEditingId="";
 }else if(amount>0){
  items.push({
   id:String(Date.now())+String(Math.floor(Math.random()*100000)),
   date:date,
   type:type,
   amount:amount,
   createdAt:Date.now()
  });
  pkSavePreviousBalanceHistory(items);
  pkSyncPreviousBalanceForDate(date);
 }else{
  const data=pkGetSettlement(date);
  data.previousType="";
  data.previousAmount=0;
  pkSaveSettlement(date,data);
 }
 pkUpdateBusinessTotal();
 alert("मागील बाकी सेव्ह झाली.");
 showCategory(5);
}
function pkSelectBalanceType(type){
 const area=document.getElementById("pkBalanceEntryArea");
 const label=document.getElementById("pkBalanceEntryLabel");
 const toggle=document.getElementById("pkBalanceTypeToggle");
 const options=document.getElementById("pkBalanceTypeOptions");
 if(!area||!label||!toggle||!options)return;
 document.getElementById("pkBalanceSelectedType").value=type;
 label.textContent=type==="receivable"?"कस्टमरकडे बाकी — रक्कम (₹)":"माझ्याकडे शिल्लक — रक्कम (₹)";
 toggle.textContent=type==="receivable"?"निवडले: कस्टमरकडे बाकी":"निवडले: माझ्याकडे शिल्लक";
 options.style.display="none";
 area.style.display="block";
 document.getElementById("pkBalanceEntryAmount").value="";
}

function pkEnsureBalanceHistoryForDate(date){
 let items=pkGetPreviousBalanceHistory();
 const currentItems=items.filter(x=>x.date===date);
 if(currentItems.length)return items;

 const old=pkGetSettlement(date);
 const receivable=Number(old.previousReceivable ?? (old.previousType==="receivable"?old.previousAmount:0))||0;
 const credit=Number(old.previousCredit ?? (old.previousType==="credit"?old.previousAmount:0))||0;

 if(receivable>0)items.push({id:"legacy-r-"+date+"-"+Date.now(),date,type:"receivable",amount:receivable,createdAt:Date.now()});
 if(credit>0)items.push({id:"legacy-c-"+date+"-"+Date.now(),date,type:"credit",amount:credit,createdAt:Date.now()});
 pkSavePreviousBalanceHistory(items);
 return items;
}

function pkSaveBalanceEntry(){
 const date=picker.value;
 const type=document.getElementById("pkBalanceSelectedType")?.value;
 const raw=(document.getElementById("pkBalanceEntryAmount")?.value||"").trim().replace(/,/g,"");
 const amount=Number(raw);
 if(!["receivable","credit"].includes(type)||raw===""||!Number.isFinite(amount)||amount<=0){
  alert("कृपया योग्य रक्कम टाका.");
  return;
 }
 const items=pkEnsureBalanceHistoryForDate(date);
 items.push({id:String(Date.now())+String(Math.floor(Math.random()*100000)),date,type,amount,createdAt:Date.now()});
 pkSavePreviousBalanceHistory(items);
 pkSyncPreviousBalanceForDate(date);
 pkUpdateBusinessTotal();
 const input=document.getElementById("pkBalanceEntryAmount");
 if(input)input.value="";
 const data=pkGetSettlement(date);
 const money=n=>"₹"+Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:2});
 const r=document.getElementById("pkBalanceReceivable");
 const c=document.getElementById("pkBalanceCredit");
 if(r)r.textContent=money(data.previousReceivable);
 if(c)c.textContent=money(data.previousCredit);
 alert("रक्कम सेव्ह झाली.");
}

function pkClearBalanceType(){
 const date=picker.value;
 const type=document.getElementById("pkBalanceSelectedType")?.value;
 if(!["receivable","credit"].includes(type)){
  alert("आधी बाकी किंवा शिल्लक निवडा.");
  return;
 }
 const name=type==="receivable"?"कस्टमरकडे बाकी":"माझ्याकडे शिल्लक";
 if(!confirm(name+" ची संपूर्ण रक्कम शून्य करायची आहे का?"))return;
 const items=pkEnsureBalanceHistoryForDate(date).filter(x=>!(x.date===date&&x.type===type));
 pkSavePreviousBalanceHistory(items);
 pkSyncPreviousBalanceForDate(date);
 pkUpdateBusinessTotal();
 const input=document.getElementById("pkBalanceEntryAmount");
 if(input)input.value="";
 const data=pkGetSettlement(date);
 const money=n=>"₹"+Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:2});
 const r=document.getElementById("pkBalanceReceivable");
 const c=document.getElementById("pkBalanceCredit");
 if(r)r.textContent=money(data.previousReceivable);
 if(c)c.textContent=money(data.previousCredit);
 alert(name+" ची रक्कम शून्य झाली.");
}

function pkSavePayments(){
 const date=picker.value;
 const data=pkGetSettlement(date);
 ["onlineReceived","onlinePaid","cashReceived","cashPaid"].forEach(id=>{
  data[id]=Math.max(0,Number(document.getElementById("pk_"+id).value)||0);
 });
 pkSaveSettlement(date,data);
 pkUpdateBusinessTotal();
 alert("पेमेंट माहिती सेव्ह झाली.");
 showCategory(6);
}
function showCategory(i){
 closeModal("listModal");
 const category=categories[i];
 const date=picker.value;
 const data=pkGetSettlement(date);
 const box=document.getElementById("detailContent");

 if(category==="Previous Balance"){
  box.innerHTML=`
   <p class="muted">तारीख: ${escapeHtml(date)}</p>
   <div style="border:1px solid #ddd;border-radius:10px;padding:12px;margin-top:12px">
    <b>मागील बाकी / शिल्लक नोंदवा</b>
    <label style="display:block;margin-top:10px">प्रकार निवडा</label>
    <select id="pkPreviousType" class="field">
     <option value="receivable">मागील बाकी होते</option>
     <option value="credit">मागील शिल्लक होते</option>
    </select>
    <label style="display:block;margin-top:10px">रक्कम (₹)</label>
    <input id="pkPreviousAmount" class="field" type="number" min="0" step="0.01" placeholder="रक्कम टाका">
    <button id="pkPreviousSaveButton" class="green" style="width:100%;margin-top:12px" onclick="pkSavePreviousBalance()">SAVE</button>
    <button id="pkPreviousCancelButton" class="danger" style="width:100%;margin-top:8px;display:none" onclick="pkCancelPreviousBalanceEdit()">CANCEL</button>
   </div>
   <div style="margin-top:18px">
    <b>मागील बाकी / शिल्लक इतिहास</b>
    <div id="pkPreviousHistory"></div>
   </div>`;
  document.getElementById("detailTitle").textContent="मागील बाकी / शिल्लक इतिहास";
  document.getElementById("detailModal").style.display="flex";
  pkRenderPreviousBalanceHistory();
  return;
 }
 if(category==="Payment History"){
  box.innerHTML=`
   <p class="muted">तारीख: ${escapeHtml(date)}. ग्राहकाकडून मिळालेले आणि ग्राहकाला दिलेले पैसे वेगळे भरा.</p>
   <label>ऑनलाइन मिळाले (ग्राहकाकडून)</label>
   <input class="field" id="pk_onlineReceived" type="number" min="0" step="0.01" placeholder="₹">
   <label>ऑनलाइन केले (ग्राहकाला)</label>
   <input class="field" id="pk_onlinePaid" type="number" min="0" step="0.01" placeholder="₹">
   <label>नगद रक्कम मिळाले (ग्राहकाकडून)</label>
   <input class="field" id="pk_cashReceived" type="number" min="0" step="0.01" placeholder="₹">
   <label>नगद रक्कम दिले (ग्राहकाला)</label>
   <input class="field" id="pk_cashPaid" type="number" min="0" step="0.01" placeholder="₹">
   <button class="green" style="width:100%;margin-top:12px" onclick="pkSavePayments()">SAVE PAYMENT</button>
   <p class="muted">0 किंवा रिकामी रक्कम Preview मध्ये दाखवली जाणार नाही.</p>`;
  document.getElementById("detailTitle").textContent="Payment History";
  document.getElementById("detailModal").style.display="flex";
  ["onlineReceived","onlinePaid","cashReceived","cashPaid"].forEach(id=>{
   document.getElementById("pk_"+id).value=Number(data[id])||"";
  });
  return;
 }
 let rows=category==="Past Account History"?pkTransactions:pkTransactions.filter(x=>x.category===category);
 rows=[...rows].reverse();
 document.getElementById("detailTitle").textContent=category+" — "+rows.length;
 box.innerHTML=rows.length?rows.map(x=>`
  <div class="messagebox">
   <b>${escapeHtml(x.market||"")} — ${escapeHtml(x.type||"")}</b>
   <div class="muted">${escapeHtml(x.date||"")} ${x.manual?" • तपासून सेव्ह":" "}</div>
   <div style="white-space:pre-wrap;margin-top:7px">${escapeHtml(x.message||"")}</div>
  </div>`).join(""):'<p class="muted">या विभागात अजून व्यवहार सेव्ह नाहीत.</p>';
 document.getElementById("detailModal").style.display="flex";
}

// PASTE WHATSAPP TEXT
async function pasteWhatsAppText(){
 const button=document.getElementById("pkPasteButton");
 if(button.textContent==="CLEAR"){clearMessages();return;}
 try{
  if(!navigator.clipboard||!navigator.clipboard.readText){alert("क्लिपबोर्ड परवानगी उपलब्ध नाही. मेसेज बॉक्सवर दाबून धरून PASTE करा.");return;}
  const text=await navigator.clipboard.readText();
  if(!text.trim()){alert("क्लिपबोर्डमध्ये मजकूर उपलब्ध नाही.");return;}
  const box=document.getElementById("messages");
  box.value=box.value.trim()?box.value+"\n"+text:text;
  button.textContent="CLEAR"; button.onclick=clearMessages;
  document.getElementById("processStatus").textContent="क्लिपबोर्डमधील मजकूर जोडला. CHECK करून तपासा.";
 }catch(e){alert("क्लिपबोर्ड परवानगी मिळाली नाही. मेसेज बॉक्सवर दाबून धरून PASTE करा.");}
}

// SAVE EACH HISHOB AS A NEW RECORD
function getSavedHishobFiles(){
 try{
  return JSON.parse(localStorage.getItem("savedHishobFiles_"+customerId)||"[]");
 }catch(e){
  return [];
 }
}


const pkSavedMarketOrder = [
 "Sridevi Day","Time Bazar","Madhur Day","Milan Day",
 "Rajdhani Day","Supreme Day","Kalyan Day","Sridevi Night",
 "Madhur Night","Supreme Night","Milan Night","Rajdhani Night",
 "Kalyan Night","Main Bazar"
];

async function pkLoadMarketSnapshot(dateISO){
 try{
  const response=await fetch("/market_results.json",{cache:"no-store"});
  if(!response.ok)return [];
  const data=await response.json();
  let source={};

  if(data.history && data.history[dateISO]){
   source=data.history[dateISO];
  }else if((data.updated_at||"").slice(0,10)===dateISO){
   source=data.markets||{};
  }

  return pkSavedMarketOrder.map(name=>{
   const item=source[name]||{};
   const result=String(item.result||"");
   const valid=/^\d{3}-\d{2}-\d{3}$/.test(result) ||
               /^\d{3}-\d{1,2}$/.test(result);

   return {
    market:name,
    result:valid?result:"",
    status:item.status||"NOT VERIFIED",
    open_time:item.open_time||"",
    close_time:item.close_time||""
   };
  });
 }catch(e){
  console.log("Market result load error:",e);
  return [];
 }
}

async function toggleSavedMarketResults(index){
 const panel=document.getElementById("savedMarketResults_"+index);
 if(!panel)return;

 if(panel.dataset.loaded==="yes"){
  panel.style.display=panel.style.display==="none"?"block":"none";
  return;
 }

 panel.style.display="block";
 panel.innerHTML='<p class="muted">निकाल लोड होत आहेत...</p>';

 const files=getSavedHishobFiles();
 const f=files[index];
 if(!f)return;

 let results=Array.isArray(f.marketResults)?f.marketResults:[];
 if(!results.length){
  results=await pkLoadMarketSnapshot(f.dateISO||"");
 }

 panel.innerHTML=results.map(item=>{
  const result=item.result||"";
  const valid=/^\d{3}-\d{2}-\d{3}$/.test(result) ||
              /^\d{3}-\d{1,2}$/.test(result);
  const style=valid?"color:#16a34a;font-weight:700;":"color:#888;";
  const times=[item.open_time,item.close_time].filter(Boolean).join(" / ");

  return '<div class="messagebox" style="'+style+'">'+
   '<b>'+escapeHtml(item.market||"")+'</b>'+
   '<div style="'+style+'margin-top:5px">'+
   escapeHtml(valid?result:"निकाल उपलब्ध नाही")+'</div>'+
   (times?'<div class="muted">'+escapeHtml(times)+'</div>':'')+
   '</div>';
 }).join("");

 panel.dataset.loaded="yes";
}

async function saveCurrentHishob(){
  if(pkStagedTransactions.length || pkPendingTransactions.length){
    alert("आधी सर्व व्यवहार DONE आणि CONFIRM करा. त्यानंतर SAVE HISHOB करा.");
    return;
  }
 const summary=document.getElementById("summary").textContent.trim();
 if(!summary){
  alert("आधी PREVIEW तयार करा.");
  return;
 }
 const dateISO=picker.value;
 if(!dateISO){
  alert("हिशोबाची तारीख निवडा.");
  return;
 }
 if(!pkCurrentBatchRaw.length && !pkCurrentBatchIds.length){
  alert("या हिशोबात अजून WhatsApp व्यवहार जोडलेले नाहीत.");
  return;
 }

 const parts=dateISO.split("-");
 const displayDate=parts[2]+"-"+parts[1]+"-"+parts[0];
 const files=getSavedHishobFiles();
 const count=files.filter(x=>x.dateISO===dateISO).length+1;
 const fileName=displayDate+"_"+String(count).padStart(2,"0");

 const batchTransactions=pkTransactions.filter(x=>pkCurrentBatchIds.includes(x.id));
 const businessTotal=batchTransactions.reduce((sum,x)=>sum+pkTransactionBusiness(x),0);

 const marketResults=await pkLoadMarketSnapshot(dateISO);
  const record={
  fileName:fileName,
  dateISO:dateISO,
  customerName:customerName,
  customerId:customerId,
  summary:summary,
  originalWhatsApp:pkCurrentBatchRaw.join("\\n\\n"),
  transactions:batchTransactions,
  businessTotal:businessTotal,
   marketResults:marketResults,
  savedAt:new Date().toISOString()
 };

 files.push(record);
 try{
  localStorage.setItem("savedHishobFiles_"+customerId,JSON.stringify(files));
  pkCurrentBatchIds=[];
  pkCurrentBatchRaw=[];
  pkSaveCurrentBatch();
  document.getElementById("messages").value="";
  document.getElementById("processStatus").textContent="";
  document.getElementById("summary").textContent="";
  pkUpdateBusinessTotal();
  closeModal("previewModal");
  alert("हिशोब सेव्ह झाला: "+fileName+"\\nनवीन हिशोबासाठी स्क्रीन तयार आहे.");
 }catch(e){
  alert("हिशोब सेव्ह झाला नाही. फोनमधील स्टोरेज जागा तपासा. चालू हिशोब सुरक्षित ठेवला आहे.");
 }
}
function openSavedHishobFiles(){
 const files=getSavedHishobFiles();
 const box=document.getElementById("detailContent");
 document.getElementById("detailTitle").textContent="📁 SAVED HISHOB FILES";

 if(!files.length){
  box.innerHTML='<p class="muted">अजून हिशोब सेव्ह केलेले नाहीत.</p>';
 }else{
  box.innerHTML=[...files].map((f,i)=>`
   <div class="messagebox">
    <b>${escapeHtml(f.fileName||"HISHOB FILE")}</b>
    <div class="muted">${escapeHtml(f.customerName||"")} • ${escapeHtml(f.dateISO||"")}</div>
    <button class="green" style="margin-top:7px" onclick="viewSavedHishob(${i})">OPEN FILE</button>
    
    <button class="red" style="margin-top:7px" onclick="deleteSavedHishob(${i})">DELETE FILE</button>
   </div>`).reverse().join("");
 }
 document.getElementById("detailModal").style.display="flex";
}

function deleteSavedHishob(index){
 const files=getSavedHishobFiles();
 const f=files[index];
 if(!f)return;

 if(!confirm("ही फाईल कायमची DELETE करायची आहे का?\n\n"+f.fileName+"\n\nही कृती परत करता येणार नाही."))return;

 files.splice(index,1);

 try{
  localStorage.setItem("savedHishobFiles_"+customerId,JSON.stringify(files));
  alert("निवडलेली फाईल DELETE झाली.");
  openSavedHishobFiles();
 }catch(e){
  alert("फाईल DELETE झाली नाही.");
 }
}

function viewSavedHishob(index){
 const files=getSavedHishobFiles();
 const f=files[index];
 if(!f)return;

 const transactions=Array.isArray(f.transactions)?f.transactions:[];
 const transactionHtml=transactions.length
  ? transactions.map((x,i)=>`
    <div class="messagebox">
     <b>${i+1}. ${escapeHtml(x.market||"") } — ${escapeHtml(x.type||"")}</b>
     <div class="muted">${escapeHtml(x.date||"")}${x.manual?" • तपासून सेव्ह":""}</div>
     <div style="white-space:pre-wrap;margin-top:7px">${escapeHtml(x.message||"")}</div>
    </div>`).join("")
  : '<p class="muted">या जुन्या फाईलमध्ये व्यवहारांचा स्वतंत्र तपशील उपलब्ध नाही.</p>';

 document.getElementById("detailTitle").textContent=f.fileName;
  const dateParts=(f.dateISO||"").split("-");
  const savedDate=dateParts.length===3
   ?dateParts[2]+"-"+dateParts[1]+"-"+dateParts[0]
   :(f.dateISO||"तारीख उपलब्ध नाही");

  document.getElementById("detailContent").innerHTML=
   '<h3>📖 हिशोब सारांश</h3>'+
   '<div class="muted">📅 फाईलची तारीख: '+escapeHtml(savedDate)+'</div>'+
   '<div class="summary" style="background:#FFFFFF!important;color:#111!important;border:1px solid #064E3B;border-radius:10px;padding:12px;white-space:normal">'+
   String(f.summary||"").replace(/(❖ आपली विनींग[^<]*)/g,'<span style="display:block;background:#15803d;color:#FFFFFF!important;font-weight:800;padding:7px 10px;border-radius:6px;margin:5px 0">$1</span>')+
   '</div>'+
   '<h3>📊 पूर्ण बेपार: ₹'+Number(f.businessTotal||0).toLocaleString("en-IN")+'</h3>'+
   '<button class="green" style="margin:10px 0" onclick="toggleSavedMarketResults('+index+')">📊 त्या दिवसाचे मार्केट निकाल</button>'+
   '<div id="savedMarketResults_'+index+'" style="display:none"></div>'+
   '<h3>💬 मूळ WhatsApp मेसेज</h3>'+
   '<div class="messagebox" style="white-space:pre-wrap">'+escapeHtml(f.originalWhatsApp||"जुन्या फाईलमध्ये मूळ मेसेज उपलब्ध नाही.")+'</div>'+
   '<h3>🧾 सेव्ह केलेले व्यवहार ('+transactions.length+')</h3>'+
   transactionHtml;
}






(function(){
  function updateButtonBorders(){
    document.querySelectorAll(
      'button, .btn, input[type="button"], input[type="submit"]'
    ).forEach(function(el){
      var s = getComputedStyle(el);
      var color = s.backgroundColor;
      var image = s.backgroundImage;

      if (image && image !== 'none') {
        var match = image.match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)/);
        if (match) color = match[0];
      }

      if (!color || color === 'transparent' ||
          color === 'rgba(0, 0, 0, 0)') {
        color = s.color;
      }

      el.style.setProperty('border-width', '2px', 'important');
      el.style.setProperty('border-style', 'solid', 'important');
      el.style.setProperty('border-color', color, 'important');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateButtonBorders);
  } else {
    updateButtonBorders();
  }
  window.addEventListener('load', updateButtonBorders);
})();


(function(){
  function applyStyle(){
    const phrase = 'CUSTOMER BEPAR HISHOB';
    const nodes = document.querySelectorAll('body *');

    for (const node of nodes) {
      if (node.children.length > 0) continue;
      if ((node.textContent || '').trim().toUpperCase() !== phrase) continue;

      let target = node;
      for (let i = 0; i < 8 && target.parentElement; i++) {
        target = target.parentElement;
        if (target === document.body) break;

        const s = getComputedStyle(target);
        const bg = s.backgroundColor;
        const hasBackground =
          bg !== 'transparent' &&
          bg !== 'rgba(0, 0, 0, 0)' &&
          target.offsetWidth > 100 &&
          target.offsetHeight > 35;

        if (hasBackground) {
          target.style.setProperty(
            'background', 'rgba(255,255,255,0.80)', 'important'
          );
          target.style.setProperty('background-image', 'none', 'important');
          target.style.setProperty(
            'border', '1px solid #064E3B', 'important'
          );
          return;
        }
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyStyle);
  } else {
    applyStyle();
  }
  window.addEventListener('load', applyStyle);
})();


(function(){
 const originalClose=window.pkCloseReviewPopup;
 if(typeof originalClose!=="function") return;
 window.pkCloseReviewPopup=function(){
   const card=document.querySelector('[data-pk-review-market-moved="1"]');
   const placeholder=document.getElementById("pkReviewMarketPlaceholder");
   if(card && placeholder && placeholder.parentNode){
     placeholder.parentNode.insertBefore(card,placeholder);
     placeholder.remove();
     delete card.dataset.pkReviewMarketMoved;
   }
   return originalClose.apply(this,arguments);
 };
})();


// PK_FINANCE_POPUP_V1
let pkFinEditingIndex = -1;
let pkFinFilterMethod = "all";

function pkFinPhone(){
 return String(customerPhone||"").replace(/\D/g,"").slice(-10);
}

function pkFinMoney(n){
 return "₹"+(Number(n)||0).toLocaleString("en-IN",{maximumFractionDigits:2});
}

function pkFinList(){
 try{
  const data=JSON.parse(localStorage.getItem("pkTransactions")||"[]");
  return Array.isArray(data)?data:[];
 }catch(e){return [];}
}

function pkFinOpen(){
 pkFinFilterMethod="all";
 const title=document.getElementById("pkFinHistoryTitle");
 if(title)title.textContent="📋 सर्व व्यवहार इतिहास";
 pkFinReset();
 document.getElementById("pkFinancePopup").style.display="flex";
 pkFinRender();
}

function pkFinReset(){
 pkFinEditingIndex=-1;
 document.getElementById("pkFinFormTitle").textContent="＋ नवीन आर्थिक व्यवहार";
 document.getElementById("pkFinType").value="in";
 const paymentMethod=document.getElementById("pkFinMethod");
 if(paymentMethod){
  paymentMethod.value=(pkFinFilterMethod==="cash"?"cash":"online");
  paymentMethod.disabled=(pkFinFilterMethod==="online" || pkFinFilterMethod==="cash");
 }
 document.getElementById("pkFinAmount").value="";
 document.getElementById("pkFinDate").value=
  (document.getElementById("datePicker")||{}).value ||
  new Date().toISOString().slice(0,10);
 document.getElementById("pkFinCancel").style.display="none";
}


function pkFinShowGroup(method){
 pkFinFilterMethod = method;

 const title = document.getElementById("pkFinHistoryTitle");
 if(title){
  title.textContent = method==="online"
   ? "📋 ऑनलाइन मिळाले + ऑनलाइन दिले"
   : method==="cash"
   ? "📋 नगद मिळाले + नगद दिले"
   : "📋 सर्व व्यवहार इतिहास";
 }

 const summary = document.querySelector("#pkFinancePopup .summary");
 if(summary){
  const items = summary.children;
  if(method==="online"){
   items[0].style.display="";
   items[1].style.display="none";
   items[2].style.display="";
   items[3].style.display="none";
  }else if(method==="cash"){
   items[0].style.display="none";
   items[1].style.display="";
   items[2].style.display="none";
   items[3].style.display="";
  }else{
   for(const item of items) item.style.display="";
  }
 }

 const paymentMethod = document.getElementById("pkFinMethod");
 if(paymentMethod){
  if(method==="online" || method==="cash"){
   paymentMethod.value=method;
   paymentMethod.disabled=true;
  }else{
   paymentMethod.disabled=false;
  }
 }
 pkFinRender();
}

function pkFinRender(){
 const phone=pkFinPhone();
 const all=pkFinList();
 const rows=[];

 let onlineIn=0,cashIn=0,onlineOut=0,cashOut=0;

 all.forEach((t,i)=>{
  if(String(t.customerPhone||"").replace(/\D/g,"").slice(-10)!==phone)return;
  const amount=Number(t.amount)||0;
  if(amount<=0)return;

  if(t.type==="in"&&t.method==="online")onlineIn+=amount;
  if(t.type==="in"&&t.method==="cash")cashIn+=amount;
  if(t.type==="out"&&t.method==="online")onlineOut+=amount;
  if(t.type==="out"&&t.method==="cash")cashOut+=amount;

  if(pkFinFilterMethod==="all" || t.method===pkFinFilterMethod) rows.push({t,i});
 });

 const onlineMode = pkFinFilterMethod==="online";
 const inTotal = onlineMode ? onlineIn : cashIn;
 const outTotal = onlineMode ? onlineOut : cashOut;

 document.getElementById("pkFinOnlineIn").textContent=pkFinMoney(onlineMode ? onlineIn : 0);
 document.getElementById("pkFinCashIn").textContent=pkFinMoney(onlineMode ? 0 : cashIn);
 document.getElementById("pkFinOnlineOut").textContent=pkFinMoney(onlineMode ? onlineOut : 0);
 document.getElementById("pkFinCashOut").textContent=pkFinMoney(onlineMode ? 0 : cashOut);

 const net=inTotal-outTotal;
 document.getElementById("pkFinNet").textContent=
  (net<0?"-":"")+pkFinMoney(Math.abs(net));

 rows.reverse();
 const history=document.getElementById("pkFinHistory");

 history.innerHTML=rows.length?rows.map(({t,i})=>{
  const direction=t.type==="in"?"ग्राहकाकडून मिळाले":"ग्राहकाला दिले";
  const method=t.method==="online"?"ऑनलाइन":"नगद";
  return `<div class="messagebox" style="margin:8px 0">
   <b>${direction} — ${method}</b>
   <div>रक्कम: ${pkFinMoney(t.amount)}</div>
   <div>तारीख: ${String(t.date||"")}</div>
   <div style="display:flex;gap:8px;margin-top:8px">
    <button onclick="pkFinEdit(${i})">✏️ EDIT</button>
    <button style="background:#b42318;color:white" onclick="pkFinDelete(${i})">🗑️ DELETE</button>
   </div>
  </div>`;
 }).join(""):'<p class="muted">अजून आर्थिक व्यवहार नाहीत.</p>';
}

function pkFinSave(){
 const phone=pkFinPhone();
 const type=document.getElementById("pkFinType").value;
 const method=document.getElementById("pkFinMethod").value;
 const amount=Number(document.getElementById("pkFinAmount").value);
 const date=document.getElementById("pkFinDate").value;

 if(!phone){alert("ग्राहकाचा मोबाईल नंबर उपलब्ध नाही.");return;}
 if(!Number.isFinite(amount)||amount<=0){alert("योग्य रक्कम टाका.");return;}
 if(!date){alert("व्यवहाराची तारीख निवडा.");return;}

 const all=pkFinList();
 const record={
  customerPhone:phone,
  type:type,
  method:method,
  amount:amount,
  date:date,
  createdAt:new Date().toISOString()
 };

 if(pkFinEditingIndex>=0){
  const old=all[pkFinEditingIndex];
  if(!old || String(old.customerPhone||"").replace(/\D/g,"").slice(-10)!==phone){
   alert("व्यवहार सापडला नाही.");return;
  }
  all[pkFinEditingIndex]={...old,...record};
 }else{
  all.push(record);
 }

 localStorage.setItem("pkTransactions",JSON.stringify(all));
 pkFinReset();
 pkFinRender();
 if(typeof pkUpdateBusinessTotal==="function")pkUpdateBusinessTotal();
 alert("आर्थिक व्यवहार सेव्ह झाला.");
}

function pkFinEdit(index){
 const all=pkFinList();
 const t=all[index];
 if(!t || String(t.customerPhone||"").replace(/\D/g,"").slice(-10)!==pkFinPhone())return;

 pkFinEditingIndex=index;
 document.getElementById("pkFinFormTitle").textContent="✏️ व्यवहार एडिट करा";
 document.getElementById("pkFinType").value=t.type||"in";
 document.getElementById("pkFinMethod").value=t.method||"online";
 document.getElementById("pkFinAmount").value=Number(t.amount)||"";
 document.getElementById("pkFinDate").value=t.date||"";
 document.getElementById("pkFinCancel").style.display="block";
 document.getElementById("pkFinAmount").focus();
}

function pkFinDelete(index){
 if(!confirm("हा आर्थिक व्यवहार डिलीट करायचा आहे का?"))return;
 const all=pkFinList();
 const t=all[index];
 if(!t || String(t.customerPhone||"").replace(/\D/g,"").slice(-10)!==pkFinPhone())return;

 all.splice(index,1);
 localStorage.setItem("pkTransactions",JSON.stringify(all));
 pkFinReset();
 pkFinRender();
 if(typeof pkUpdateBusinessTotal==="function")pkUpdateBusinessTotal();
 alert("व्यवहार डिलीट झाला.");
}
// END PK_FINANCE_POPUP_V1



// PK_FINANCE_CLICK_FIX
(function(){
 function handleFinanceCard(e){
  const card=e.target.closest("#pkFinancePopup .pk-fin-click");
  if(!card)return;
  e.preventDefault();
  e.stopPropagation();
  const method=card.dataset.finMethod;
  if(typeof pkFinShowGroup==="function"){
   pkFinShowGroup(method);
  }else{
   alert("Finance filter function not loaded.");
  }
 }
 document.addEventListener("click",handleFinanceCard,true);
 document.addEventListener("keydown",function(e){
  if(e.key!=="Enter" && e.key!==" ")return;
  const card=e.target.closest("#pkFinancePopup .pk-fin-click");
  if(card){
   e.preventDefault();
   card.click();
  }
 },true);
})();


function showAppNotice(kind,title,detail=""){
 const icons={
  customer:"👤", cashin:"💵", cashout:"💸",
  onlinein:"📱", onlineout:"📲",
  ledger:"📒", edit:"✏️", delete:"🗑️", info:"🔔"
 };
 const old=document.querySelector(".pk-notice");
 if(old)old.remove();

 const box=document.createElement("div");
 box.className="pk-notice "+kind;
 const icon=document.createElement("div");
 icon.className="pk-notice-icon";
 icon.textContent=icons[kind]||"✅";

 const content=document.createElement("div");
 content.className="pk-notice-content";
 const heading=document.createElement("div");
 heading.className="pk-notice-title";
 heading.textContent=title;
 const sub=document.createElement("div");
 sub.className="pk-notice-detail";
 sub.textContent=detail||"PROFIT KING";
 content.append(heading,sub);

 const close=document.createElement("button");
 close.className="pk-notice-close";
 close.textContent="ठीक आहे";
 close.onclick=()=>box.remove();

 const bar=document.createElement("div");
 bar.className="pk-notice-bar";
 box.append(icon,content,close,bar);
 document.body.appendChild(box);

 requestAnimationFrame(()=>box.classList.add("pk-show"));
 const timer=setTimeout(()=>box.remove(),4000);
 close.addEventListener("click",()=>clearTimeout(timer));
}

window.alert=function(message){
 showAppNotice("info","सूचना",String(message));
};
