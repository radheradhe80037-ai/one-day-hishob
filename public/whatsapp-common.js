(function (global) {
  "use strict";

  function parseDottedRateLine(line) {
    // Remove WhatsApp reactions and explanatory text before reading the final amount.
    line = String(line || "").trim().replace(/👈[\s\S]*$/u, "").trim();
    const tokens = line.match(/\d+/g);
    if (!tokens || tokens.length < 2) return null;
    const residue = line.replace(/\d+/g, "");
    // A bet list may use dots or the agreed separators, including '='.
    if (!/^[\s₹"':;\-\/\*#%@$.=+|]*$/u.test(residue)) return null;
    const bets = tokens.slice(0, -1);
    const unit = Number(tokens[tokens.length - 1]);
    if (!bets.length || !bets.every(b => /^\d{1,3}$/.test(b))) return null;
    if (!Number.isFinite(unit) || unit <= 0) return null;
    const kind = bets.every(b => b.length === 1) ? "Single" : bets.every(b => b.length === 2) ? "Jodi" : bets.every(b => b.length === 3) ? "Pana" : null;
    if (!kind) return null;
    return { bets, unit, count: bets.length, total: unit * bets.length, kind };
  }


  // Parses lists where the final numeric token is the unit amount.
  // Only the explicitly accepted separators may appear between numeric tokens.
  function parseSeparatedRateLine(rawLine) {
    let line = String(rawLine || "").trim().replace(/👈[\s\S]*$/u, "");
    if (!line) return null;
    const tokens = line.match(/\d+/g);
    if (!tokens || tokens.length < 3) return null;
    const residue = line.replace(/\d+/g, "");
    if (!/^[\s₹"':;\-/\*#%@$.=]*$/u.test(residue)) return null;
    const bets = tokens.slice(0, -1);
    if (!bets.every(b => /^[0-9]{1,3}$/.test(b))) return null;
    const unit = Number(tokens[tokens.length - 1]);
    if (!Number.isFinite(unit) || unit <= 0) return null;
    return { bets, unit };
  }

function getWmcLearnedData() {
 let examples=[]; try { examples=JSON.parse(global.localStorage?.getItem("whatsappMessagesCheckedLearnedExamples") || "[]"); } catch (_) { examples=[]; }
 let removals=[]; try { removals=JSON.parse(global.localStorage?.getItem("whatsappMessagesCheckedRemovalRules") || "[]"); } catch (_) { removals=[]; }
 return {examples:Array.isArray(examples)?examples:[], removals:Array.isArray(removals)?removals:[]};
}
function cleanWmcLearnedText(message) {
 const {removals}=getWmcLearnedData(); let out=String(message||"");
 for(const r of removals){ const token=String(r?.text||""); if(token) out=out.split(token).join(""); }
 return out;
}

function prepareWmcLine(rawLine) {
 let line = String(rawLine || "").trim();
 line = line.replace(/^\s*\[[^\]]+\]\s*[^:]*:\s*/, "");
 if (/^[^0-9]*:\s*(?=.*\d)/.test(line)) {
   line = line.replace(/^[^:]*:\s*/, "");
 }
 if (/\d/.test(line) && /[=*+,;|\/.-]/.test(line)) {
   line = line.replace(/[A-Za-z\u0900-\u097F]+/g, " ");
 }
 return line.trim();
}

function parseLearnedExamples(message) {
 const {examples}=getWmcLearnedData(); if(!examples.length) return [];
 const out=[], panels={Single:1,Jodi:1,Pana:1,SP:12,DP:9,TP:1,DPT:10};
 const shape=x=>String(x||"").trim().replace(/\d+/g,"#").replace(/\s+/g," ").toLowerCase();
 for (const raw of String(message||"").replace(/\r/g,"\n").split("\n")) {
  const line=raw.trim().replace(/^\s*\[[^\]]+\]\s*/,""); if(!line) continue;
  for(const ex of examples) for(const rule of (ex.lineRules||[])) {
   const source=cleanWmcLearnedText(String(rule.line||"").trim()), teaching=String(rule.teaching||"").trim().toLowerCase();
   const nums=line.match(/\d+/g)||[], srcNums=source.match(/\d+/g)||[];
   if(!srcNums.length||nums.length!==srcNums.length||shape(source)!==shape(line)) continue;
   const unit=Number((teaching.match(/(\d+(?:\.\d+)?)/)||[])[1]); if(!(unit>0)) continue;
   let kind=/\bsp\b/.test(teaching)?"SP":/\bdpt\b/.test(teaching)?"DPT":/\bdp\b/.test(teaching)?"DP":/\btp\b/.test(teaching)?"TP":/single|सिंगल/.test(teaching)?"Single":/jodi|जोडी/.test(teaching)?"Jodi":/pana|पाना/.test(teaching)?"Pana":/पूर्ण/.test(teaching)?"Purna":null;
   if(!kind) continue;
   for(const bet of nums.slice(0,-1)){ const k=kind==="Purna"?(bet.length===1?"Single":bet.length===2?"Jodi":"Pana"):kind; const n=panels[k]||1; out.push({bet:String(bet),kind:k,unitAmount:unit,panels:n,amount:unit*n}); }
   break;
  }
 }
 return out;
}

function parseWMC(message, mode="standard") {
 message=cleanWmcLearnedText(message);
 const learned=parseLearnedExamples(message);

  if (mode === "special") {

 const bets=[],last={Single:null,Jodi:null,Pana:null,SP:null,DP:null,TP:null,DPT:null},panels={Single:1,Jodi:1,Pana:1,SP:12,DP:9,TP:1,DPT:10};
 let currentKind=null,currentRate=null;
 for(let originalLine of String(message||"").replace(/\r/g,"\n").split("\n")){
  let line=prepareWmcLine(originalLine);
  if(!line||line.endsWith(".."))continue;
  const dotted=window.WHATSAPP_COMMON && window.WHATSAPP_COMMON.parseDottedRateLine(line);
  if(dotted){
   for(const bet of dotted.bets){
    last[dotted.kind]=dotted.unit;currentKind=dotted.kind;currentRate=dotted.unit;
      bets.push({bet:String(bet),kind:dotted.kind,unitAmount:dotted.unit,panels:1,amount:dotted.unit});
   }
   continue;
  }


  const newSPDPT=/^(\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*spdpt[\s=₹:.,;\-–\/|+_*#@]*(\d+)$/i.exec(line);
  if(newSPDPT){
   const bet=newSPDPT[1],u=Number(newSPDPT[2]);
   if(u>0&&Number.isFinite(u)){
    last.SP=u;last.DPT=u;
    currentKind="SPDPT";currentRate=u;
    bets.push(
     {bet,kind:"SP",unitAmount:u,panels:12,amount:u*12},
     {bet,kind:"DPT",unitAmount:u,panels:10,amount:u*10}
    );
   }
   continue;
  }

  const spdpt=/^(\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*(?:sp[\s=₹:.,;\-–\/|+_*#@]*dpt|dpt[\s=₹:.,;\-–\/|+_*#@]*sp)[\s=₹:.,;\-–\/|+_*#@]*(\d+)$/i.exec(line);
  if(spdpt){const bet=spdpt[1],u=Number(spdpt[2]);if(u>0){last.SP=u;last.DPT=u;currentKind="DPT";currentRate=u;bets.push({bet,kind:"SP",unitAmount:u,panels:12,amount:u*12},{bet,kind:"DPT",unitAmount:u,panels:10,amount:u*10});}continue;}
  const spdp=/^(\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*(?:sp[\s=₹:.,;\-–\/|+_*#@]*dp|dp[\s=₹:.,;\-–\/|+_*#@]*sp)[\s=₹:.,;\-–\/|+_*#@]*(\d+)$/i.exec(line);
  if(spdp){const bet=spdp[1],u=Number(spdp[2]);if(u>0){last.SP=u;last.DP=u;currentKind="DP";currentRate=u;bets.push({bet,kind:"SP",unitAmount:u,panels:12,amount:u*12},{bet,kind:"DP",unitAmount:u,panels:9,amount:u*9});}continue;}
  const typed=/^(\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*(dpt|sp|dp|tp)[\s=₹:.,;\-–\/|+_*#@]*(\d+)$/i.exec(line);
  if(typed){const bet=typed[1],kind=typed[2].toUpperCase(),u=Number(typed[3]);if(u>0){last[kind]=u;currentKind=kind;currentRate=u;bets.push({bet,kind,unitAmount:u,panels:panels[kind],amount:u*panels[kind]});}continue;}
  const separatedRate=parseSeparatedRateLine(line);
  if(separatedRate){
   for(const bet of separatedRate.bets){
    const kind=bet.length===1?"Single":bet.length===2?"Jodi":"Pana";
    last[kind]=separatedRate.unit;currentKind=kind;currentRate=separatedRate.unit;
    bets.push({bet,kind,unitAmount:separatedRate.unit,panels:1,amount:separatedRate.unit});
   }
   continue;
  }
  const separatedSingles=/^(\d(?:\s*=\s*\d){3,})\s*=\s*(\d+)\s*(?:kk)?$/i.exec(line);
  if(separatedSingles){
   const unit=Number(separatedSingles[2]);
   if(unit>0&&Number.isFinite(unit)){
    for(const bet of separatedSingles[1].split("=").map(v=>v.trim())){
     bets.push({bet,kind:"Single",unitAmount:unit,panels:1,amount:unit});
    }
    last.Single=unit;currentKind="Single";currentRate=unit;
   }
   continue;
  }
  const longDigits=/^(\d+)\s*=\s*(\d+)\s*(?:kk)?$/i.exec(line);
  if(longDigits){
   const digits=longDigits[1],unit=Number(longDigits[2]);
   if(unit>0&&Number.isFinite(unit)){
    if(digits.length>=4){
     for(const digit of digits)bets.push({bet:digit,kind:"Single",unitAmount:unit,panels:1,amount:unit});
     last.Single=unit;currentKind="Single";currentRate=unit;
    }else{
     const kind=digits.length===1?"Single":digits.length===2?"Jodi":"Pana";
     last[kind]=unit;currentKind=kind;currentRate=unit;
     bets.push({bet:digits,kind,unitAmount:unit,panels:panels[kind],amount:unit*panels[kind]});
    }
   }
   continue;
  }
  const multi=/^\s*[-,;|/]*(\d{1,3}(?:\s*[-,;|/]+\s*\d{1,3})+)\s*[-,;|/]*(?:=\s*|[,;|/]+\s*)(\d+)\s*₹?\s*(?:kk)?\s*$/i.exec(line);
  if(multi){const u=Number(multi[2]);if(u>0)for(const bet of multi[1].split(/[-,;|/]+/).map(v=>v.trim()).filter(Boolean)){const kind=bet.length===1?"Single":bet.length===2?"Jodi":"Pana";last[kind]=u;currentKind=kind;currentRate=u;bets.push({bet,kind,unitAmount:u,panels:1,amount:u});}continue;}
  const blankSPDPT=/^(\d{1,3})\s*=\s*$/.exec(line);
  if(blankSPDPT&&currentKind==="SPDPT"&&currentRate!==null){
   const bet=blankSPDPT[1],u=currentRate;
   bets.push(
    {bet,kind:"SP",unitAmount:u,panels:12,amount:u*12},
    {bet,kind:"DPT",unitAmount:u,panels:10,amount:u*10}
   );
   continue;
  }

  const blankRate=/^(\d{1,3})\s*=\s*$/.exec(line);
if(blankRate){
  const bet=blankRate[1];
  const kind=bet.length===1?"Single":bet.length===2?"Jodi":"Pana";
  const u=last[kind];
  if(u!==null&&Number.isFinite(u)&&u>0){
    currentKind=kind;
    currentRate=u;
    bets.push({bet,kind,unitAmount:u,panels:panels[kind],amount:u*panels[kind]});
  } else if(currentKind===kind&&currentRate!==null&&currentRate>0){
    bets.push({bet,kind,unitAmount:currentRate,panels:panels[kind],amount:currentRate*panels[kind]});
  }
  continue;
}
  if(/[A-Za-z\u0900-\u097F]/.test(line))continue;
if(/^\d{1,3}$/.test(line)){const bet=line;if(currentKind&&currentRate!==null){bets.push({bet,kind:currentKind,unitAmount:currentRate,panels:panels[currentKind],amount:currentRate*panels[currentKind]});}continue;}
  const re=/(\d{1,3})\s*([₹=.,;\-–\/|+_*#]+)\s*(\d*)/g;let m;
  while((m=re.exec(line))!==null){const bet=m[1],kind=bet.length===1?"Single":bet.length===2?"Jodi":"Pana";let u=null;if(m[3]){u=Number(m[3]);if(u>0){last[kind]=u;currentKind=kind;currentRate=u;}else u=null;}else if(currentKind&&currentRate!==null){u=currentRate;}if(u!==null)bets.push({bet,kind:currentKind||kind,unitAmount:u,panels:panels[currentKind||kind],amount:u*panels[currentKind||kind]});}
 }
 return bets.concat(learned.filter(lb =>
    !bets.some(b => String(b.bet)===String(lb.bet) &&
      b.kind===lb.kind && Number(b.amount)===Number(lb.amount))
  ));

  }
  if (mode === "total") {

 const bets=[],last={Single:null,Jodi:null,Pana:null,SP:null,DP:null,TP:null,DPT:null},panels={Single:1,Jodi:1,Pana:1,SP:12,DP:9,TP:1,DPT:10};
 let currentKind=null,currentRate=null;
 for(let originalLine of String(message||"").replace(/\r/g,"\n").split("\n")){
  let line=prepareWmcLine(originalLine);
  if(!line||line.endsWith(".."))continue;
  const dotted=window.WHATSAPP_COMMON && window.WHATSAPP_COMMON.parseDottedRateLine(line);
  if(dotted){
   for(const bet of dotted.bets){
    last[dotted.kind]=dotted.unit;currentKind=dotted.kind;currentRate=dotted.unit;
      bets.push({bet:String(bet),kind:dotted.kind,unitAmount:dotted.unit,panels:1,amount:dotted.unit});
   }
   continue;
  }


  const newSPDPT=/^(\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*spdpt[\s=₹:.,;\-–\/|+_*#@]*(\d+)$/i.exec(line);
  if(newSPDPT){
   const bet=newSPDPT[1],u=Number(newSPDPT[2]);
   if(u>0&&Number.isFinite(u)){
    last.SP=u;last.DPT=u;
    currentKind="SPDPT";currentRate=u;
    bets.push(
     {bet,kind:"SP",unitAmount:u,panels:12,amount:u*12},
     {bet,kind:"DPT",unitAmount:u,panels:10,amount:u*10}
    );
   }
   continue;
  }

  const spdpt=/^(\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*(?:sp[\s=₹:.,;\-–\/|+_*#@]*dpt|dpt[\s=₹:.,;\-–\/|+_*#@]*sp)[\s=₹:.,;\-–\/|+_*#@]*(\d+)$/i.exec(line);
  if(spdpt){const bet=spdpt[1],u=Number(spdpt[2]);if(u>0){last.SP=u;last.DPT=u;currentKind="DPT";currentRate=u;bets.push({bet,kind:"SP",unitAmount:u,panels:12,amount:u*12},{bet,kind:"DPT",unitAmount:u,panels:10,amount:u*10});}continue;}
  const spdp=/^(\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*(?:sp[\s=₹:.,;\-–\/|+_*#@]*dp|dp[\s=₹:.,;\-–\/|+_*#@]*sp)[\s=₹:.,;\-–\/|+_*#@]*(\d+)$/i.exec(line);
  if(spdp){const bet=spdp[1],u=Number(spdp[2]);if(u>0){last.SP=u;last.DP=u;currentKind="DP";currentRate=u;bets.push({bet,kind:"SP",unitAmount:u,panels:12,amount:u*12},{bet,kind:"DP",unitAmount:u,panels:9,amount:u*9});}continue;}
  const typed=/^(\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*(dpt|sp|dp|tp)[\s=₹:.,;\-–\/|+_*#@]*(\d+)$/i.exec(line);
  if(typed){const bet=typed[1],kind=typed[2].toUpperCase(),u=Number(typed[3]);if(u>0){last[kind]=u;currentKind=kind;currentRate=u;bets.push({bet,kind,unitAmount:u,panels:panels[kind],amount:u*panels[kind]});}continue;}
  const separatedRate=parseSeparatedRateLine(line);
  if(separatedRate){
   for(const bet of separatedRate.bets){
    const kind=bet.length===1?"Single":bet.length===2?"Jodi":"Pana";
    last[kind]=separatedRate.unit;currentKind=kind;currentRate=separatedRate.unit;
    bets.push({bet,kind,unitAmount:separatedRate.unit,panels:1,amount:separatedRate.unit});
   }
   continue;
  }
  const separatedSingles=/^(\d(?:\s*=\s*\d){3,})\s*=\s*(\d+)\s*(?:kk)?[^\d]*$/i.exec(line);
  if(separatedSingles){
   const unit=Number(separatedSingles[2]);
   if(unit>0&&Number.isFinite(unit)){
    for(const bet of separatedSingles[1].split("=").map(v=>v.trim())){
     bets.push({bet,kind:"Single",unitAmount:unit,panels:1,amount:unit});
    }
    last.Single=unit;currentKind="Single";currentRate=unit;
   }
   continue;
  }
  const longDigits=/^(\d+)\s*=\s*(\d+)\s*(?:kk)?$/i.exec(line);
  if(longDigits){
   const digits=longDigits[1],unit=Number(longDigits[2]);
   if(unit>0&&Number.isFinite(unit)){
    if(digits.length>=4){
     for(const digit of digits)bets.push({bet:digit,kind:"Single",unitAmount:unit,panels:1,amount:unit});
     last.Single=unit;currentKind="Single";currentRate=unit;
    }else{
     const kind=digits.length===1?"Single":digits.length===2?"Jodi":"Pana";
     last[kind]=unit;currentKind=kind;currentRate=unit;
     bets.push({bet:digits,kind,unitAmount:unit,panels:panels[kind],amount:unit*panels[kind]});
    }
   }
   continue;
  }
  const dotJodi=/^\s*(\d{2}(?:\s*\.\s*\d{2})*)\s*\.\.\s*(\d+)\s*(?:rs|₹|रु)?\s*$/i.exec(line);
  if(dotJodi){
   const u=Number(dotJodi[2]);
   if(u>0){
    for(const bet of dotJodi[1].split(".").map(v=>v.trim()).filter(Boolean)){
     last.Jodi=u;currentKind="Jodi";currentRate=u;
     bets.push({bet,kind:"Jodi",unitAmount:u,panels:1,amount:u});
    }
   }
   continue;
  }
  const listJodi=/^\s*(\d{2}(?:(?:\s*[/*]\s*|\s*,{1,2}\s*)\d{2})+)\s*[/*,]*\s*=\s*(\d+)\s*.*$/i.exec(line);
  if(listJodi){
   const u=Number(listJodi[2]);
   if(u>0&&Number.isFinite(u)){
    const nums=listJodi[1].split(/[/*]|,{1,2}/).map(v=>v.trim()).filter(Boolean);
    for(const bet of nums){
     last.Jodi=u;currentKind="Jodi";currentRate=u;
     bets.push({bet,kind:"Jodi",unitAmount:u,panels:1,amount:u});
    }
   }
   continue;
  }
  const multi=/^\s*[-,;|/]*(\d{1,3}(?:\s*[-,;|/]+\s*\d{1,3})+)\s*[-,;|/]*(?:=\s*|[,;|/]+\s*)(\d+)\s*₹?\s*(?:kk)?\s*$/i.exec(line);
  if(multi){const u=Number(multi[2]);if(u>0)for(const bet of multi[1].split(/[-,;|/]+/).map(v=>v.trim()).filter(Boolean)){const kind=bet.length===1?"Single":bet.length===2?"Jodi":"Pana";last[kind]=u;currentKind=kind;currentRate=u;bets.push({bet,kind,unitAmount:u,panels:1,amount:u});}continue;}
  const blankSPDPT=/^(\d{1,3})\s*=\s*$/.exec(line);
  if(blankSPDPT&&currentKind==="SPDPT"&&currentRate!==null){
   const bet=blankSPDPT[1],u=currentRate;
   bets.push(
    {bet,kind:"SP",unitAmount:u,panels:12,amount:u*12},
    {bet,kind:"DPT",unitAmount:u,panels:10,amount:u*10}
   );
   continue;
  }

  const blankRate=/^(\d{1,3})\s*=\s*$/.exec(line);
if(blankRate){
  const bet=blankRate[1];
  const kind=bet.length===1?"Single":bet.length===2?"Jodi":"Pana";
  const u=last[kind];
  if(u!==null&&Number.isFinite(u)&&u>0){
    currentKind=kind;
    currentRate=u;
    bets.push({bet,kind,unitAmount:u,panels:panels[kind],amount:u*panels[kind]});
  } else if(currentKind===kind&&currentRate!==null&&currentRate>0){
    bets.push({bet,kind,unitAmount:currentRate,panels:panels[kind],amount:currentRate*panels[kind]});
  }
  continue;
}
  if(/[A-Za-z\u0900-\u097F]/.test(line))continue;
if(/^\d{1,3}$/.test(line)){const bet=line;if(currentKind&&currentRate!==null){bets.push({bet,kind:currentKind,unitAmount:currentRate,panels:panels[currentKind],amount:currentRate*panels[currentKind]});}continue;}
  const re=/(\d{1,3})\s*([₹=.,;\-–\/|+_*#]+)\s*(\d*)/g;let m;
  while((m=re.exec(line))!==null){const bet=m[1],kind=bet.length===1?"Single":bet.length===2?"Jodi":"Pana";let u=null;if(m[3]){u=Number(m[3]);if(u>0){last[kind]=u;currentKind=kind;currentRate=u;}else u=null;}else if(currentKind&&currentRate!==null){u=currentRate;}if(u!==null)bets.push({bet,kind:currentKind||kind,unitAmount:u,panels:panels[currentKind||kind],amount:u*panels[currentKind||kind]});}
 }
 return bets.concat(learned.filter(lb =>
    !bets.some(b => String(b.bet)===String(lb.bet) &&
      b.kind===lb.kind && Number(b.amount)===Number(lb.amount))
  ));

  }

 const bets=[];
 const panels={Single:1,Jodi:1,Pana:1,SP:12,DP:9,TP:1,DPT:10};
 const lastAmounts={Single:null,Jodi:null,Pana:null,SP:null,DP:null,TP:null,DPT:null};
 let currentKinds=[];
 let currentRate=null;

 const add=(bet,kind,unit)=>{
  if(!Number.isFinite(unit)||unit<=0)return;
  bets.push({bet:String(bet),kind,unitAmount:unit,panels:panels[kind],amount:unit*panels[kind]});
  lastAmounts[kind]=unit;
 };

 const lines=String(message||"").replace(/\r/g,"\n").split("\n");
 for(let originalLine of lines){
  let line=prepareWmcLine(originalLine);
  if(!line||line.endsWith(".."))continue;
  const dotted=window.WHATSAPP_COMMON && window.WHATSAPP_COMMON.parseDottedRateLine(line);
  if(dotted){
   for(const bet of dotted.bets) add(bet,dotted.kind,dotted.unit);
   continue;
  }


  const combinedSPDP=/^(\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*(?:sp[\s=₹:.,;\-–\/|+_*#@]*dp|dp[\s=₹:.,;\-–\/|+_*#@]*sp)[\s=₹:.,;\-–\/|+_*#@]*(\d+)$/i.exec(line);
  if(combinedSPDP){
   const unit=Number(combinedSPDP[2]);
   if(unit>0&&Number.isFinite(unit)){
    currentKinds=["SP","DP"];currentRate=unit;
    add(combinedSPDP[1],"SP",unit);add(combinedSPDP[1],"DP",unit);
   }
   continue;
  }

  const newSPDPT=/^(\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*spdpt[\s=₹:.,;\-–\/|+_*#@]*(\d+)$/i.exec(line);
  if(newSPDPT){
   const unit=Number(newSPDPT[2]);
   if(unit>0&&Number.isFinite(unit)){
    currentKinds=["SP","DPT"];currentRate=unit;
    lastAmounts.SP=unit;lastAmounts.DPT=unit;
    add(newSPDPT[1],"SP",unit);
    add(newSPDPT[1],"DPT",unit);
   }
   continue;
  }

  const combinedSPDPT=/^(\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*(?:sp[\s=₹:.,;\-–\/|+_*#@]*dpt|dpt[\s=₹:.,;\-–\/|+_*#@]*sp)[\s=₹:.,;\-–\/|+_*#@]*(\d+)$/i.exec(line);
  if(combinedSPDPT){
   const unit=Number(combinedSPDPT[2]);
   if(unit>0&&Number.isFinite(unit)){
    currentKinds=["SP","DPT"];currentRate=unit;
    add(combinedSPDPT[1],"SP",unit);add(combinedSPDPT[1],"DPT",unit);
   }
   continue;
  }

  const typed=/^(\d{1,3})[\s=₹:.,;\-–\/|+_*#@]*(dpt|sp|dp|tp)[\s=₹:.,;\-–\/|+_*#@]*(\d+)$/i.exec(line);
  if(typed){
   const kind=typed[2].toUpperCase(),unit=Number(typed[3]);
   if(unit>0&&Number.isFinite(unit)){
    currentKinds=[kind];currentRate=unit;add(typed[1],kind,unit);
   }
   continue;
  }

  const separatedRate=parseSeparatedRateLine(line);
  if(separatedRate){
   currentKinds=[];currentRate=separatedRate.unit;
   for(const bet of separatedRate.bets){
    const kind=bet.length===1?"Single":bet.length===2?"Jodi":"Pana";
    currentKinds=[kind];add(bet,kind,separatedRate.unit);
   }
   continue;
  }
  const separatedSingles=/^(\d(?:\s*=\s*\d){3,})\s*=\s*(\d+)\s*(?:kk)?$/i.exec(line);
  if(separatedSingles){
   const unit=Number(separatedSingles[2]);
   if(unit>0&&Number.isFinite(unit)){
    currentKinds=["Single"];currentRate=unit;
    for(const bet of separatedSingles[1].split("=").map(v=>v.trim()))add(bet,"Single",unit);
   }
   continue;
  }
  const longDigits=/^(\d+)\s*=\s*(\d+)\s*(?:kk)?$/i.exec(line);
  if(longDigits){
   const digits=longDigits[1],unit=Number(longDigits[2]);
   if(unit>0&&Number.isFinite(unit)){
    if(digits.length>=4){
     currentKinds=["Single"];currentRate=unit;
     for(const digit of digits)add(digit,"Single",unit);
    }else{
     const kind=digits.length===1?"Single":digits.length===2?"Jodi":"Pana";
     currentKinds=[kind];currentRate=unit;add(digits,kind,unit);
    }
   }
   continue;
  }
  const multi=/^\s*[-,;|/]*(\d{1,3}(?:\s*[-,;|/]+\s*\d{1,3})+)\s*[-,;|/]*(?:=\s*|[,;|/]+\s*)(\d+)\s*₹?\s*(?:kk)?\s*$/i.exec(line);
  if(multi){
   const unit=Number(multi[2]);
   if(unit>0&&Number.isFinite(unit)){
    const nums=multi[1].split(/[-,;|/]+/).map(v=>v.trim()).filter(Boolean);
    currentKinds=[];
    for(const bet of nums){
     const kind=bet.length===1?"Single":bet.length===2?"Jodi":"Pana";
     currentKinds=[kind];currentRate=unit;add(bet,kind,unit);
    }
   }
   continue;
  }

  const blankSPDPT=/^(\d{1,3})\s*=\s*$/.exec(line);
  if(blankSPDPT&&currentKinds.length&&currentRate!==null&&currentKinds.length===2&&currentKinds.includes("SP")&&currentKinds.includes("DPT")){
   for(const kind of currentKinds)add(blankSPDPT[1],kind,currentRate);
   continue;
  }

  if(/[A-Za-z\u0900-\u097F]/.test(line))continue;

  if(/^\d{1,3}$/.test(line)){
                           const bet=line;
                           if(currentKinds.length===2&&currentRate!==null&&currentKinds.includes("SP")&&(currentKinds.includes("DP")||currentKinds.includes("DPT"))){
                               for(const kind of currentKinds)add(bet,kind,currentRate);
                           }else{
                               const kind=bet.length===1?"Single":bet.length===2?"Jodi":"Pana";
                               const unit=lastAmounts[kind];
                               if(unit!==null){currentKinds=[kind];currentRate=unit;add(bet,kind,unit);}
                           }
                           continue;
                       }

  const re=/(\d{1,3})\s*([₹=.,;\-–\/|+_*#]+)\s*(\d*)/g;
  let m;
  while((m=re.exec(line))!==null){
   const bet=m[1];
   const kind=bet.length===1?"Single":bet.length===2?"Jodi":"Pana";
   let unit=m[3]?Number(m[3]):lastAmounts[kind];
   if(unit!==null&&Number.isFinite(unit)&&unit>0){
    currentKinds=[kind];currentRate=unit;add(bet,kind,unit);
   }
  }
 }
 return bets.concat(learned.filter(lb =>
    !bets.some(b => String(b.bet)===String(lb.bet) &&
      b.kind===lb.kind && Number(b.amount)===Number(lb.amount))
  ));

}

global.WHATSAPP_COMMON = Object.freeze({
  parserName: "WhatsApp Messages Checked",
  parseWMC,
  parseDottedRateLine,
  parseSeparatedRateLine
});
})(window);
