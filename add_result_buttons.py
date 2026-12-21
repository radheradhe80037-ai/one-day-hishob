from pathlib import Path

p = Path("public/customer_detail.html")
s = p.read_text()

if 'id="cdPasteResultModal"' in s:
    raise SystemExit("बटणे आधीच जोडलेली आहेत. बदल केला नाही.")

buttons = '''
<div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0;">
 <button type="button" class="green" onclick="cdToggleResultDate()">📅 तारीख बदला</button>
 <button type="button" class="green" onclick="cdOpenWhatsAppCorrection()">📋 PASTE RESULT</button>
</div>
<input type="date" id="cdResultDatePicker" style="display:none;margin:8px 0;padding:10px;font-size:16px">
'''

marker = '</header>'
if marker not in s:
    raise SystemExit("Header सापडला नाही.")
s = s.replace(marker, marker + '\\n' + buttons, 1)

modal = '''
<div id="cdPasteResultModal" style="display:none;position:fixed;inset:0;background:#000b;z-index:999999;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;">
 <div style="background:white;color:#222;width:100%;max-width:650px;max-height:92vh;overflow:auto;border-radius:15px;padding:16px;box-sizing:border-box;">
  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
   <h2 style="margin:0;color:#087d7d;font-size:20px;">📋 PASTE RESULT</h2>
   <button type="button" onclick="cdCloseWhatsAppCorrection()" style="background:#c62828;color:white;border:0;border-radius:8px;padding:8px 12px;">✕</button>
  </div>
  <label style="display:block;margin-top:15px;font-weight:bold;">निकालाची तारीख</label>
  <input id="cdWaDate" type="date" style="width:100%;padding:11px;margin-top:6px;box-sizing:border-box;font-size:16px;">
  <label style="display:block;margin-top:13px;font-weight:bold;">WhatsApp मेसेज पेस्ट करा</label>
  <textarea id="cdWaText" rows="8" placeholder="WhatsApp मधील पूर्ण निकालाचा मेसेज इथे पेस्ट करा..." style="width:100%;padding:11px;margin-top:6px;box-sizing:border-box;font-size:14px;border:1px solid #aaa;border-radius:8px;"></textarea>
  <button type="button" onclick="cdCompareWhatsAppResults()" style="width:100%;margin-top:12px;padding:13px;background:#087d7d;color:white;border:0;border-radius:9px;font-weight:bold;font-size:16px;">🔍 निकाल तपासा</button>
  <div id="cdWaStatus" style="margin-top:12px;font-size:14px;"></div>
  <div id="cdWaComparison" style="overflow-x:auto;margin-top:10px;"></div>
  <div id="cdWaApproval" style="display:none;margin-top:14px;">
   <button type="button" onclick="cdSaveWhatsAppCorrections()" style="width:100%;margin-top:12px;padding:13px;background:#168447;color:white;border:0;border-radius:9px;font-weight:bold;font-size:16px;">✅ मंजूर निकाल सेव्ह करा</button>
  </div>
  <p style="font-size:12px;color:#777;margin:12px 0 0;">फक्त निवडलेले आणि मंजूर केलेले निकालच सेव्ह होतील.</p>
 </div>
</div>
'''

script = r'''
const cdWaMarkets = [
"Sridevi Day","Time Bazar","Madhur Day","Milan Day","Rajdhani Day",
"Supreme Day","Kalyan Day","Sridevi Night","Madhur Night",
"Supreme Night","Milan Night","Rajdhani Night","Kalyan Night","Main Bazar"
];
let cdWaParsed = {};
let cdWaRows = [];

function cdToggleResultDate(){
 const input=document.getElementById("cdResultDatePicker");
 input.value=marketDatePicker.value;
 input.style.display=input.style.display==="none"?"block":"none";
}
document.getElementById("cdResultDatePicker").addEventListener("change",function(){
 if(!this.value)return;
 marketDatePicker.value=this.value;
 this.style.display="none";
 showResults();
});

function cdOpenWhatsAppCorrection(){
 document.getElementById("cdWaDate").value=marketDatePicker.value;
 document.getElementById("cdWaText").value="";
 document.getElementById("cdWaStatus").textContent="";
 document.getElementById("cdWaComparison").innerHTML="";
 document.getElementById("cdWaApproval").style.display="none";
 cdWaParsed={}; cdWaRows=[];
 document.getElementById("cdPasteResultModal").style.display="flex";
}
function cdCloseWhatsAppCorrection(){
 document.getElementById("cdPasteResultModal").style.display="none";
}
function cdWaNormalize(s){
 return String(s||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
}
const cdWaAliases = [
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
function cdWaFindMarket(line){
 const n=cdWaNormalize(line);
 for(const [market,aliases] of cdWaAliases)
  for(const alias of aliases)
   if(n===cdWaNormalize(alias))return market;
 return "";
}
function cdWaParseDate(text){
 const m=String(text).match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})\b/);
 if(!m)return "";
 const y=m[3],mo=m[2].padStart(2,"0"),d=m[1].padStart(2,"0");
 const dt=new Date(y+"-"+mo+"-"+d+"T00:00:00Z");
 if(!Number.isFinite(dt.getTime())||dt.toISOString().slice(0,10)!==y+"-"+mo+"-"+d)return "";
 return y+"-"+mo+"-"+d;
}
function cdWaEsc(s){
 return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
async function cdCompareWhatsAppResults(){
 const date=document.getElementById("cdWaDate").value;
 const message=document.getElementById("cdWaText").value;
 const status=document.getElementById("cdWaStatus");
 const output=document.getElementById("cdWaComparison");
 const approval=document.getElementById("cdWaApproval");
 output.innerHTML=""; approval.style.display="none";
 cdWaParsed={}; cdWaRows=[];
 if(!date||!message.trim()){status.textContent="तारीख निवडा आणि WhatsApp मेसेज पेस्ट करा.";return;}
 const messageDate=cdWaParseDate(message);
 if(messageDate&&messageDate!==date){status.textContent="WhatsApp मेसेजमधील तारीख आणि निवडलेली तारीख वेगळी आहे.";return;}
 let currentMarket="";
 for(const raw of message.split(/\r?\n/)){
  const line=raw.replace(/[*_`]/g,"").trim();
  if(!line)continue;
  const market=cdWaFindMarket(line.replace(/[^\w ]/g," ").trim());
  if(market){currentMarket=market;continue;}
  const match=line.match(/\b(\d{3})\s*-\s*(\d{1,2})(?:\s*-\s*(\d{3}))?\b/);
  if(match&&currentMarket){
   cdWaParsed[currentMarket]=match[1]+"-"+match[2].padStart(2,"0")+(match[3]?"-"+match[3]:"");
   currentMarket="";
  }
 }
 const count=Object.keys(cdWaParsed).length;
 if(!count){status.textContent="निकाल ओळखता आले नाहीत. WhatsApp मेसेज तपासा.";return;}
 status.textContent=count+" मार्केटचे निकाल सापडले. तुलना सुरू आहे...";
 try{
  const response=await fetch("https://one-day-hishob-api.radheradhe80037.workers.dev/api/market-results?_="+Date.now(),{cache:"no-store"});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const data=await response.json();
  const oldData=data.updated_at&&data.updated_at.slice(0,10)===date?(data.markets||{}):((data.history&&data.history[date])||{});
  cdWaRows=cdWaMarkets.filter(m=>cdWaParsed[m]).map(m=>{
   const oldResult=String(oldData[m]?.result||"—");
   return {market:m,oldResult,newResult:cdWaParsed[m],same:oldResult===cdWaParsed[m]};
  });
  if(!cdWaRows.length){status.textContent="ओळखलेले मार्केट उपलब्ध नाहीत.";return;}
  output.innerHTML=`<table style="width:100%;border-collapse:collapse;font-size:13px;"><thead><tr style="background:#e7f3f3;"><th>निवडा</th><th>मार्केट</th><th>जुना निकाल</th><th>WhatsApp निकाल</th><th>स्थिती</th></tr></thead><tbody>${cdWaRows.map((r,i)=>`<tr style="border-bottom:1px solid #ddd;"><td style="padding:8px;text-align:center;">${r.same?"—":`<input type="checkbox" class="cd-wa-approve" data-index="${i}" checked>`}</td><td>${cdWaEsc(r.market)}</td><td>${cdWaEsc(r.oldResult)}</td><td><b>${cdWaEsc(r.newResult)}</b></td><td>${r.same?"समान":"बदल"}</td></tr>`).join("")}</tbody></table>`;
  const changed=cdWaRows.filter(r=>!r.same).length;
  status.textContent=count+" निकाल सापडले. "+changed+" निकाल वेगळे आहेत. तपासून मंजुरी द्या.";
  approval.style.display="block";
 }catch(error){console.error(error);status.textContent="जुने निकाल मिळवता आले नाहीत. इंटरनेट/API तपासा.";}
}
async function cdSaveWhatsAppCorrections(){
 const date=document.getElementById("cdWaDate").value;
 const status=document.getElementById("cdWaStatus");
 const selected=[...document.querySelectorAll(".cd-wa-approve:checked")];
 if(cdWaRows.length&&cdWaRows.every(r=>r.same)){alert("सर्व निकाल आधीपासून समान आहेत.");cdCloseWhatsAppCorrection();return;}
 if(!selected.length){status.textContent="सेव्ह करण्यासाठी बदललेले निकाल निवडा.";return;}
 let token=localStorage.getItem("resultCorrectionToken")||"";
 if(!token){token=prompt("Correction Token एकदाच टाका:");if(!token||!token.trim())return;token=token.trim();}
 const approved=selected.map(el=>{const r=cdWaRows[Number(el.dataset.index)];return {market:r.market,result:r.newResult};});
 if(!confirm(approved.length+" मंजूर निकाल "+date+" या तारखेसाठी सेव्ह करायचे का?"))return;
 status.textContent="सेव्ह होत आहे...";
 try{
  const response=await fetch("https://one-day-hishob-api.radheradhe80037.workers.dev/api/correct-results",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},body:JSON.stringify({date,approved})});
  const data=await response.json();
  if(!response.ok)throw new Error(data.error||"HTTP "+response.status);
  localStorage.setItem("resultCorrectionToken",token);
  status.textContent=data.corrected+" निकाल यशस्वीपणे सेव्ह झाले.";
  if(date===marketDatePicker.value)await showResults();
  alert(data.corrected+" निकाल यशस्वीपणे सेव्ह झाले.");
  cdCloseWhatsAppCorrection();
 }catch(error){console.error(error);status.textContent="सेव्ह झाले नाही: "+error.message;}
}
'''

if '</body>' not in s:
    raise SystemExit("Body end सापडला नाही.")
s = s.replace('</body>', modal + '\\n<script>\\n' + script + '\\n</script>\\n</body>', 1)

p.write_text(s)
print("दोन्ही बटणे आणि PASTE RESULT सुविधा जोडली.")
