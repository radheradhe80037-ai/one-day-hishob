
const markets=["Sridevi Day","Time Bazar","Madhur Day","Milan Day","Rajdhani Day","Supreme Day","Kalyan Day","Sridevi Night","Madhur Night","Supreme Night","Milan Night","Rajdhani Night","Kalyan Night","Main Bazar"];
let customers=JSON.parse(localStorage.getItem("pkCustomers")||"[]");
let ledgers=JSON.parse(localStorage.getItem("pkLedgers")||"{}");
let results={};
let selectedCustomer=-1;
let sentToday=0;
const today=()=>new Date().toISOString().slice(0,10);
let selectedResultDate=today();

function toggleResultDate(){
 const picker=document.getElementById("resultDatePicker");
 picker.style.display=picker.style.display==="none"?"block":"none";
 picker.value=selectedResultDate;
}

function changeResultDate(){
 const picker=document.getElementById("resultDatePicker");
 if(!picker.value)return;
 selectedResultDate=picker.value;
 document.getElementById("todayText").textContent=
 new Date(selectedResultDate+"T12:00:00").toLocaleDateString("en-IN",
 {weekday:"short",day:"2-digit",month:"short",year:"numeric"});
 picker.style.display="none";
 loadResults();
}
const money=n=>"₹"+(Number(n)||0).toLocaleString("en-IN");
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
document.getElementById("todayText").textContent=new Date().toLocaleDateString("en-IN",{weekday:"short",day:"2-digit",month:"short",year:"numeric"});
document.getElementById("ledgerDate").value=today();

document.getElementById("customerPhone").addEventListener("input",function(){
 let digits=this.value.replace(/\\D/g,"");
 if(digits.length===12 && digits.startsWith("91")) digits=digits.slice(2);
 this.dataset.cleanedPhone=digits;
});

let pkTransactions=JSON.parse(localStorage.getItem("pkTransactions")||"[]");

function openCustomerModal(){
 document.getElementById("customerName").value="";
 document.getElementById("customerPhone").value="";
 document.getElementById("customerModal").style.display="flex";
}
function openTransaction(){
 const i=Number(document.getElementById("editCustomerIndex").value);
 if(!customers[i])return;
 document.getElementById("txnAmount").value="";
 document.getElementById("txnDate").value=today();
 document.getElementById("transactionModal").style.display="flex";
}
function saveTransaction(){
 const i=Number(document.getElementById("editCustomerIndex").value);
 const amount=Number(document.getElementById("txnAmount").value);
 const date=document.getElementById("txnDate").value;
 if(!customers[i]){alert("ग्राहक सापडला नाही.");return;}
 if(!Number.isFinite(amount)||amount<=0){alert("योग्य रक्कम टाका.");return;}
 if(!date){alert("व्यवहाराची तारीख निवडा.");return;}
 pkTransactions.push({
  customerPhone:customers[i].phone,
  type:document.getElementById("txnType").value,
  method:document.getElementById("txnMethod").value,
  amount:amount,date:date,createdAt:new Date().toISOString()
 });
 localStorage.setItem("pkTransactions",JSON.stringify(pkTransactions));
 closeModal("transactionModal");
 renderCustomerTransactions(i);
 const tType=document.getElementById("txnType").value;
 const tMethod=document.getElementById("txnMethod").value;
 const tAmount=Number(document.getElementById("txnAmount").value)||0;
 const tDate=document.getElementById("txnDate").value;
 const noticeKind=tMethod==="cash"?(tType==="in"?"cashin":"cashout"):(tType==="in"?"onlinein":"onlineout");
 const noticeTitle=tMethod==="cash"?(tType==="in"?"नगद रक्कम मिळाली":"नगद रक्कम दिली"):(tType==="in"?"ऑनलाइन पेमेंट मिळाले":"ऑनलाइन पेमेंट दिले");
 showAppNotice(noticeKind,noticeTitle,"₹"+tAmount.toLocaleString("en-IN")+" • "+tDate);
}
function renderCustomerTransactions(i){
 const c=customers[i];if(!c)return;
 const list=pkTransactions.filter(t=>t.customerPhone===c.phone);
 let onlineIn=0,cashIn=0,onlineOut=0,cashOut=0;
 list.forEach(t=>{
  if(t.type==="in"&&t.method==="online")onlineIn+=t.amount;
  if(t.type==="in"&&t.method==="cash")cashIn+=t.amount;
  if(t.type==="out"&&t.method==="online")onlineOut+=t.amount;
  if(t.type==="out"&&t.method==="cash")cashOut+=t.amount;
 });
 document.getElementById("txnOnlineIn").textContent=money(onlineIn);
 document.getElementById("txnCashIn").textContent=money(cashIn);
 document.getElementById("txnOnlineOut").textContent=money(onlineOut);
 document.getElementById("txnCashOut").textContent=money(cashOut);
 const net=onlineIn+cashIn-onlineOut-cashOut;
 document.getElementById("txnNet").textContent=(net<0?"-":"")+money(Math.abs(net));
 const history=document.getElementById("transactionHistory");
 history.innerHTML=list.length?list.slice().reverse().map(t=>{
  const direction=t.type==="in"?"ग्राहकाकडून मिळाले":"ग्राहकाला दिले";
  const method=t.method==="online"?"ऑनलाइन":"नगद";
  return `<div class="txn-row"><b>${esc(direction)} — ${esc(method)}</b><br>रक्कम: ${money(t.amount)}<br>तारीख: ${esc(t.date)}</div>`;
 }).join(""):"अजून व्यवहार नाहीत.";
}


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

function persist(){localStorage.setItem("pkCustomers",JSON.stringify(customers));}
function addCustomer(){
 const name=document.getElementById("customerName").value.trim();
 let phone=document.getElementById("customerPhone").value.replace(/\D/g,"");
 if(phone.length===12 && phone.startsWith("91")) phone=phone.slice(-10);
 if(!name){alert("ग्राहकाचे नाव टाका.");return;}
 if(!/^[6-9]\d{9}$/.test(phone)){alert("योग्य 10 अंकी मोबाईल नंबर टाका.");return;}
 if(customers.some(c=>c.phone===phone)){alert("हा मोबाईल नंबर आधीच आहे.");return;}
 const resultMessage=document.getElementById("customerResultMessage").value==="yes";
 customers.push({name,phone,resultMessage,active:true});
 persist();
 document.getElementById("customerName").value="";
 document.getElementById("customerPhone").value="";
 document.getElementById("customerResultMessage").value="yes";
 closeModal("customerModal");
 renderCustomers();
 showAppNotice("customer","नवीन ग्राहक जोडला","ग्राहक नोंदणी यशस्वी झाली.");
}

function renderCustomers(){
 document.getElementById("customerCount").textContent=customers.length;
 document.getElementById("listCount").textContent=customers.length;
 document.getElementById("customerList").innerHTML=customers.length?customers.map((c,i)=>`
 <div class="customer">
  <b>${i+1}.</b>
  <div onclick="openLedger(${i})">
   <span class="name">${esc(c.name)}</span>
   <small>${esc(c.phone)} • ${c.active===false?"Removed":"Active"} • Result: ${c.resultMessage===false?"No":"Yes"}</small>
  </div>
  <div>
   <button class="green" onclick="editCustomer(${i})">✎</button>
   <button class="red" onclick="deleteCustomer(${i})">🗑</button>
  </div>
 </div>`).join(""):'<p class="muted">अजून ग्राहक नोंदवलेले नाहीत.</p>';
}

function editCustomer(i){
 const c=customers[i];
 if(!c)return;
 document.getElementById("editCustomerIndex").value=i;
 document.getElementById("editCustomerName").value=c.name;
 document.getElementById("editCustomerPhone").value=c.phone;
 document.getElementById("editCustomerResultMessage").value=c.resultMessage===false?"no":"yes";
 document.getElementById("editCustomerStatus").value=c.active===false?"removed":"active";
 renderCustomerTransactions(i);
 document.getElementById("customerEditModal").style.display="flex";
}

function saveCustomerEdit(){
 const i=Number(document.getElementById("editCustomerIndex").value);
 if(!customers[i])return;
 const name=document.getElementById("editCustomerName").value.trim();
 let phone=document.getElementById("editCustomerPhone").value.replace(/\D/g,"");
 if(phone.length===12 && phone.startsWith("91"))phone=phone.slice(-10);
 if(!name || !/^[6-9]\d{9}$/.test(phone)){
  alert("योग्य नाव आणि 10 अंकी मोबाईल नंबर टाका.");return;
 }
 if(customers.some((c,j)=>j!==i && c.phone===phone)){
  alert("हा मोबाईल नंबर दुसऱ्या ग्राहकाकडे आधीच आहे.");return;
 }
 customers[i]={
  ...customers[i],
  name,
  phone,
  resultMessage:document.getElementById("editCustomerResultMessage").value==="yes",
  active:document.getElementById("editCustomerStatus").value==="active"
 };
 persist();
 renderCustomers();
 if(selectedCustomer===i){
  document.getElementById("detailName").textContent=name+" — हिशोब";
  document.getElementById("detailPhone").textContent=phone;
 }
 showAppNotice("edit","ग्राहक माहिती अपडेट झाली","ग्राहक माहिती सेव्ह झाली.");
 closeModal("customerEditModal");
}

function deleteCustomer(i){
 if(!confirm(customers[i].name+" यांना Delete करायचे?"))return;
 customers.splice(i,1);persist();renderCustomers();showAppNotice("delete","ग्राहक डिलीट झाला","ग्राहकाची नोंद काढली आहे.");
}
function ledgerKey(i,date){return i+"|"+date;}
function openLedger(i){
 const c=customers[i];
 if(!c){alert("ग्राहक सापडला नाही.");return;}
 const url="customer_detail.html?name="+encodeURIComponent(c.name)
   +"&phone="+encodeURIComponent(c.phone)
   +"&id="+encodeURIComponent(c.phone);
 window.location.href=url;
}
function loadLedgerFields(){
 const d=document.getElementById("ledgerDate").value||today();
 const x=ledgers[ledgerKey(selectedCustomer,d)]||{};
 businessAmount.value=x.business??"";
 winningAmount.value=x.winning??"";
 phonepeAmount.value=x.phonepe??"";
 previousAmount.value=x.previous??"";
 updateSummary(x);
}
document.getElementById("ledgerDate").addEventListener("change",loadLedgerFields);
function updateSummary(x){
 const b=Number(x.business)||0,w=Number(x.winning)||0,p=Number(x.phonepe)||0,pr=Number(x.previous)||0;
 vBusiness.textContent=money(b);vPrevious.textContent=money(pr);
 vPhonepe.textContent=money(p);vWinning.textContent=money(w);
 vDue.textContent=money(pr+w-b-p);
}
function saveLedger(){
 const x={business:Number(businessAmount.value)||0,winning:Number(winningAmount.value)||0,phonepe:Number(phonepeAmount.value)||0,previous:Number(previousAmount.value)||0};
 ledgers[ledgerKey(selectedCustomer,ledgerDate.value||today())]=x;
 localStorage.setItem("pkLedgers",JSON.stringify(ledgers));updateSummary(x);
 showAppNotice("ledger","हिशोब सेव्ह झाला.","आजचा हिशोब यशस्वीरीत्या सेव्ह झाला.");
}
function sendLedger(){
 const c=customers[selectedCustomer],d=ledgerDate.value||today();
 const x=ledgers[ledgerKey(selectedCustomer,d)]||{};
 const b=Number(x.business)||0,w=Number(x.winning)||0,p=Number(x.phonepe)||0,pr=Number(x.previous)||0;
 const msg=`⊶───────⊱◈◈◈⊰──────⊶
        📖 ◦•●◉✿ *हिशोब* ✿◉●•◦ 📖
┎───────⊱◈◈◈⊰───────┒
 👤 ग्राहकाचे नाव : ${c.name}
     📅 तारीख          : ${d}
 |───────⊱◈◈◈⊰────────|
   ➦ *पूर्ण बेपार* ⟹                 ${money(b)} ☚
   ❖ मागील बाकी होते ⟹             ${money(pr)} ☚
   ❖ फोन पे मिळाले  ⟹               ${money(p)} ☚
   ❖ आपली विनींग ⟹                 ${money(w)} ☚
   ➥ _*आज मला घेणे*_ ⟹             ${money(pr+w-b-p)} ☚
┖────────⊱◈◈◈⊰──────┚
     🙏🏻🙏🏻 🌹 *धन्यवाद* 🌹🙏🏻🙏🏻
⊶───────⊱◈◈◈⊰──────⊶`;
 window.open("https://wa.me/91"+c.phone+"?text="+encodeURIComponent(msg),"_blank");
}
function closeModal(id){document.getElementById(id).style.display="none";}
function renderMarkets(){
 marketRows.innerHTML=markets.map((m,i)=>`<tr><td>${i+1}</td><td>${m}</td><td id="res${i}">${esc(results[m]||"—")}</td><td><button class="green sendbtn" onclick="openSend(${i})">☘ SEND RESULT</button></td></tr>`).join("");
}
async function loadResults(){
  renderMarkets();

  const date = selectedResultDate;
  const cells = [];

  for(let i = 0; i < markets.length; i++){
    const cell = document.getElementById("res" + i);
    if(cell) cell.textContent = "Loading...";
    cells.push(cell);
  }

  try{
    const response = await fetch("/api/market-results?_=" + Date.now(), {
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
}

let waParsedResults = {};
let waComparisonRows = [];

function openWhatsAppCorrection(){
  document.getElementById("waCorrectionDate").value = selectedResultDate;
  document.getElementById("waCorrectionText").value = "";
  document.getElementById("waCorrectionToken").value = "";
  document.getElementById("waCorrectionStatus").textContent = "";
  document.getElementById("waCorrectionComparison").innerHTML = "";
  document.getElementById("waCorrectionApproval").style.display = "none";
  waParsedResults = {};
  waComparisonRows = [];
  document.getElementById("waCorrectionModal").style.display = "flex";
}

function closeWhatsAppCorrection(){
  document.getElementById("waCorrectionModal").style.display = "none";
  document.getElementById("waCorrectionToken").value = "";
}

function waNormalizeMarket(s){
  return String(s || "").toUpperCase().replace(/[^A-Z0-9]/g,"");
}

const waMarketAliases = [
 ["Sridevi Night",["SRIDEVI NIGHT","SRIDEVINIGHT"]],
 ["Madhur Night",["MADHUR NIGHT","MADHURNIGHT"]],
 ["Supreme Night",["SUPREME NIGHT","SUPREMENIGHT"]],
 ["Milan Night",["MILAN NIGHT","MILANNIGHT"]],
 ["Rajdhani Night",["RAJDHANI NIGHT","RAJDHANINIGHT"]],
 ["Kalyan Night",["KALYAN NIGHT","KALYANNIGHT"]],
 ["Main Bazar",["MAIN BAZAR","MAINBAZAR"]],
 ["Sridevi Day",["SRIDEVI DAY","SRIDEVI"]],
 ["Time Bazar",["TIME BAZAR","TIMEBAZAR"]],
 ["Madhur Day",["MADHUR DAY","MADHURDAY"]],
 ["Milan Day",["MILAN DAY","MILANDAY"]],
 ["Rajdhani Day",["RAJDHANI DAY","RAJDHANIDAY"]],
 ["Supreme Day",["SUPREME DAY","SUPREMEDAY"]],
 ["Kalyan Day",["KALYAN DAY","KALYAN"]]
];

function waParseDate(text){
  const m = String(text).match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})\b/);
  if(!m) return "";
  const d = m[1].padStart(2,"0");
  const mo = m[2].padStart(2,"0");
  const y = m[3];
  const dt = new Date(y+"-"+mo+"-"+d+"T00:00:00Z");
  if(!Number.isFinite(dt.getTime()) || dt.toISOString().slice(0,10)!==y+"-"+mo+"-"+d) return "";
  return y+"-"+mo+"-"+d;
}

function waFindMarket(line){
  const n = waNormalizeMarket(line);
  for(const [market, aliases] of waMarketAliases){
    for(const alias of aliases){
      if(n === waNormalizeMarket(alias)) return market;
    }
  }
  return "";
}

async function compareWhatsAppResults(){
  const date = document.getElementById("waCorrectionDate").value;
  const message = document.getElementById("waCorrectionText").value;
  const status = document.getElementById("waCorrectionStatus");
  const output = document.getElementById("waCorrectionComparison");
  const approval = document.getElementById("waCorrectionApproval");

  output.innerHTML = "";
  approval.style.display = "none";
  waParsedResults = {};
  waComparisonRows = [];

  if(!date || !message.trim()){
    status.textContent = "तारीख निवडा आणि WhatsApp मेसेज पेस्ट करा.";
    return;
  }

  const messageDate = waParseDate(message);
  if(messageDate && messageDate !== date){
    status.textContent = "WhatsApp मेसेजमधील तारीख आणि निवडलेली तारीख वेगळी आहे. योग्य तारीख निवडा.";
    return;
  }

  let currentMarket = "";
  const lines = message.split(/\r?\n/);

  for(const raw of lines){
    const line = raw.replace(/[*_`]/g,"").trim();
    if(!line) continue;

    const market = waFindMarket(line.replace(/[^\w ]/g," ").trim());
    if(market){
      currentMarket = market;
      continue;
    }

    const match = line.match(/\b(\d{3})\s*-\s*(\d{1,2})(?:\s*-\s*(\d{3}))?\b/);
    if(match && currentMarket){
      const result = match[1]+"-"+match[2].padStart(2,"0")+(match[3] ? "-"+match[3] : "");
      waParsedResults[currentMarket] = result;
      currentMarket = "";
    }
  }

  const parsedCount = Object.keys(waParsedResults).length;
  if(!parsedCount){
    status.textContent = "निकाल ओळखता आले नाहीत. WhatsApp मेसेज तपासा.";
    return;
  }

  status.textContent = parsedCount+" मार्केटचे निकाल सापडले. जुन्या निकालांशी तुलना सुरू आहे...";

  try{
    const response = await fetch("/api/market-results?_="+Date.now(),{cache:"no-store"});
    if(!response.ok) throw new Error("HTTP "+response.status);
    const data = await response.json();

    const oldData = data.updated_at && data.updated_at.slice(0,10)===date
      ? (data.markets || {})
      : ((data.history && data.history[date]) || {});

    const rows = [];
    for(const market of markets){
      if(!waParsedResults[market]) continue;
      const oldResult = String(oldData[market]?.result || "—");
      const newResult = waParsedResults[market];
      const same = oldResult === newResult;
      rows.push({market,oldResult,newResult,same});
    }

    waComparisonRows = rows;
    if(!rows.length){
      status.textContent = "ओळखलेले मार्केट सध्याच्या 14 मार्केटच्या यादीत नाहीत.";
      return;
    }

    output.innerHTML = `
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
       <thead><tr style="background:#e7f3f3;">
        <th style="padding:8px;">निवडा</th><th>मार्केट</th><th>जुना निकाल</th><th>WhatsApp निकाल</th><th>स्थिती</th>
       </tr></thead>
       <tbody>${rows.map((r,i)=>`
        <tr style="border-bottom:1px solid #ddd;">
         <td style="padding:8px;text-align:center;">${r.same ? "—" : `<input type="checkbox" class="wa-approve-result" data-index="${i}" checked>`}</td>
         <td>${esc(r.market)}</td><td>${esc(r.oldResult)}</td><td><b>${esc(r.newResult)}</b></td>
         <td style="color:${r.same ? "#168447" : "#c07800"}">${r.same ? "समान" : "बदल"}</td>
        </tr>`).join("")}</tbody>
      </table>`;

    const changed = rows.filter(r=>!r.same).length;
    status.textContent = parsedCount+" निकाल सापडले. "+changed+" निकाल वेगळे आहेत. तपासून मंजुरी द्या.";
    if(changed) approval.style.display = "block";
  }catch(error){
    console.error("WhatsApp comparison error:",error);
    status.textContent = "जुने निकाल मिळवता आले नाहीत. इंटरनेट/API तपासा.";
  }
}

async function saveWhatsAppCorrections(){
  const date = document.getElementById("waCorrectionDate").value;
  const token = document.getElementById("waCorrectionToken").value;
  const status = document.getElementById("waCorrectionStatus");
  const selected = [...document.querySelectorAll(".wa-approve-result:checked")];

  if(!token.trim()){
    status.textContent = "Correction Token टाका.";
    return;
  }
  if(!selected.length){
    status.textContent = "सेव्ह करण्यासाठी बदललेले निकाल निवडा.";
    return;
  }

  const approved = selected.map(el=>{
    const row = waComparisonRows[Number(el.dataset.index)];
    return {market:row.market,result:row.newResult};
  });

  if(!confirm(approved.length+" मंजूर निकाल "+date+" या तारखेसाठी सेव्ह करायचे का?")) return;

  status.textContent = "सेव्ह होत आहे...";
  try{
    const response = await fetch("/api/correct-results",{
      method:"POST",
      headers:{
        "Content-Type":"application/json",
        "Authorization":"Bearer "+token
      },
      body:JSON.stringify({date,approved})
    });
    const data = await response.json();
    if(!response.ok) throw new Error(data.error || "HTTP "+response.status);

    document.getElementById("waCorrectionToken").value = "";
    status.textContent = data.corrected+" निकाल यशस्वीपणे सेव्ह झाले.";
    if(date === selectedResultDate) await loadResults();
    setTimeout(closeWhatsAppCorrection,1200);
  }catch(error){
    console.error("WhatsApp correction save error:",error);
    status.textContent = "सेव्ह झाले नाही: "+error.message;
  }
}

let resultSendQueue=[];
let resultSendIndex=0;
let resultSendMessage="";

function openSend(i){
 const market=markets[i],result=results[market];
 if(!result||result==="—"||result==="..."){alert("या मार्केटचा रिजल्ट उपलब्ध नाही.");return;}
 const eligible=customers.filter(c=>c.active!==false && c.resultMessage!==false);
 if(!eligible.length){alert("Result Message Yes आणि Active असलेले ग्राहक उपलब्ध नाहीत.");return;}

 resultSendMessage=`🎭 *PROFIT KING* 🎭\n\n*${market.toUpperCase()}*\n\n*${result}*\n\n⊶───●⊱◈◈◈⊰●───⊶\n<●> ☺️ ☺️ ☺️ ☺️ <●>\n⊶───●⊱◈◈◈⊰●───⊶`;

 document.getElementById("sendTitle").textContent=market+" — "+result;
 document.getElementById("sendCustomerList").innerHTML=eligible.map((c,i)=>`
  <label class="customer" style="display:flex;align-items:center;gap:10px">
   <input type="checkbox" class="result-recipient" value="${esc(c.phone)}" checked>
   <span>👤 ${esc(c.name)}<small>${esc(c.phone)}</small></span>
  </label>`).join("");

 resultSendQueue=[];
 resultSendIndex=0;
 document.getElementById("resultSendStatus").textContent=eligible.length+" पात्र ग्राहक उपलब्ध.";
 document.getElementById("startResultSend").style.display="block";
 document.getElementById("nextResultSend").style.display="none";
 document.getElementById("nextResultSend").textContent="➡ पुढील ग्राहक";
 document.getElementById("sendModal").style.display="flex";
}

function toggleAllResult(checked){
 document.querySelectorAll("#sendCustomerList .result-recipient").forEach(el=>el.checked=checked);
}

function startSelectedResults(){
 const selected=[...document.querySelectorAll("#sendCustomerList .result-recipient:checked")];
 const unique=[...new Set(selected.map(el=>el.value))];
 if(!unique.length){alert("किमान एक ग्राहक निवडा.");return;}
 resultSendQueue=unique;
 resultSendIndex=0;
 document.getElementById("startResultSend").style.display="none";
 document.getElementById("nextResultSend").style.display="block";
 openNextResultRecipient();
}

function openNextResultRecipient(){
 if(resultSendIndex>=resultSendQueue.length){
  document.getElementById("resultSendStatus").textContent="निवडलेल्या सर्व ग्राहकांची WhatsApp चॅट उघडली आहे.";
  document.getElementById("nextResultSend").textContent="पूर्ण झाले";
  return;
 }
 const phone=resultSendQueue[resultSendIndex];
 const url="https://wa.me/91"+phone+"?text="+encodeURIComponent(resultSendMessage);
 document.getElementById("resultSendStatus").textContent=
  "ग्राहक "+(resultSendIndex+1)+" / "+resultSendQueue.length+" — "+phone+
  ". WhatsApp मध्ये Send केल्यानंतर पुढील बटण दाबा.";
 window.open(url,"_blank");
 document.getElementById("nextResultSend").textContent=
  resultSendIndex+1<resultSendQueue.length?"➡ पुढील ग्राहक":"✓ पूर्ण";
}

function nextSelectedResult(){
 if(resultSendIndex>=resultSendQueue.length){
  closeModal("sendModal");
  resultSendQueue=[];
  resultSendIndex=0;
  return;
 }
 resultSendIndex++;
 openNextResultRecipient();
}

function sendMarketTo(phone,encoded){
 window.open("https://wa.me/91"+phone+"?text="+encoded,"_blank");
 sentToday++;
 sentCount.textContent=sentToday;
}

function showWeekly(){
 const msg =
 "📅 WEEKLY MARKET STATUS\\n\\n"+
 "सोमवार ते शुक्रवार: सर्व 14 मार्केट चालू.\\n\\n"+
 "शनिवार — 11 चालू, 3 बंद\\n"+
 "चालू: Sridevi Day, Time Bazar, Madhur Day, Milan Day, Rajdhani Day, Supreme Day, Kalyan Day, Sridevi Night, Madhur Night, Supreme Night, Milan Night.\\n"+
 "बंद: Rajdhani Night, Kalyan Night, Main Bazar.\\n\\n"+
 "रविवार — 5 चालू, 9 बंद\\n"+
 "चालू: Sridevi Day, Madhur Day, Supreme Day, Sridevi Night, Supreme Night.\\n"+
 "बंद: Time Bazar, Milan Day, Rajdhani Day, Kalyan Day, Madhur Night, Milan Night, Rajdhani Night, Kalyan Night, Main Bazar.";
 alert(msg);
}
function showRules(){alert("मार्केट नियम पुढील टप्प्यात जोडता येतील.");}
renderCustomers();renderMarkets();
loadResults();
setInterval(loadResults,60000);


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
  function updateTopHishobCard(){
    const all = document.querySelectorAll('body *');
    let target = null;
    let smallestArea = Infinity;

    all.forEach(el => {
      if (el.children.length > 0) return;

      if (!(el.textContent || '').includes('CUSTOMER BEPAR HISHOB')) return;

      let parent = el.parentElement;
      while (parent && parent !== document.body) {
        const text = (parent.innerText || '').toLowerCase();
        const rect = parent.getBoundingClientRect();

        if (
          text.includes('customer bepar hishob') &&
          rect.width > 300 && rect.height > 80 &&
          rect.height < 350
        ) {
          const area = rect.width * rect.height;
          if (area < smallestArea) {
            smallestArea = area;
            target = parent;
          }
        }
        parent = parent.parentElement;
      }
    });

    if (target) {
      target.style.setProperty(
        'background', 'rgba(255,255,255,0.80)', 'important'
      );
      target.style.setProperty('background-image', 'none', 'important');
      target.style.setProperty(
        'border', '1px solid #064E3B', 'important'
      );
      console.log('CUSTOMER BEPAR HISHOB CARD UPDATED');
    } else {
      console.log('TARGET CARD NOT FOUND');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateTopHishobCard);
  } else {
    updateTopHishobCard();
  }
})();
