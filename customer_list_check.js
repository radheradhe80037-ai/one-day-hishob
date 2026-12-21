
const markets=["Sridevi Day","Time Bazar","Madhur Day","Milan Day","Rajdhani Day","Supreme Day","Kalyan Day","Sridevi Night","Madhur Night","Supreme Night","Milan Night","Rajdhani Night","Kalyan Night","Main Bazar"];
let customers=JSON.parse(localStorage.getItem("pkCustomers")||"[]");
let ledgers=JSON.parse(localStorage.getItem("pkLedgers")||"{}");
let results={};
let selectedCustomer=-1;
let sentToday=0;
const today=()=>new Date().toISOString().slice(0,10);
const money=n=>"₹"+(Number(n)||0).toLocaleString("en-IN");
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

document.getElementById("ledgerDate").value=today();

document.getElementById("customerPhone").addEventListener("input",function(){
 let digits=this.value.replace(/\\D/g,"");
 if(digits.length===12 && digits.startsWith("91")) digits=digits.slice(2);
 this.dataset.cleanedPhone=digits;
});

let pkTransactions=JSON.parse(localStorage.getItem("pkTransactions")||"[]");

// PK_PREVIOUS_BALANCE_UI
let pkPreviousBalances = {};
try {
 pkPreviousBalances = JSON.parse(localStorage.getItem("pkPreviousBalances") || "{}");
} catch(e) {
 pkPreviousBalances = {};
}

function savePreviousBalance(){
 const i = Number(document.getElementById("editCustomerIndex").value);
 const c = customers[i];
 if(!c){alert("ग्राहक सापडला नाही.");return;}

 const type = document.getElementById("pkPreviousType").value;
 const amount = Number(document.getElementById("pkPreviousAmount").value);

 if(!Number.isFinite(amount) || amount < 0){
  alert("योग्य रक्कम टाका.");return;
 }

 if(amount === 0){
  delete pkPreviousBalances[c.phone];
 } else {
  pkPreviousBalances[c.phone] = {
   type:type,
   amount:amount,
   date:today()
  };
 }

 localStorage.setItem("pkPreviousBalances", JSON.stringify(pkPreviousBalances));
 alert("मागील बाकी / शिल्लक सेव्ह झाली.");
}

function openCustomerModal(){
 document.getElementById("customerName").value="";
 document.getElementById("customerPhone").value="";
 document.getElementById("customerGroupName").value="";
 document.getElementById("customerGroupLink").value="";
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

// PK_CLEAR_CUSTOMER_TOTALS
function clearCustomerTotals(){
 const i = Number(document.getElementById("editCustomerIndex").value);
 const c = customers[i];
 if(!c){alert("ग्राहक सापडला नाही.");return;}

 if(!confirm("या ग्राहकाची मागील बाकी/शिल्लक आणि सर्व व्यवहारांचा इतिहास कायमचा क्लिअर करायचा आहे का?")) return;

 pkTransactions = pkTransactions.filter(t => t.customerPhone !== c.phone);
 delete pkPreviousBalances[c.phone];

 localStorage.setItem("pkTransactions", JSON.stringify(pkTransactions));
 localStorage.setItem("pkPreviousBalances", JSON.stringify(pkPreviousBalances));

 const amountEl = document.getElementById("pkPreviousAmount");
 const typeEl = document.getElementById("pkPreviousType");
 if(amountEl) amountEl.value = "";
 if(typeEl) typeEl.value = "receivable";

 renderCustomerTransactions(i);
 alert("या ग्राहकाचे टोटल आणि व्यवहार क्लिअर झाले.");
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
 const previous = pkPreviousBalances[c.phone];
 const previousAmount = previous ? Number(previous.amount) || 0 : 0;
 const previousLabel = previous
  ? (previous.type==="receivable" ? "मागील बाकी" : "मागील शिल्लक")
  : "मागील हिशोब";
 document.getElementById("pkPreviousSummaryLabel").textContent=previousLabel;
 document.getElementById("pkPreviousSummaryAmount").textContent=money(previousAmount);

 const net=onlineIn+cashIn-onlineOut-cashOut;
 document.getElementById("txnNet").textContent=(net<0?"-":"")+money(Math.abs(net));
 const history=document.getElementById("transactionHistory");
 const previousHistory = previous && previousAmount > 0
  ? `<div class="txn-row"><b>${previous.type==="receivable"?"मागील बाकी":"मागील शिल्लक"}</b><br>रक्कम: ${money(previousAmount)}<br>तारीख: ${esc(previous.date || "")}</div>`
  : "";
 history.innerHTML = previousHistory + (list.length ? list.slice().reverse().map(t=>{
  const direction=t.type==="in"?"ग्राहकाकडून मिळाले":"ग्राहकाला दिले";
  const method=t.method==="online"?"ऑनलाइन":"नगद";
  return `<div class="txn-row"><b>${esc(direction)} — ${esc(method)}</b><br>रक्कम: ${money(t.amount)}<br>तारीख: ${esc(t.date)}</div>`;
 }).join("") : (previousHistory ? "" : "अजून व्यवहार नाहीत."));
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
 const whatsappGroupName=document.getElementById("customerGroupName").value.trim();
 const whatsappGroupLink=document.getElementById("customerGroupLink").value.trim();
 if(whatsappGroupLink && !/^https:\/\/chat\.whatsapp\.com\//i.test(whatsappGroupLink)){alert("योग्य WhatsApp Group Invite Link टाका.");return;}
 if(phone.length===12 && phone.startsWith("91")) phone=phone.slice(-10);
 if(!name){alert("ग्राहकाचे नाव टाका.");return;}
 if(!/^[6-9]\d{9}$/.test(phone)){alert("योग्य 10 अंकी मोबाईल नंबर टाका.");return;}
 if(customers.some(c=>c.phone===phone)){alert("हा मोबाईल नंबर आधीच आहे.");return;}
 customers.push({name,phone,whatsappGroupName,whatsappGroupLink});persist();
 document.getElementById("customerName").value="";
 document.getElementById("customerPhone").value="";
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
  <div onclick="openLedger(${i})"><span class="name">${esc(c.name)}</span><small>${esc(c.phone)} • हिशोब पाहण्यासाठी नावावर क्लिक करा</small></div>
  <div><button class="green" onclick="editCustomer(${i})">✎</button>
  <button class="red" onclick="deleteCustomer(${i})">🗑</button></div>
 </div>`).join(""):'<p class="muted">अजून ग्राहक नोंदवलेले नाहीत.</p>';
}
function editCustomer(i){
 const c=customers[i];
 if(!c)return;
 document.getElementById("editCustomerIndex").value=i;
 document.getElementById("editCustomerName").value=c.name;
 document.getElementById("editCustomerPhone").value=c.phone;
 document.getElementById("editCustomerGroupName").value=c.whatsappGroupName||"";
 document.getElementById("editCustomerGroupLink").value=c.whatsappGroupLink||"";
document.getElementById("customerEditModal").style.display="flex";
}
function saveCustomerEdit(){
 const i=Number(document.getElementById("editCustomerIndex").value);
 if(!customers[i])return;
 const name=document.getElementById("editCustomerName").value.trim();
 let phone=document.getElementById("editCustomerPhone").value.replace(/\D/g,"");
 const whatsappGroupName=document.getElementById("editCustomerGroupName").value.trim();
 const whatsappGroupLink=document.getElementById("editCustomerGroupLink").value.trim();
 if(whatsappGroupLink && !/^https:\/\/chat\.whatsapp\.com\//i.test(whatsappGroupLink)){alert("योग्य WhatsApp Group Invite Link टाका.");return;}
 if(phone.length===12 && phone.startsWith("91"))phone=phone.slice(-10);
 if(!name || !/^[6-9]\d{9}$/.test(phone)){
  alert("योग्य नाव आणि 10 अंकी मोबाईल नंबर टाका.");return;
 }
 if(customers.some((c,j)=>j!==i && c.phone===phone)){
  alert("हा मोबाईल नंबर दुसऱ्या ग्राहकाकडे आधीच आहे.");return;
 }
 customers[i]={...customers[i],name,phone,whatsappGroupName,whatsappGroupLink};
 persist();renderCustomers();
 document.getElementById("detailName").textContent=name+" — हिशोब";
 document.getElementById("detailPhone").textContent=phone;
 showAppNotice("edit","ग्राहक माहिती अपडेट झाली","नाव आणि मोबाईल नंबर सेव्ह झाले.");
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
 selectedCustomer=i;
 document.getElementById("detailName").textContent=c.name+" — हिशोब";
 document.getElementById("detailPhone").textContent=c.phone;
 document.getElementById("ledgerDate").value=today();
 document.getElementById("detailModal").style.display="flex";
 loadLedgerFields();
}
function loadLedgerFields(){
 const d=document.getElementById("ledgerDate").value||today();
 const x=ledgers[ledgerKey(selectedCustomer,d)]||{};
 document.getElementById("businessAmount").value=x.business??"";
 document.getElementById("winningAmount").value=x.winning??"";
 document.getElementById("phonepeAmount").value=x.phonepe??"";
 document.getElementById("previousAmount").value=x.previous??"";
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
 const msg=`📖 *हिशोब*\n👤 ग्राहकाचे नाव : ${c.name}\n📅 तारीख : ${d}\n\nपूर्ण बेपार : ${money(b)}\nमागील बाकी : ${money(pr)}\nफोन पे मिळाले : ${money(p)}\nआपली विनींग : ${money(w)}\nआज मला घेणे : ${money(pr+w-b-p)}\n\n🙏 धन्यवाद`;
 window.open("https://wa.me/91"+c.phone+"?text="+encodeURIComponent(msg),"_blank");
}
function closeModal(id){document.getElementById(id).style.display="none";}
function renderMarkets(){
 marketRows.innerHTML=markets.map((m,i)=>`<tr><td>${i+1}</td><td>${m}</td><td id="res${i}">${esc(results[m]||"—")}</td><td><button class="green sendbtn" onclick="openSend(${i})">☘ SEND RESULT</button></td></tr>`).join("");
}
async function loadResults(){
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
 const stamp=document.getElementById("lastResultsUpdate");
 if(stamp) stamp.textContent="शेवटचे अपडेट: "+new Date().toLocaleTimeString("en-IN");
}
function openSend(i){
 const market=markets[i],result=results[market];
 if(!result||result==="—"||result==="..."||result==="CLOSED"){alert("या मार्केटचा पडताळलेला रिजल्ट उपलब्ध नाही.");return;}
 if(!customers.length){alert("आधी ग्राहक नोंदणी करा.");return;}
 const msg=`🎭 *PROFIT KING* 🎭\n\n*${market.toUpperCase()}*\n\n*${result}*\n\n⊶───●⊱◈◈◈⊰●───⊶\n<●> ☺️ ☺️ ☺️ ☺️ <●>\n⊶───●⊱◈◈◈⊰●───⊶`;
 sendTitle.textContent=market+" — "+result;
 sendCustomerList.innerHTML=customers.map(c=>`<div class="customer"><div>👤</div><div>${esc(c.name)}<small>${esc(c.phone)}</small></div><button class="green" onclick="sendMarketTo('${c.phone}','${encodeURIComponent(msg)}')">WHATSAPP</button></div>`).join("");
 sendModal.style.display="flex";
}
function sendMarketTo(phone,encoded){window.open("https://wa.me/91"+phone+"?text="+encoded,"_blank");sentToday++;sentCount.textContent=sentToday;}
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


function filterOriginalCustomers(){
 const q=(document.getElementById("customerSearchBox").value||"").trim().toLowerCase();
 const list=document.getElementById("customerList");
 if(!list)return;
 Array.from(list.children).forEach(card=>{
  card.style.display=card.textContent.toLowerCase().includes(q)?"":"none";
 });
}

window.addEventListener("load",function(){
 const panel=document.getElementById("customersPanel");
 const modals=[
  document.getElementById("customerModal"),
  document.getElementById("customerEditModal"),
  document.getElementById("transactionModal")
 ].filter(Boolean);

 if(!panel){
  alert("मूळ ग्राहक यादी सापडली नाही.");
  return;
 }

 // ग्राहक यादीचे संपूर्ण मूळ कार्ड आणि त्यातील बटणे जशीच्या तशी ठेवा.
 function containsRequired(node){
  return node===panel || node.contains(panel) ||
         modals.some(m=>node===m || node.contains(m));
 }

 function hideOtherSections(parent){
  Array.from(parent.children).forEach(child=>{
   if(child===panel || modals.includes(child))return;
   if(containsRequired(child)){
    hideOtherSections(child);
   }else{
    child.style.setProperty("display","none","important");
   }
  });
 }

 hideOtherSections(document.body);
 panel.style.setProperty("display","block","important");
 panel.style.setProperty("visibility","visible","important");
 panel.style.setProperty("width","100%","important");

 // मूळ ग्राहकांची यादी पुन्हा दाखवा.
 if(typeof renderCustomers==="function")renderCustomers();
});
