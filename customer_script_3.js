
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
