'use strict';
// Module 1 (Sarmaye-APP parity): banks, categories, tags, expression calculator,
// amount-in-words, recurring bills, loans, SMS rules/balance audit, JSON bank
// statements, liquidity stress-test, notification center, and Sarmaye AI export.
const Finance = (()=>{
const B = typeof module === 'undefined' ? Book : require('./book');

// ---- 1. Iranian Bank & Investment Institution Catalog ----
const BANKS = [
 {id:'meli',name:'بانک ملی ایران',short:'ملی',color:'#0c4a6e'},
 {id:'mellat',name:'بانک ملت',short:'ملت',color:'#b91c1c'},
 {id:'saderat',name:'بانک صادرات ایران',short:'صادرات',color:'#1e3a8a'},
 {id:'tejarat',name:'بانک تجارت',short:'تجارت',color:'#0369a1'},
 {id:'sepah',name:'بانک سپه',short:'سپه',color:'#1d4ed8'},
 {id:'maskan',name:'بانک مسکن',short:'مسکن',color:'#c2410c'},
 {id:'keshavarzi',name:'بانک کشاورزی',short:'کشاورزی',color:'#15803d'},
 {id:'refah',name:'بانک رفاه کارگران',short:'رفاه',color:'#0f766e'},
 {id:'parsian',name:'بانک پارسیان',short:'پارسیان',color:'#a16207'},
 {id:'pasargad',name:'بانک پاسارگاد',short:'پاسارگاد',color:'#b45309'},
 {id:'saman',name:'بانک سامان',short:'سامان',color:'#2563eb'},
 {id:'eghtesad',name:'بانک اقتصاد نوین',short:'اقتصاد نوین',color:'#7c3aed'},
 {id:'shahr',name:'بانک شهر',short:'شهر',color:'#dc2626'},
 {id:'sina',name:'بانک سینا',short:'سینا',color:'#0284c7'},
 {id:'karafarin',name:'بانک کارآفرین',short:'کارآفرین',color:'#047857'},
 {id:'sarmayeh',name:'بانک سرمایه',short:'سرمایه',color:'#4338ca'},
 {id:'ayandeh',name:'بانک آینده',short:'آینده',color:'#92400e'},
 {id:'resalat',name:'بانک قرض‌الحسنه رسالت',short:'رسالت',color:'#0e7490'},
 {id:'mehr',name:'بانک قرض‌الحسنه مهر ایران',short:'مهر ایران',color:'#166534'},
 {id:'blu',name:'بلوبانک',short:'بلو',color:'#0ea5e9'},
 {id:'wepod',name:'ویپاد',short:'ویپاد',color:'#4f46e5'},
 {id:'postbank',name:'پست بانک ایران',short:'پست بانک',color:'#059669'},
 {id:'wallet',name:'کیف پول نقدی',short:'نقد',color:'#475569'},
 {id:'broker',name:'کارگزاری بورس',short:'بورس',color:'#6d28d9'},
 {id:'fund',name:'صندوق سرمایه‌گذاری',short:'صندوق',color:'#0891b2'},
 {id:'gold',name:'حساب طلا / سکه',short:'طلا',color:'#ca8a04'},
 {id:'crypto',name:'کیف پول رمزارز',short:'رمزارز',color:'#d97706'},
 {id:'other',name:'سایر',short:'سایر',color:'#526885'}
];
const BANK_MAP = Object.fromEntries(BANKS.map(b=>[b.id,b]));
const CARD_COLORS = ['#284fd7','#0f766e','#b91c1c','#7c3aed','#c2410c','#15803d','#0369a1','#ca8a04','#475569','#be185d'];
const ASSET_LABELS = {
 '':'ارزش دفتری',
 GOLD18:'گرم طلای ۱۸ عیار',
 SEKE:'سکه امامی',
 BAHAR:'بهار آزادی',
 HALF:'نیم سکه',
 QUARTER:'ربع سکه',
 USD:'دلار آمریکا',
 EUR:'یورو',
 AED:'درهم امارات',
 TRY:'لیر ترکیه',
 GBP:'پوند انگلیس',
 CAD:'دلار کانادا',
 CNY:'یوان چین',
 BTC:'بیت‌کوین (دلاری)'
};
const MANUAL_ASSET_CODES = ['BAHAR','HALF','QUARTER','SEKE','GOLD18','USD','EUR','BTC'];
const HORIZONS = {0:'فوری (امروز)',1:'تا فردا',7:'تا یک هفته',30:'تا یک ماه',31:'بیش از ماه / نامعلوم'};

function bankInfo(id){return BANK_MAP[id]||BANK_MAP.other}
function bankEmblemPath(id){
 if(['meli','sepah','maskan','keshavarzi','postbank'].includes(id))return 'M3 10l9-6 9 6H3zm2 2v6m5-6v6m4-6v6m5-6v6M3 20h18';
 if(['mellat','shahr','ayandeh','sarmayeh'].includes(id))return 'M12 3l8 9-8 9-8-9 8-9zm0 4.5L7.5 12 12 16.5 16.5 12 12 7.5z';
 if(['saderat','tejarat','refah','parsian','pasargad','saman','eghtesad','sina','karafarin'].includes(id))return 'M12 3l8 3v6c0 5-3.4 8.2-8 9-4.6-.8-8-4-8-9V6l8-3zm-3 9l2 2 4-4';
 if(['resalat','mehr'].includes(id))return 'M12 3c4.5 3 7 7.2 7 11a7 7 0 0 1-14 0c0-3.8 2.5-8 7-11zm0 5v9m0-5l3-2';
 if(['blu','wepod'].includes(id))return 'M4 8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8zm12 0l-3 5h3l-3 5';
 if(id==='wallet')return 'M3 7a2 2 0 0 1 2-2h13v3H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1H5m13 5h.01';
 if(['broker','fund'].includes(id))return 'M4 19h16M6 15l4-4 3 3 5-6m0 0h-4m4 0v4';
 if(id==='gold')return 'M5 17l2.5-6h9L19 17H5zm4.5-6L11 7h2l1.5 4';
 if(id==='crypto')return 'M12 2l8.5 5v10L12 22l-8.5-5V7L12 2zm0 5v10m-3-7h5a1.5 1.5 0 0 1 0 3H9m0 0h5.5a1.5 1.5 0 0 1 0 3H9';
 return 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7zm0 4h18m-13 4h4';
}
function bankBadge(meta,large=false){
 const b=bankInfo(meta?.bank);
 const col=meta?.color||b.color;
 const shortLabel=b.id==='other'?'حساب':b.short.slice(0,6);
 const sz=large?22:19;
 return '<span class="bankBadge'+(large?' lg':'')+'" style="--bank:'+col+'" aria-hidden="true">'+
  '<svg viewBox="0 0 24 24" width="'+sz+'" height="'+sz+'" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+bankEmblemPath(b.id)+'"/></svg>'+
  '<span class="bankBadgeTxt">'+shortLabel+'</span></span>';
}
function categoryVisual(state,direction,rawName){
 const dir=direction==='income'?'income':'expense';
 const name=resolveCategory(state,dir,rawName||'');
 if(name){
  const list=mergedCategories(state,dir);
  const found=list.find(c=>c.name===name);
  if(found)return {name:found.name,icon:found.icon||dir,color:found.color||(dir==='income'?'#0f766e':'#be4050')};
 }
 return {name,icon:dir,color:dir==='income'?'#0f766e':'#be4050'};
}
function loanStats(l,meta,now=B.localDay()){
 const p=B.period(l,now);
 const paidBefore=Math.max(0,Number(meta?.paidBeforeCount)||0);
 const schedLen=l.schedule?l.schedule.length:(l.term||0);
 const totalCount=paidBefore+schedLen;
 const doneCount=paidBefore+p.full;
 const overdueCount=(l.schedule||[]).filter((s,idx)=>idx<p.due&&s.paid<s.amount).length;
 const priorEst=paidBefore*(l.monthly||0);
 const denom=p.total+priorEst;
 const rawPct=denom>0?Math.round(((l.paid+priorEst)*100)/denom):100;
 const pct=p.left>0?Math.min(99,Math.max(0,rawPct)):100;
 return {p,paidBefore,totalCount,doneCount,overdueCount,pct,numOf:idx=>paidBefore+idx+1};
}
function calcLoanAmortization(monthly,term,rateBps,curPrincipal=null){
 const m=Math.max(0,Math.round(Number(monthly)||0));
 const n=Math.max(0,Math.round(Number(term)||0));
 const bps=Math.max(0,Math.round(Number(rateBps)||0));
 if(!m||!n)return {pv:0,nextInterest:0,nextPrincipal:0,avgInterest:0};
 if(!bps)return {pv:m*n,nextInterest:0,nextPrincipal:m,avgInterest:0};
 const r=(bps/100)/1200;
 const pv=Math.min(m*n,Math.max(1,Math.round(m*(1-Math.pow(1+r,-n))/r)));
 const baseP=curPrincipal!=null?curPrincipal:pv;
 const nextInterest=Math.min(m,Math.max(0,Math.round(baseP*r)));
 const nextPrincipal=m-nextInterest;
 const avgInterest=Math.max(0,Math.round((m*n-pv)/n));
 return {pv,nextInterest,nextPrincipal,avgInterest};
}
function categoryAvg3m(rows,state,curMonth){
 const buckets=new Map();
 for(const r of rows||[]){
  if(!r.diff?.expense)continue;
  const d=B.localDay(r.at),m=d.y*12+d.m-1;
  if(m<curMonth-3||m>=curMonth)continue;
  const raw=r.category||(r.kind==='payment'?'سود وام':r.kind==='transfer'?'کارمزد':r.kind==='expense'?'بدون دسته':B.types[r.kind]);
  const c=r.kind==='expense'?resolveCategory(state,'expense',raw):raw;
  buckets.set(c,B.cashAdd(buckets.get(c)||0,r.diff.expense));
 }
 const out=new Map();
 for(const [c,sum] of buckets)out.set(c,Math.round(sum/3));
 return out;
}

// ---- 2. Default Categories & Rename Resolution ----
const DEFAULT_CATS = {
 income:[
  {id:'inc_salary',name:'حقوق و دستمزد',icon:'income',color:'#0f766e'},
  {id:'inc_biz',name:'کسب‌وکار و خدمات',icon:'rate',color:'#2563eb'},
  {id:'inc_rent',name:'اجاره ملک',icon:'rent',color:'#15803d'},
  {id:'inc_profit',name:'سود سپرده و سرمایه‌گذاری',icon:'chart',color:'#0369a1'},
  {id:'inc_sale',name:'فروش کالا یا دارایی',icon:'sell',color:'#d97706'},
  {id:'inc_bonus',name:'هدیه، پاداش و یارانه',icon:'spark',color:'#7c3aed'},
  {id:'inc_other',name:'سایر درآمدها',icon:'more',color:'#526885'}
 ],
 expense:[
  {id:'exp_food',name:'سوپرمارکت و میوه',icon:'expense',color:'#0f766e'},
  {id:'exp_dining',name:'رستوران و کافه',icon:'spark',color:'#ea580c'},
  {id:'exp_home',name:'مسکن و اجاره',icon:'home',color:'#c2410c'},
  {id:'exp_bills',name:'قبوض و اینترنت',icon:'sms',color:'#0284c7'},
  {id:'exp_family',name:'خانواده و فرزندان',icon:'home',color:'#db2777'},
  {id:'exp_transport',name:'حمل‌ونقل و خودرو',icon:'transfer',color:'#4338ca'},
  {id:'exp_health',name:'سلامت و درمان',icon:'backup',color:'#be185d'},
  {id:'exp_shopping',name:'پوشاک و مراقبت شخصی',icon:'buy',color:'#7c3aed'},
  {id:'exp_houseware',name:'لوازم خانه و دیجیتال',icon:'device',color:'#0891b2'},
  {id:'exp_edu',name:'آموزش و کتاب',icon:'list',color:'#0369a1'},
  {id:'exp_leisure',name:'تفریح، ورزش و سفر',icon:'spark',color:'#15803d'},
  {id:'exp_gift',name:'هدیه و خیریه',icon:'income',color:'#b45309'},
  {id:'exp_debt',name:'اقساط و کارمزد بانکی',icon:'loan',color:'#b91c1c'},
  {id:'exp_other',name:'سایر هزینه‌ها',icon:'more',color:'#526885'}
 ]
};
const CAT_ICONS = ['expense','income','home','rent','buy','sell','transfer','rate','loan','sms','budget','spark','backup','calendar','device','chart','list','more'];

function resolveCategory(state,direction,name){
 const raw=String(name||'').trim();
 if(!raw)return '';
 const map=state?.categoryRenames?.[direction]||{};
 let cur=raw,seen=new Set();
 while(Object.hasOwn(map,cur)&&!seen.has(cur)){seen.add(cur);cur=map[cur]}
 return cur;
}
function mergedCategories(state,direction){
 const custom=state?.categories?.[direction]||{};
 const byName=new Map();
 for(const c of DEFAULT_CATS[direction]||[])byName.set(c.name,{...c,builtin:true});
 for(const c of Object.values(custom)){
  if(c&&c.active!==false)byName.set(c.name,{...c,builtin:false});
 }
 return [...byName.values()];
}

// ---- 3. Permissive Numeral Normalization, Expressions & Persian Words ----
function normInput(s){
 return String(s??'')
  .replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
  .replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  .replace(/٫/g,'.')
  .replace(/[−–—]/g,'-')
  .replace(/[٬،]/g,',')
  .trim();
}
function cleanNumText(s){
 return normInput(s).replace(/[,\s]/g,'');
}
function evalExpr(raw){
 const cleaned=normInput(raw).replace(/[,\s]/g,'');
 if(!cleaned)return null;
 if(!/^[+-]?\d+(?:\.\d{1,2})?(?:[+-]\d+(?:\.\d{1,2})?)*$/.test(cleaned))return null;
 const terms=cleaned.match(/[+-]?\d+(?:\.\d{1,2})?/g)||[];
 let rials=0n;
 for(const t of terms){
  const neg=t.startsWith('-');
  const body=t.replace(/^[+-]/,'');
  const [w,f='']=body.split('.');
  if(f.length>2)return null;
  const scaled=BigInt(w)*100n+BigInt(f.padEnd(2,'0'));
  rials+=neg?-scaled:scaled;
 }
 if(rials<=0n)return null;
 const val=Number(rials)/100;
 return Number.isFinite(val)?val:null;
}
function hasExprOp(raw){
 const t=normInput(raw);
 return /\d\s*[+-]\s*\d/.test(t);
}
function fmtCard(raw){
 const d=normInput(raw).replace(/\D/g,'').slice(0,16);
 return d.replace(/(.{4})(?=.)/g,'$1-');
}
function fmtExp(raw){
 const d=normInput(raw).replace(/\D/g,'').slice(0,4);
 return d.length>2?d.slice(0,2)+'/'+d.slice(2):d;
}
function fmtIban(raw){
 const s=normInput(raw).replace(/[\s-]/g,'').toUpperCase();
 if(!s)return '';
 if(/^IR/.test(s))return 'IR'+s.slice(2).replace(/\D/g,'').slice(0,24);
 const d=s.replace(/\D/g,'').slice(0,24);
 return d?'IR'+d:'';
}
function amtWords(value){
 const n=Number(value);
 if(!Number.isFinite(n)||n<=0)return '';
 const whole=Math.floor(n);
 const rial=Math.round((n-whole)*10);
 const units=[[1e12,'تریلیون'],[1e9,'میلیارد'],[1e6,'میلیون'],[1e3,'هزار'],[1,'']];
 const parts=[];
 let rest=whole;
 const faInt=x=>x.toLocaleString('fa-IR',{useGrouping:false});
 for(const [u,label] of units){
  if(rest>=u){
   const q=Math.floor(rest/u);
   rest%=u;
   parts.push(faInt(q)+(label?' '+label:''));
  }
 }
 let out=parts.join(' و ');
 if(whole>0)out+=' تومان';
 if(rial>0)out+=(out?' و ':'')+faInt(rial)+' ریال';
 return out;
}

// ---- 4. Hashtags Extraction ----
function extractTags(text){
 const s=String(text||'');
 const found=new Set();
 for(const m of s.matchAll(/#([\p{L}\p{N}_\u200c-]{1,24})/gu)){
  found.add(m[1].replace(/\u200c/g,'').toLowerCase());
 }
 return [...found];
}
function allTags(rows,limit=18){
 const counts=new Map();
 for(const r of rows||[]){
  for(const t of extractTags(r.note))counts.set(t,(counts.get(t)||0)+1);
 }
 return [...counts.entries()].sort((a,b)=>b[1]-a[1]).slice(0,limit).map(([k])=>k);
}

// ---- 5. SMS Keyword -> Category Rules Matching ----
const BUILTIN_SMS_HINTS = {
 expense:[
  {re:/اسنپ\s*فود|تپسی\s*فود|زودفود|رستوران|کافه|پیتزا|کباب|فست\s*فود|طباخی|آشپزی/,category:'رستوران و کافه'},
  {re:/اسنپ|تپسی|ماکسیم|پمپ\s*بنزین|جایگاه\s*سوخت|سوخت|عوارض|مترو|پارکینگ|تعمیرگاه|تعویض\s*روغن|کارواش/,category:'حمل‌ونقل و خودرو'},
  {re:/افق\s*کوروش|جانبو|هایپراستار|شهروند|رفاه\s*مارکت|سوپرمارکت|میوه|تره\s*بار|نانوایی|قصابی|پروتئین|لبنیات|شیرینی|قنادی/,category:'سوپرمارکت و میوه'},
  {re:/داروخانه|بیمارستان|درمانگاه|کلینیک|آزمایشگاه|پزشک|دندانپزشک|سونوگرافی|رادیولوژی/,category:'سلامت و درمان'},
  {re:/همراه\s*اول|ایرانسل|رایتل|شاتل|آسیاتک|مخابرات|قبض\s*(?:برق|گاز|آب|تلفن|موبایل)|بسته\s*اینترنت|شارژ\s*سیم/,category:'قبوض و اینترنت'},
  {re:/دیجی\s*کالا|باسلام|ترب|تکنولایف/,category:'لوازم خانه و دیجیتال'},
  {re:/شهریه|مدرسه|دانشگاه|کتابفروشی|آموزشگاه/,category:'آموزش و کتاب'},
  {re:/سینما|استخر|باشگاه|هتل|بلیط\s*(?:قطار|هواپیما|اتوبوس)|علی\s*بابا/,category:'تفریح، ورزش و سفر'},
  {re:/خیریه|محک|کمیته\s*امداد/,category:'هدیه و خیریه'}
 ],
 income:[
  {re:/سود\s*(?:سپرده|روزشمار|ماهانه|کوتاه\s*مدت|بلند\s*مدت|صندوق|سهام)/,category:'سود سپرده و سرمایه‌گذاری'},
  {re:/حقوق|دستمزد|کارانه|اضافه\s*کار/,category:'حقوق و دستمزد'},
  {re:/یارانه|معیشتی|بازگشت\s*وجه|استرداد/,category:'هدیه، پاداش و یارانه'}
 ]
};
function matchSmsRule(state,rawText,direction){
 const norm=s=>String(s||'').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/\u200c/g,' ').toLowerCase();
 const body=norm(rawText);
 const rules=Object.values(state?.smsRules||{}).filter(r=>r&&r.active!==false);
 for(const r of rules){
  if(r.direction&&r.direction!=='any'&&r.direction!==direction)continue;
  if(r.keyword&&body.includes(norm(r.keyword)))return r;
 }
 const hints=BUILTIN_SMS_HINTS[direction]||[];
 for(const h of hints){
  if(h.re.test(body))return {category:resolveCategory(state,direction,h.category),builtin:true};
 }
 return null;
}

// ---- 6. Budget Status & Pace Computation ----
function effectiveBudget(state,month,category){
 const bk=JSON.stringify([month,category]);
 if(state?.clearedBudgets?.[bk])return null;
 if(Object.hasOwn(state?.budgets||{},bk))return state.budgets[bk];
 if(Object.hasOwn(state?.defaultBudgets||{},category))return state.defaultBudgets[category];
 return null;
}
function budgetPace(spent,cap,month,now=B.localDay()){
 if(!(cap>0))return {pct:0,pace:0,status:'none',label:''};
 const pct=spent*100/cap;
 const curM=now.y*12+now.m-1;
 const totalDays=B.days(Math.floor(month/12),month%12+1);
 const elapsed=month===curM?Math.min(totalDays,Math.max(1,now.d)):month<curM?totalDays:0;
 const pace=totalDays?elapsed*100/totalDays:100;
 const status=pct>=100?'over':pct>=80?'warn':month===curM&&elapsed>=3&&pct>pace+15?'fast':'ok';
 const label=status==='over'?'عبور از سقف':status==='warn'?'نزدیک سقف (۸۰٪+)':status==='fast'?'سرعت خرج بالاتر از تقویم':'مناسب';
 return {pct,pace,status,label};
}

// ---- 7. JSON Bank Statement Parser & Deduplicator ----
function parseStatementDate(x){
 if(typeof x==='string'){
  const t=normInput(x).replace(/-/g,'/');
  const m=t.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if(m){return {y:+m[1],m:+m[2],d:+m[3]}}
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(x))return null;
  const calendar=new Date(x.slice(0,10)+'T00:00:00Z');
  if(!Number.isFinite(calendar.getTime()) || calendar.toISOString().slice(0,10)!==x.slice(0,10))return null;
  const iso=Date.parse(x);
  if(Number.isFinite(iso))return B.localDay(iso);
 }
 if(x && typeof x==='object' && !Array.isArray(x)){
  if(Object.hasOwn(x,'day') && Object.hasOwn(x,'d') && x.day!==x.d)return null;
  const d=Object.hasOwn(x,'day')?x.day:x.d;
  if([x.y,x.m,d].every(Number.isInteger))return {y:x.y,m:x.m,d};
 }
 return null;
}
function statementDay(r,index){
 const supplied=[];
 for(const field of ['date','jalali'])if(Object.hasOwn(r,field))supplied.push(r[field]);
 if(['y','m','day','d'].some(k=>Object.hasOwn(r,k)))supplied.push(r);
 let result;
 for(const value of supplied){
  const day=parseStatementDate(value);
  if(!day || day.y<1300 || day.y>=1500 || day.m<1 || day.m>12 || day.d<1 || day.d>B.days(day.y,day.m))
   throw Error('تاریخ ردیف '+index+' نامعتبر یا ناقص است.');
  if(result && (day.y!==result.y || day.m!==result.m || day.d!==result.d))
   throw Error('تاریخ‌های ردیف '+index+' متناقض‌اند. هیچ ردیفی ثبت نشد.');
  result=day;
 }
 if(!result)throw Error('تاریخ ردیف '+index+' مشخص نیست.');
 return result;
}
function statementKey(day, flow){
 return [day.y,day.m,day.d,flow].join('/');
}
function bankLegs(rows, account){
 const keys=new Set(), referenced=new Set(), references=new Map();
 for(const event of rows){
  const source=!account || event.account===account;
  const destination=!account || event.to===account;
  if(!source && !destination)continue;
  const day=B.localDay(event.at);
  const add=flow=>{
   const fingerprint=statementKey(day,flow);
   if(source && event.statementId){
    references.set(event.statementId,fingerprint);
    referenced.add(fingerprint);
   }else keys.add(fingerprint);
  };
  if(event.kind==='transfer'){
   if(destination)add(event.amount);
   if(source){
    add(-event.amount);
    if(event.fee){
     add(-event.fee);
     add(B.cashAdd(-event.amount,-event.fee));
    }
   }
  }else if(source && event.account){
   if(event.diff?.flow)add(event.diff.flow);
   else if(event.kind==='expense')add(-event.amount);
   else if(event.kind==='income')add(event.amount);
  }
 }
 return {keys,referenced,references};
}
function statementUnit(source, inherited, row){
 const label=row?'ردیف '+row:'فایل';
 let unit=inherited;
 for(const field of ['unit','currency']){
  if(!Object.hasOwn(source,field))continue;
  const text=String(source[field]).trim().toLowerCase().replaceAll('ي','ی');
  const resolved=['ریال','rial','irr'].includes(text)?'rial':
    ['تومان','toman','irt'].includes(text)?'toman':null;
  if(!resolved || (unit && unit!==resolved))throw Error('واحد نامعتبر یا متناقض در '+label+'؛ ریال یا تومان را صریح تعیین کنید.');
  unit=resolved;
 }
 if(row && !unit)throw Error('واحد '+label+' مشخص نیست. در فایل یا ردیف، unit را ریال یا تومان تعیین کنید.');
 return unit;
}
function statementRials(value,unit,label){
 const invalid=()=>{throw Error('مبلغ '+label+' نامعتبر یا خارج از دقت یک ریال است.')};
 if(typeof value!=='string' && typeof value!=='number')invalid();
 const text=normInput(value);
 if(text.length>32 || !/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(text))invalid();
 const [whole,fraction='']=text.replace(/^[+-]|,/g,'').split('.');
 const precision=unit==='rial'?0:1;
 if(/[1-9]/.test(fraction.slice(precision)))invalid();
 const magnitude=unit==='rial'?BigInt(whole):BigInt(whole)*10n+BigInt(fraction[0]||0);
 return text.startsWith('-')?-magnitude:magnitude;
}
function statementMovement(r,unit,index){
 const label='ردیف '+index;
 const amount=key=>statementRials(r[key],unit,label);
 const invalid=()=>{throw Error('مبلغ یا جهت '+label+' ناقص یا متناقض است.')};
 const fields=['amount','a'].filter(key=>Object.hasOwn(r,key));
 let value,side;
 if('credit' in r || 'debit' in r){
  const credit='credit' in r?amount('credit'):0n;
  const debit='debit' in r?amount('debit'):0n;
  if(fields.length || credit<0n || debit<0n || (credit>0n)===(debit>0n))invalid();
  value=credit-debit;
  side=credit?'income':'expense';
 }else{
  if(fields.length!==1)invalid();
  value=amount(fields[0]);
 }
 for(const field of ['direction','tp']){
  if(!Object.hasOwn(r,field))continue;
  const declared=r[field];
  if(!['income','expense'].includes(declared) || (side && side!==declared))invalid();
  side=declared;
 }
 if(value===0n || (value<0n && side==='income'))invalid();
 if(side==='expense' && value>0n)value=-value;
 return value;
}
// Check raw member names before JSON.parse can discard a prior occurrence.
// Keep money tokens as decimal strings even on engines without reviver context.source.
// JSON.parse remains the grammar validator, including for every escaped member name.
function readStatementText(text){
 if(typeof text!=='string')throw new SyntaxError();
 const scopes=[],parts=[];
 const money=new Set(['amount','a','credit','debit','total']);
 const number=/-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[Ee][+-]?\d+)?(?=[\t\n\r ,}\]]|$)/y;
 const skipSpace=i=>{
  while(i<text.length && /[\t\n\r ]/.test(text[i]))i++;
  return i;
 };
 let start=0;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='{'||c==='['){scopes.push(c==='{'?new Set():null);continue}
  if(c==='}'||c===']'){scopes.pop();continue}
  if(c!=='"')continue;
  const pos=i;
  while(++i<text.length && text[i]!=='"'){
   if(text[i]==='\\')i++;
  }
  if(i>=text.length)throw new SyntaxError();
  const colon=skipSpace(i+1);
  if(text[colon]!==':')continue;
  const keys=scopes.at(-1);
  if(!keys)throw new SyntaxError();
  const name=JSON.parse(text.slice(pos,i+1));
  if(keys.has(name))throw Error('نام فیلد تکراری در نویسهٔ '+(pos+1)+' فایل است. هیچ ردیفی ثبت نشد.');
  keys.add(name);
  if(!money.has(name))continue;
  const value=skipSpace(colon+1);
  number.lastIndex=value;
  const token=number.exec(text);
  if(token){
   parts.push(text.slice(start,value),'"',token[0],'"');
   start=number.lastIndex;
   i=start-1;
  }
 }
 if(!parts.length)return JSON.parse(text);
 parts.push(text.slice(start));
 return JSON.parse(parts.join(''));
}
function parseStatementJSON(text,existingRows=[],accountId=''){
 const data=readStatementText(text);

 const fields=['rows','transactions','statements'].filter(key=>data && Object.hasOwn(data,key));
 const list=Array.isArray(data)?data:fields.length===1 && Array.isArray(data[fields[0]])?data[fields[0]]:null;
 if(!list||!list.length)throw Error('ساختار فایل صورت‌حساب معتبر نیست یا خالی است.');
 if(list.length>2000)throw Error('حداکثر ۲۰۰۰ ردیف در هر فایل صورت‌حساب مجاز است.');
 if(Object.hasOwn(data,'count') && data.count!==list.length)throw Error('تعداد ردیف‌ها با تعداد اعلام‌شده برابر نیست.');
 let total=0n;
 const unit=statementUnit(data);
 const legs=bankLegs(existingRows,accountId);
 const out=[];
 for(let i=0;i<list.length;i++){
  const r=list[i];
  if(!r||typeof r!=='object'||Array.isArray(r))throw Error('ردیف '+(i+1)+' ناقص است.');
  const dateObj=statementDay(r,i+1);
  const rowUnit=statementUnit(r,unit,i+1);
  const movement=statementMovement(r,rowUnit,i+1);
  const dir=movement>0n?'income':'expense';
  let absToman;
  try{absToman=B.fromRials(movement>0n?movement:-movement)}
  catch{throw Error('مبلغ ردیف '+(i+1)+' خارج از دقت یک ریال است.')}
  total+=movement;
  const note=String(r.note??r.dsc??r.description??'').trim().slice(0,72);
  const category=String(r.category??r.cat??'').trim().slice(0,40);
  const fingerprint=statementKey(dateObj,dir==='income'?absToman:-absToman);
  const statementId=r.id===undefined?'':String(r.id).trim();
  if(r.id!==undefined && (!(typeof r.id==='string'||Number.isSafeInteger(r.id)) ||
     !statementId || statementId.length>128 || /[\x00-\x1f]/.test(statementId)))
   throw Error('شناسهٔ ردیف '+(i+1)+' معتبر نیست.');
  const exact=!!statementId && legs.references.has(statementId);
  if(exact && legs.references.get(statementId)!==fingerprint)
   throw Error('مبلغ، جهت یا تاریخ شناسهٔ تکراری در ردیف '+(i+1)+' متفاوت است.');
  const dup=exact || legs.keys.has(fingerprint) || (!statementId && legs.referenced.has(fingerprint));
  if(statementId){
   legs.references.set(statementId,fingerprint);
   legs.referenced.add(fingerprint);
  }else legs.keys.add(fingerprint);
  out.push({index:i+1,date:dateObj,direction:dir,amount:absToman,note,category,statementId,exact,duplicate:dup});
 }
 if(Object.hasOwn(data,'total')){
  if(!unit || total!==statementRials(data.total,unit,'جمع فایل'))
   throw Error('جمع خالص ردیف‌ها با مبلغ اعلام‌شدهٔ فایل برابر نیست. واحد فایل را هم بررسی کنید.');
 }
 return out;
}

// Calendar days, independent of host timezone, including the last day of Esfand.
function dayGap(now,date){
 if(date.y<now.y)return -dayGap(date,now);
 const ordinal=d=>(d.m<=6?(d.m-1)*31:186+(d.m-7)*30)+d.d;
 let gap=ordinal(date)-ordinal(now);
 for(let y=now.y;y<date.y;y++)gap+=336+B.days(y,12);
 return gap;
}
// Projections only. A future occurrence never creates a journal entry or
// changes which month can be posted by the recurring editor.
function recurringWindow(s,now,limit){
 const start=now.y*12+now.m-1,rows=[];
 let offset=1-now.d;
 for(let month=start;offset<=limit;month++){
  const y=Math.floor(month/12),m=month%12+1,length=B.days(y,m);
  for(const rule of Object.values(s.recurring||{})){
   if(rule.active===false||s.recurringDone?.[rule.id]?.[month])continue;
   const d=Math.min(rule.day,length),gap=offset+d-1;
   if(gap<=limit)rows.push({rule,date:{y,m,d},gap,month,future:month!==start});
  }
  offset+=length;
 }
 return rows;
}

// ---- 8. 4-Horizon Liquidity Stress-Test Calculator ----
function liquidityAccounts(s){
 return Object.keys(s.accounts).filter(id=>s.propertyMirror!==id&&!s.mergedAccounts?.[id]);
}
function bankCash(s,ids){
 return ids.filter(id=>!s.investments?.[id]).reduce((cash,id)=>B.cashAdd(cash,s.cash[id]||0),0);
}
function liquidityDues(s,now,limit){
 const dues=[];
 for(const l of Object.values(s.loans)){
  for(const item of l.schedule||[]){
   const left=item.amount-item.paid;
   if(left<=0)continue;
   const gap=dayGap(now,item.date);
   if(gap<=limit)dues.push({label:'قسط '+l.name,date:item.date,left,gap});
  }
 }
 for(const {rule,date,gap} of recurringWindow(s,now,limit)){
  if(rule.direction==='expense')dues.push({label:'تکراری '+rule.name,date,left:rule.amount,gap});
 }
 return dues.sort((a,b)=>a.gap-b.gap);
}
function cashAfterDues(cash,dues,days){
 // A fractional subtotal may be too large for exact tomans even when the final sum fits.
 let dueRials=0n;
 for(const d of dues)if(d.gap<=days)dueRials+=B.toRials(d.left);
 return {dueSum:B.fromRials(dueRials),cashLessDues:B.fromRials(B.toRials(cash)-dueRials)};
}
// Today's cash remains useful even when an upcoming payment total is out of range.
function homeLiquidity(s,now){
 const cash=previewAmount(()=>bankCash(s,liquidityAccounts(s)));
 const dues=liquidityDues(s,now,7);
 const week=cash==null?null:previewAmount(()=>cashAfterDues(cash,dues,7));
 return {cash,dues,week};
}
function computeLiquidityPlan(book,prices={},now=B.localDay()){
 const s=book.state;
 const horizonList=[0,1,7,30];
 const labels=['فوری (امروز)','تا فردا','تا یک هفته','تا یک ماه'];
 const buckets={0:0,1:0,7:0,30:0,31:0};
 const ids=liquidityAccounts(s),cash=bankCash(s,ids);
 let unpricedCount=0;
 const items=[];
 for(const id of ids){
  const name=s.accounts[id];
  const bal=s.cash[id]||0;
  const meta=s.accountMeta?.[id]||{};
  const isInv=!!s.investments?.[id];
  if(!isInv){
   items.push({name,kind:'bank',value:bal,horizon:0,note:'وجه نقد'});
  }else{
   const h=B.validHorizons.includes(meta.horizon)?meta.horizon:31;
   let val=bal,source='ارزش دفتری';
   if(meta.assetCode&&meta.assetUnits){
    const q=prices[meta.assetCode];
    if(q>0){
     const qty=meta.assetUnits/1000;
     const usd=prices.USD||0;
     val=meta.assetCode==='BTC'?(usd?Math.round(qty*q*usd):null):Math.round(qty*q);
     source=val!=null?'نرخ روز':'نیازمند نرخ دلار';
    }else{val=null;source='بدون نرخ روز'}
   }
   if(val==null){unpricedCount++;items.push({name,kind:'invest',value:null,horizon:h,note:source})}
   else{
    buckets[h]=B.cashAdd(buckets[h],val);
    items.push({name,kind:'invest',value:val,horizon:h,note:source});
   }
  }
 }
 // Add FX holdings into 1-day convertible bucket (conservative)
 for(const c of Object.keys(B.names)){
  if(!s.qty[c])continue;
  const fxv=B.fxValue(s,c);
  buckets[1]=B.cashAdd(buckets[1],fxv);
  items.push({name:B.names[c],kind:'fx',value:fxv,horizon:1,note:'ارز نقدی'});
 }
 const dues=liquidityDues(s,now,30);
 const deposits=B.totals(s).deposits;
 const living=s.wealthConfig?.monthlyLiving;
 const rows=horizonList.map((n,i)=>{
  const {dueSum,cashLessDues}=cashAfterDues(cash,dues,n);
  const convertible=horizonList.filter(k=>k>0&&k<=n).reduce((a,k)=>B.cashAdd(a,buckets[k]),0);
  const livingCost=Number.isSafeInteger(living)&&living>=0?Math.ceil(living*n/30):null;
  const scenario=livingCost==null?null:B.cashAdd(B.cashAdd(cash,convertible),-B.cashAdd(dueSum,livingCost));
  const afterDeposits=scenario==null?null:B.cashAdd(scenario,-deposits);
  return {days:n,label:labels[i],cash,convertible,dueSum,livingCost,cashLessDues,scenario,afterDeposits};
 });
 return {cash,deposits,living,unpricedCount,rows,items,dues};
}

// ---- 9. Sarmaye AI Client-Side Projection Tables ----
function buildAiTables(book,scope='summary',prices={}){
 const s=book.state,t=B.totals(s),now=B.localDay();
 const stamp=new Date().toISOString();
 const liq=previewLiquidity(book,prices,now);
 const monthlyMap=new Map();
 for(const r of book.rows){
  const d=B.localDay(r.at),key=d.y+'-'+String(d.m).padStart(2,'0');
  if(!monthlyMap.has(key))monthlyMap.set(key,{income:0,expense:0,current:0,durable:0,installments:0});
  const m=monthlyMap.get(key);
  if(r.diff.income)m.income=B.cashAdd(m.income,r.diff.income);
  if(r.diff.expense){
   m.expense=B.cashAdd(m.expense,r.diff.expense);
   if(r.kind==='expense'){
    if(r.expenseUse==='durable')m.durable=B.cashAdd(m.durable,r.diff.expense);
    else m.current=B.cashAdd(m.current,r.diff.expense);
   }
  }
  if(r.kind==='payment')m.installments=B.cashAdd(m.installments,r.amount);
 }
 const tables={
  Meta:[
   ['key','value'],
   ['schema','sarmaye-plus/1'],
   ['snapshot_utc',stamp],
   ['jalali_date',[now.y,now.m,now.d].join('/')],
   ['scope',scope],
   ['unit','TOMAN'],
   ['unknown_loan_principal',t.unknown>0],
   ['event_count',book.rows.length]
  ],
  Summary:[
   ['metric','value_toman'],
   ['cash',t.cash],['fx',t.foreign],['property',t.property],['gross',t.gross],
   ['loan_principal',t.principal],['deposits',t.deposits],['partner_due',t.partners],
   ['debt',t.debt],['net_worth',t.net],['total_income',s.income],['total_expense',s.expense]
  ],
  Monthly:[
   ['month_j','income','expense','current_expense','durable_expense','loan_installments'],
   ...[...monthlyMap.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([k,m])=>[k,m.income,m.expense,m.current,m.durable,m.installments])
  ],
  Accounts:[
   ['name','type','balance_toman','archived'],
   ...Object.entries(s.accounts).map(([id,name])=>[name,s.investments?.[id]?'investment':'bank',s.cash[id]||0,!!s.archivedAccounts?.[id]])
  ],
  Properties:[
   ['name','type','share_pct','value_toman','held_deposit_me','held_deposit_partner','monthly_rent','excluded'],
   ...Object.entries(s.places).map(([id,name])=>[
    name,B.propertyTypes[s.propertyTypes[id]]||s.propertyTypes[id]||'',
    s.owners[id]?.share??100,s.value[id]||0,s.held[id]||0,s.partnerHeld?.[id]||0,
    s.leases[id]?.monthly||0,!!s.placeMeta?.[id]?.excludeWealth
   ])
  ],
  FX:[
   ['currency','units','basis_toman','value_toman','realized_gain'],
   ...Object.keys(B.names).filter(c=>s.qty[c]||s.realized[c]).map(c=>[c,s.qty[c]/100,s.basis[c],B.fxValue(s,c),s.realized[c]])
  ],
  Loans:[
   ['name','principal_remaining','total_remaining','next_due'],
   ...Object.values(s.loans).map(l=>{
    const p=B.period(l,now);
    return [l.name,l.principal,p.left,p.next?[p.next.y,p.next.m,p.next.d].join('/'):''];
   })
  ],
  Liquidity:[
   ['horizon_days','cash','convertible','due_total','living_scenario','cash_less_dues','scenario_balance','after_deposits'],
   ...(liq?.rows||[]).map(r=>[r.days,r.cash,r.convertible,r.dueSum,r.livingCost,r.cashLessDues,r.scenario,r.afterDeposits])
  ]
 };
 if(!liq)tables.Meta.push(['liquidity_status','out_of_range']);
 if(scope==='full'){
  tables.Transactions=[
   ['date_j','kind','account','amount','income','expense','category','note'],
   ...book.rows.map(r=>{
    const d=B.localDay(r.at);
    return [[d.y,d.m,d.d].join('/'),r.kind,s.accounts[r.account]||'',r.amount,r.diff.income||0,r.diff.expense||0,r.category||'',r.note||''];
   })
  ];
 }
 return tables;
}

const AI_PROMPT = 'تو Sarmaye AI هستی. گزارش مالی پیوست‌شده (نسخه sarmaye-plus/1) را به وقت تهران و بر حسب تومان تحلیل کن. ابتدا وضعیت snapshot_utc، تاریخ شمسی، دامنه (summary/full) و پرچم unknown_loan_principal را اعلام کن. اگر بدهی اصل وام نامعلوم است، خالص دارایی را قطعی ندان. انتقال بین حساب‌ها درآمد یا هزینه نیست؛ سود وام در هزینه آمده و اصل وام جداست. جدول Liquidity بر پایه سناریوی بدون درآمد تازه است. سپس روند درآمد/هزینه ماهانه، نسبت پس‌انداز، فشار اقساط و نقدینگی و ریسک ودیعه‌ها را به فارسی دقیق و ساختاریافته گزارش بده و پیشنهادهای عملی اولویت‌بندی‌شده ارائه کن.';

// ---- 10. Browser UI Helpers (only invoked in browser context) ----
function unitPriceMap(){
 const out={};
 try{
  const cached=JSON.parse(localStorage.getItem('plus.market.1.prices')||'{}')||{};
  for(const [c,q] of Object.entries(cached)){if(q?.amount>0&&!q.conflict)out[c]=q.amount}
 }catch{}
 for(const [c,q] of Object.entries(all?.state?.wealthConfig?.manualQuotes||{})){
  if(q?.price>0)out[c]=q.price;
 }
 return out;
}

function liveAccountValue(id){
 const meta=all.state.accountMeta?.[id];
 if(!meta?.assetCode||!meta?.assetUnits)return null;
 const prices=unitPriceMap(),q=prices[meta.assetCode];
 if(!(q>0))return null;
 const qty=meta.assetUnits/1000;
 if(meta.assetCode==='BTC')return prices.USD>0?Math.round(qty*q*prices.USD):null;
 return Math.round(qty*q);
}

function openAccountEdit(id){
 const s=all.state,meta=s.accountMeta?.[id]||{},isInv=!!s.investments?.[id];
 const bankOpts=Object.fromEntries(BANKS.map(b=>[b.id,b.name]));
 show('ویرایش حساب · '+accounts[id],'<form id="accEditForm">'+
  '<label>نام حساب<input required name="name" maxlength="48" value="'+esc(s.accounts[id])+'"></label>'+
  select('bank','بانک یا مؤسسه',bankOpts,meta.bank||'other')+
  '<div class="fieldPair">'+
   '<label>شماره کارت<input name="card" dir="ltr" inputmode="numeric" maxlength="19" placeholder="6037-xxxx-xxxx-xxxx" value="'+esc(fmtCard(meta.card||''))+'"></label>'+
   '<label>انقضا (سال/ماه)<input name="expiry" dir="ltr" inputmode="numeric" maxlength="5" placeholder="06/09" value="'+esc(meta.expiry||'')+'"></label>'+
  '</div>'+
  '<label>شماره شبا<input name="iban" dir="ltr" maxlength="26" placeholder="IR..." value="'+esc(meta.iban||'')+'"></label>'+
  '<label>شماره حساب<input name="accountNo" dir="ltr" maxlength="36" value="'+esc(meta.accountNo||'')+'"></label>'+
  '<div class="colorSwatches" role="radiogroup" aria-label="رنگ کارت">'+
   CARD_COLORS.map(c=>'<button type="button" class="swatch '+((meta.color||bankInfo(meta.bank).color)===c?'on':'')+'" data-color="'+c+'" style="background:'+c+'" aria-label="رنگ '+c+'"></button>').join('')+
  '</div><input type="hidden" name="color" value="'+esc(meta.color||bankInfo(meta.bank).color)+'">'+
  '<label class="checkLine mt"><input type="checkbox" name="investment" '+(isInv?'checked':'')+'>حساب سرمایه‌گذاری</label>'+
  '<div id="invMeta" '+(isInv?'':'hidden')+'>'+
   select('assetCode','واحد دارایی',ASSET_LABELS,meta.assetCode||'')+
   number('assetUnits','تعداد یا وزن (مثلاً گرم طلا یا تعداد سکه)',meta.assetUnits?fa(meta.assetUnits/1000):'',true)+
   select('horizon','سرعت نقدشوندگی',Object.fromEntries(Object.entries(HORIZONS).map(([k,v])=>[k,v])),String(meta.horizon??31))+
  '</div>'+
  '<label class="checkLine mt"><input type="checkbox" name="archived" '+(s.archivedAccounts?.[id]?'checked':'')+'>بایگانی (مخفی در فهرست‌های ثبت جدید)</label>'+
  '<p id="problem" class="neg" role="alert"></p>'+
  '<button class="primary full mt" type="submit">ذخیرهٔ مشخصات</button></form>');
 const f=$('#accEditForm');
 f.querySelectorAll('[data-color]').forEach(btn=>btn.onclick=()=>{
  f.elements.color.value=btn.dataset.color;
  f.querySelectorAll('.swatch').forEach(x=>x.classList.toggle('on',x===btn));
 });
 f.elements.card.oninput=()=>{f.elements.card.value=fmtCard(f.elements.card.value)};
 f.elements.expiry.oninput=()=>{f.elements.expiry.value=fmtExp(f.elements.expiry.value)};
 f.elements.iban.oninput=()=>{f.elements.iban.value=fmtIban(f.elements.iban.value)};
 f.elements.investment.onchange=()=>{$('#invMeta').hidden=!f.elements.investment.checked};
 f.onsubmit=async ev=>{
  ev.preventDefault();
  try{
   const v=new FormData(f);
   const rawUnits=normInput(v.get('assetUnits')||'').replace(/[,\s]/g,'');
   let assetUnits=null;
   if(f.elements.investment.checked&&v.get('assetCode')&&rawUnits){
    const u=Number(rawUnits);
    if(!Number.isFinite(u)||u<=0)throw Error('تعداد یا وزن نامعتبر است.');
    assetUnits=Math.round(u*1000);
   }
   const e={
    id:crypto.randomUUID(),kind:'accountMeta',at:atNow(),account:id,amount:0,
    name:String(v.get('name')).trim(),
    role:f.elements.investment.checked?'investment':'bank',
    archived:f.elements.archived.checked,
    bank:String(v.get('bank')),
    card:String(v.get('card')||'').replace(/[\s-]/g,''),
    expiry:String(v.get('expiry')||'').trim(),
    iban:String(v.get('iban')||'').replace(/[\s-]/g,'').toUpperCase(),
    accountNo:String(v.get('accountNo')||'').trim(),
    color:String(v.get('color')||''),
    assetCode:f.elements.investment.checked?String(v.get('assetCode')||''):'',
    assetUnits:f.elements.investment.checked?assetUnits:null,
    horizon:f.elements.investment.checked?Number(v.get('horizon')):0
   };
   await save([...record.events,e]);render();inspect('account',id);toast('مشخصات حساب ذخیره شد.');
  }catch(err){$('#problem').textContent=err.message}
 };
}

function openBalanceAdjust(id,suggestedActual=null){
 const cur=all.state.cash[id]||0;
 const initVal=suggestedActual!=null&&Number.isFinite(suggestedActual)?suggestedActual:cur;
 show('تطبیق و اصلاح مانده · '+accounts[id],'<form id="balAdjForm">'+
  (suggestedActual!=null?'<p class="smsWarn">ماندهٔ پیشنهادی از آخرین پیامک بانک پر شد. پیش از ثبت بررسی کنید.</p>':'')+
  row('ماندهٔ فعلی دفتر',money(cur)+' تومان')+
  number('actual','موجودی واقعی طبق بانک (تومان)',fa(initVal),true)+
  select('reason','نوع ثبت اختلاف',{opening:'اصلاح ماندهٔ مبنا (بدون اثر بر درآمد و هزینه)',operating:'ثبت به عنوان درآمد یا هزینهٔ دوره'},'opening')+
  dateInput('when','تاریخ شمسی')+
  '<label>یادداشت<input name="note" maxlength="72" placeholder="مثلاً تطبیق با صورت‌حساب بانک"></label>'+
  '<div class="preview" id="effect"></div><p id="problem" class="neg" role="alert"></p>'+
  '<button class="primary full mt" type="submit">ثبت اصلاح مانده</button></form>');
 const f=$('#balAdjForm'),out=$('#effect');
 const build=()=>{
  const actual=parseCash(f.elements.actual.value);
  const diff=Book.cashAdd(actual,-cur);
  if(diff===0)return {diff:0};
  const at=atNow();
  return {diff,event:{id:crypto.randomUUID(),kind:'balanceAdjust',at,effective:dated(f.elements.when.value,at),account:id,amount:Math.abs(diff),direction:diff>0?'income':'expense',reason:f.elements.reason.value,note:f.elements.note.value.trim()}};
 };
 f.oninput=ev=>{
  formatNumber(ev.target);
  try{const {diff}=build();out.innerHTML=diff===0?row('اختلاف','۰ (هم‌خوان است)'):row('تغییر مانده',signed(diff)+' تومان')}
  catch(e){out.textContent=e.message}
 };
 f.oninput({target:f.elements.actual});
 f.onsubmit=async ev=>{
  ev.preventDefault();
  try{
   const {diff,event}=build();
   if(diff===0)throw Error('ماندهٔ دفتر با موجودی واردشده برابر است.');
   await save([...record.events,event]);render();inspect('account',id);toast('مانده اصلاح شد.');
  }catch(e){$('#problem').textContent=e.message}
 };
}

function openAccountMerge(id){
 const s=all.state;
 const targets=Object.fromEntries(Object.entries(s.accounts).filter(([k])=>k!==id&&!s.mergedAccounts?.[k]&&s.propertyMirror!==k).map(([k,v])=>[k,esc(v)]));
 if(!Object.keys(targets).length)return toast('حساب مقصد دیگری وجود ندارد.');
 const bal=s.cash[id]||0;
 const txCount=all.rows.filter(e=>!(e.id===id&&e.kind==='newAccount')&&!(e.account===id&&e.kind==='accountMeta')&&(e.account===id||e.to===id)).length;
 const recDeps=Object.values(s.recurring||{}).filter(r=>r.account===id);
 const smsDeps=Object.values(s.smsRules||{}).filter(r=>r.account===id);
 show('ادغام حساب · '+accounts[id],'<form id="mergeForm">'+
  '<p class="rt">کل ماندهٔ فعلی به حساب مقصد منتقل می‌شود و این حساب بایگانی می‌گردد. سوابق قبلی برای حسابرسی باقی می‌مانند.</p>'+
  select('to','حساب مقصد',targets)+
  '<div id="mergePreview" class="preview"></div>'+
  (recDeps.length+smsDeps.length?'<label class="checkLine"><input type="checkbox" name="migrateRules" checked>انتقال خودکار '+fa(recDeps.length+smsDeps.length)+' قاعدهٔ تکراری و پیامک به حساب مقصد</label>':'')+
  '<p id="problem" class="neg" role="alert"></p>'+
  '<button class="primary full mt" type="submit">تأیید و ادغام</button></form>');
 const f=$('#mergeForm');
 const drawPrev=()=>{
  const to=f.elements.to.value,destBal=s.cash[to]||0;
  $('#mergePreview').innerHTML=
   row('ماندهٔ فعلی مبدأ',money(bal)+' تومان')+
   row('ماندهٔ فعلی مقصد',money(destBal)+' تومان')+
   row('ماندهٔ مقصد پس از ادغام',money(Book.cashAdd(destBal,bal))+' تومان')+
   row('سوابق محفوظ در تاریخچه',fa(txCount)+' ثبت')+
   (recDeps.length?row('تراکنش‌های تکراری متصل',fa(recDeps.length)+' مورد'):'')+
   (smsDeps.length?row('قواعد پیامک متصل',fa(smsDeps.length)+' مورد'):'');
 };
 f.elements.to.onchange=drawPrev;drawPrev();
 f.onsubmit=async ev=>{
  ev.preventDefault();
  try{
   const to=f.elements.to.value,at=atNow();
   const batch=[{id:crypto.randomUUID(),kind:'mergeAccount',at,account:id,to,amount:bal}];
   if(f.elements.migrateRules?.checked){
    for(const r of recDeps)batch.push({id:crypto.randomUUID(),kind:'recurring',at,ruleId:r.id,name:r.name,direction:r.direction,amount:r.amount,day:r.day,account:to,category:r.category||'',note:r.note||'',active:r.active!==false});
    for(const r of smsDeps)batch.push({id:crypto.randomUUID(),kind:'smsRule',at,amount:0,ruleId:r.id,keyword:r.keyword,direction:r.direction||'any',category:r.category,account:to,active:r.active!==false});
   }
   await save([...record.events,...batch]);modal.close();render();toast('حساب ادغام شد.');
  }catch(err){$('#problem').textContent=err.message}
 };
}

function openCategories(direction='expense'){
 const list=mergedCategories(all.state,direction);
 show('مدیریت دسته‌بندی‌ها',
  '<div class="smsTabs">'+['expense','income'].map(d=>'<button type="button" data-cat-tab="'+d+'" aria-pressed="'+(d===direction)+'">'+(d==='expense'?'هزینه':'درآمد')+'</button>').join('')+'</div>'+
  '<div class="catList">'+list.map(c=>'<div class="line catRow"><span class="right"><span class="badge" style="background:'+esc(c.color)+'22;color:'+esc(c.color)+'">'+I(icons[c.icon]?c.icon:'more',18)+'</span><b>'+esc(c.name)+'</b></span><span class="right">'+
   '<button type="button" class="plain" data-edit-cat="'+esc(c.id)+'">ویرایش</button>'+
   (c.builtin?'':'<button type="button" class="plain neg" data-del-cat="'+esc(c.id)+'">حذف</button>')+'</span></div>').join('')+'</div>'+
  '<form id="catForm" class="mt"><h3>دستهٔ جدید</h3>'+
  '<input type="hidden" name="catId" value=""><input type="hidden" name="prevName" value="">'+
  '<label>نام دسته<input required name="name" maxlength="40" placeholder="مثلاً کافه و رستوران"></label>'+
  '<div class="groupLabel">آیکون</div><div class="iconGrid">'+CAT_ICONS.map(ic=>'<button type="button" class="iconPick '+(ic==='more'?'on':'')+'" data-ic="'+ic+'" aria-label="'+ic+'">'+I(ic,18)+'</button>').join('')+'</div><input type="hidden" name="icon" value="more">'+
  '<div class="groupLabel">رنگ</div><div class="colorSwatches">'+CARD_COLORS.map((col,i)=>'<button type="button" class="swatch '+(i===0?'on':'')+'" data-color="'+col+'" style="background:'+col+'" aria-label="'+col+'"></button>').join('')+'</div><input type="hidden" name="color" value="'+CARD_COLORS[0]+'">'+
  '<p id="problem" class="neg" role="alert"></p><button class="primary full mt" type="submit">ذخیرهٔ دسته</button></form>');
 const f=$('#catForm');
 modal.querySelectorAll('[data-cat-tab]').forEach(b=>b.onclick=()=>openCategories(b.dataset.catTab));
 modal.querySelectorAll('[data-ic]').forEach(b=>b.onclick=()=>{
  f.elements.icon.value=b.dataset.ic;
  modal.querySelectorAll('[data-ic]').forEach(x=>x.classList.toggle('on',x===b));
 });
 modal.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{
  f.elements.color.value=b.dataset.color;
  modal.querySelectorAll('[data-color]').forEach(x=>x.classList.toggle('on',x===b));
 });
 modal.querySelectorAll('[data-edit-cat]').forEach(b=>b.onclick=()=>{
  const c=list.find(x=>x.id===b.dataset.editCat);if(!c)return;
  f.elements.catId.value=c.id;f.elements.prevName.value=c.name;
  f.elements.name.value=c.name;f.elements.icon.value=c.icon||'more';f.elements.color.value=c.color||CARD_COLORS[0];
  modal.querySelectorAll('[data-ic]').forEach(x=>x.classList.toggle('on',x.dataset.ic===f.elements.icon.value));
  modal.querySelectorAll('[data-color]').forEach(x=>x.classList.toggle('on',x.dataset.color===f.elements.color.value));
  f.querySelector('h3').textContent='ویرایش دسته: '+c.name;f.elements.name.focus();
 });
 modal.querySelectorAll('[data-del-cat]').forEach(b=>b.onclick=async()=>{
  const id=b.dataset.delCat;
  try{
   await save([...record.events,{id:crypto.randomUUID(),kind:'categoryConfig',at:atNow(),amount:0,direction,catId:id,deleted:true}]);
   render();openCategories(direction);
  }catch(e){toast(e.message)}
 });
 f.onsubmit=async ev=>{
  ev.preventDefault();
  try{
   const cid=f.elements.catId.value||('cat_'+crypto.randomUUID().slice(0,8));
   await save([...record.events,{id:crypto.randomUUID(),kind:'categoryConfig',at:atNow(),amount:0,direction,catId:cid,name:f.elements.name.value.trim(),previousName:f.elements.prevName.value||undefined,icon:f.elements.icon.value,color:f.elements.color.value}]);
   render();openCategories(direction);toast('دسته ذخیره شد.');
  }catch(e){$('#problem').textContent=e.message}
 };
}

function openRecurring(editId=''){
 const s=all.state,now=Book.localDay(),curM=now.y*12+now.m-1;
 const rules=Object.values(s.recurring||{});
 const editing=editId?s.recurring?.[editId]:null;
 const accOpts={'':'انتخاب هنگام ثبت',...Object.fromEntries(Object.entries(accounts).filter(([k])=>!s.archivedAccounts?.[k]&&!s.mergedAccounts?.[k]))};
 show('تراکنش‌های تکراری و قبوض ماهانه',
  (rules.length?'<div class="recList">'+rules.map(r=>{
   const done=s.recurringDone?.[r.id]?.[curM];
   const status=r.active===false?'غیرفعال':done==='skipped'?'ردشده این ماه':done?'ثبت‌شده این ماه':now.d>=r.day?'سررسیدشده':'روز '+fa(r.day);
   return '<div class="preview"><div class="between"><b>'+esc(r.name)+'</b><small class="'+(status==='سررسیدشده'?'neg':'')+'">'+status+'</small></div>'+
    row((r.direction==='income'?'درآمد':'هزینه')+(r.category?' · '+esc(r.category):''),money(r.amount)+' تومان')+
    '<div class="actions">'+
     (!done&&r.active!==false?'<button type="button" class="primary" data-rec-post="'+r.id+'">ثبت این ماه</button><button type="button" class="secondary" data-rec-skip="'+r.id+'">رد این ماه</button>':'')+
     '<button type="button" class="secondary" data-rec-edit="'+r.id+'">ویرایش</button>'+
     '<button type="button" class="danger" data-rec-del="'+r.id+'">حذف</button>'+
    '</div></div>';
  }).join('')+'</div>':'<p class="rt">هنوز تراکنش تکراری ثبت نشده است.</p>')+
  '<form id="recForm" class="mt"><h3>'+(editing?'ویرایش مورد تکراری':'افزودن مورد تکراری')+'</h3>'+
  '<label>عنوان<input required name="name" maxlength="48" placeholder="مثلاً قبض برق، اینترنت، حقوق" value="'+esc(editing?.name||'')+'"></label>'+
  '<div class="fieldPair">'+select('direction','نوع',{expense:'هزینه',income:'درآمد'},editing?.direction||'expense')+number('day','روز سررسید (۱ تا ۳۱)',editing?fa(editing.day):'1')+'</div>'+
  number('amount','مبلغ به تومان',editing?fa(editing.amount):'',true)+
  select('account','حساب پیش‌فرض',accOpts,editing?.account||'')+
  '<label>دسته<input name="category" list="usedCats" maxlength="40" value="'+esc(editing?.category||'')+'"></label>'+
  '<label>یادداشت<input name="note" maxlength="72" value="'+esc(editing?.note||'')+'"></label>'+
  '<label class="checkLine"><input type="checkbox" name="active" '+(editing?.active===false?'':'checked')+'>فعال</label>'+
  '<p id="problem" class="neg" role="alert"></p><button class="primary full mt" type="submit">'+(editing?'ذخیرهٔ تغییرات':'افزودن تکراری')+'</button></form>');
 const f=$('#recForm');
 modal.querySelectorAll('[data-rec-edit]').forEach(b=>b.onclick=()=>openRecurring(b.dataset.recEdit));
 modal.querySelectorAll('[data-rec-skip]').forEach(b=>b.onclick=async()=>{
  try{
   await save([...record.events,{id:crypto.randomUUID(),kind:'recurringSkip',at:atNow(),amount:0,ruleId:b.dataset.recSkip,month:curM}]);
   render();openRecurring();toast('این نوبت رد شد.');
  }catch(e){toast(e.message)}
 });
 modal.querySelectorAll('[data-rec-del]').forEach(b=>b.onclick=async()=>{
  try{
   await save([...record.events,{id:crypto.randomUUID(),kind:'recurring',at:atNow(),amount:0,ruleId:b.dataset.recDel,deleted:true}]);
   render();openRecurring();toast('حذف شد.');
  }catch(e){toast(e.message)}
 });
 modal.querySelectorAll('[data-rec-post]').forEach(b=>b.onclick=async()=>{
  const r=s.recurring[b.dataset.recPost];if(!r)return;
  if(r.account&&(s.archivedAccounts?.[r.account]||s.mergedAccounts?.[r.account]))
   return toast('حساب پیش‌فرض بایگانی یا ادغام شده است. پیش از ثبت، حساب فعال را در ویرایش انتخاب کنید.');
  const acc=r.account||Object.keys(accounts).find(k=>!s.archivedAccounts?.[k]&&!s.mergedAccounts?.[k]);
  if(!acc)return needs('newAccount','ابتدا یک حساب بسازید.');
  try{
   await save([...record.events,{id:crypto.randomUUID(),kind:r.direction,at:atNow(),account:acc,amount:r.amount,category:r.category||undefined,note:r.note||r.name,recurringId:r.id,recurringMonth:curM}]);
   render();openRecurring();toast('تراکنش این ماه ثبت شد.');
  }catch(e){toast(e.message)}
 });
 f.onsubmit=async ev=>{
  ev.preventDefault();
  try{
   const v=new FormData(f),day=parse(String(v.get('day')));
   const amount=parseCash(String(v.get('amount')));
   const e={id:crypto.randomUUID(),kind:'recurring',at:atNow(),ruleId:editing?.id||('rec_'+crypto.randomUUID().slice(0,8)),name:String(v.get('name')).trim(),direction:String(v.get('direction')),day,amount,account:String(v.get('account')||''),category:String(v.get('category')||'').trim(),note:String(v.get('note')||'').trim(),active:f.elements.active.checked};
   await save([...record.events,e]);render();openRecurring();toast('ذخیره شد.');
  }catch(e){$('#problem').textContent=e.message}
 };
}

function openSmsRules(){
 const s=all.state,rules=Object.values(s.smsRules||{});
 const accOpts={'':'پیشنهاد نشود',...Object.fromEntries(Object.entries(accounts).filter(([k])=>!s.archivedAccounts?.[k]&&!s.mergedAccounts?.[k]))};
 show('قواعد دسته‌بندی پیامک',
  '<p class="rt">اگر متن پیامک شامل کلیدواژه باشد، دستهٔ مشخص‌شده در بررسی پیامک پیشنهاد می‌شود.</p>'+
  (rules.map(r=>'<div class="preview between"><div><b>'+esc(r.keyword)+'</b><small class="captionLine">'+esc(r.category)+' · '+(r.direction==='income'?'واریز':r.direction==='expense'?'برداشت':'هر دو')+'</small></div><button type="button" class="danger" data-del-rule="'+r.id+'">حذف</button></div>').join('')||'<p class="rt mt">هنوز قاعده‌ای ثبت نشده است.</p>')+
  '<form id="smsRuleForm" class="mt"><h3>قاعدهٔ جدید</h3>'+
  '<label>کلیدواژه<input required name="keyword" maxlength="60" placeholder="مثلاً اسنپ، دیجی‌کالا، همراه اول"></label>'+
  '<div class="fieldPair">'+select('direction','جهت',{expense:'برداشت',income:'واریز',any:'هر دو'},'expense')+
  '<label>دسته<input required name="category" list="usedCats" maxlength="40"></label></div>'+
  select('account','حساب پیشنهادی (اختیاری)',accOpts,'')+
  '<p id="problem" class="neg" role="alert"></p><button class="primary full mt" type="submit">افزودن قاعده</button></form>'+
  link('sms','بازگشت به صندوق پیامک','plain full mt'));
 modal.querySelectorAll('[data-del-rule]').forEach(b=>b.onclick=async()=>{
  try{
   await save([...record.events,{id:crypto.randomUUID(),kind:'smsRule',at:atNow(),amount:0,ruleId:b.dataset.delRule,deleted:true}]);
   openSmsRules();
  }catch(e){toast(e.message)}
 });
 const f=$('#smsRuleForm');
 f.onsubmit=async ev=>{
  ev.preventDefault();
  try{
   const v=new FormData(f);
   await save([...record.events,{id:crypto.randomUUID(),kind:'smsRule',at:atNow(),amount:0,ruleId:'sr_'+crypto.randomUUID().slice(0,8),keyword:String(v.get('keyword')).trim(),direction:String(v.get('direction')),category:String(v.get('category')).trim(),account:String(v.get('account')||''),active:true}]);
   openSmsRules();toast('قاعده ذخیره شد.');
  }catch(e){$('#problem').textContent=e.message}
 };
}

function openBalanceAudit(){
 const list=Object.entries(accounts).filter(([k])=>!all.state.archivedAccounts?.[k]&&!all.state.mergedAccounts?.[k]);
 show('تطبیق ماندهٔ حساب‌ها با بانک',
  '<p class="rt">موجودی واقعی حساب را از اپ بانک یا پیامک وارد کنید تا مغایرت با دفتر بررسی شود.</p>'+
  list.map(([id,name])=>'<div class="preview"><div class="between"><b>'+name+'</b><b>'+money(all.state.cash[id])+' تومان</b></div>'+
   '<div class="actions"><button type="button" class="secondary" data-adj="'+id+'">اصلاح مانده</button><button type="button" class="plain" data-add-miss="'+id+'">ثبت تراکنش جاافتاده</button></div></div>').join('')+
  '<details class="mt"><summary>استخراج سریع مانده از متن پیامک</summary><textarea id="balSmsText" placeholder="متن پیامک دارای «مانده» یا «موجودی» را اینجا بچسبانید"></textarea><button type="button" id="balSmsCheck" class="secondary full mt">بررسی ماندهٔ پیامک</button><div id="balSmsOut" class="mt"></div></details>');
 modal.querySelectorAll('[data-adj]').forEach(b=>b.onclick=()=>openBalanceAdjust(b.dataset.adj));
 modal.querySelectorAll('[data-add-miss]').forEach(b=>b.onclick=()=>form('expense',b.dataset.addMiss));
 $('#balSmsCheck').onclick=()=>{
  const res=Messages.extractBalance($('#balSmsText').value);
  $('#balSmsOut').innerHTML=res?'<div class="preview">'+row('ماندهٔ خوانده‌شده از پیامک',money(res.tomans)+' تومان')+'<small>مبلغ اصلی: '+fa(res.value)+' '+res.unit+'</small></div>':'<p class="neg">مانده یا واحد معتبر در متن پیدا نشد.</p>';
 };
}

function openStatementImport(){
 const active=Object.fromEntries(Object.entries(accounts).filter(([k])=>!all.state.archivedAccounts?.[k]&&!all.state.mergedAccounts?.[k]));
 if(!Object.keys(active).length)return needs('newAccount','ابتدا یک حساب بسازید.');
 show('ورود گروهی صورت‌حساب بانکی (فایل JSON)',
  '<p class="rt">اگر خروجی صورت‌حساب را به صورت فایل متنی ساختاریافته (JSON) دارید، اینجا انتخاب کنید (حداکثر ۲۰۰۰ ردیف) تا تکراری‌ها قبل از ثبت مشخص شوند. واحد مبالغ باید صریحاً ریال یا تومان باشد.</p><details><summary>راهنمای اصلاح فایل</summary><p>واحد را در کل فایل یا هر ردیف مشخص کنید. نمونه برای ریال</p><code dir="ltr">"unit": "rial"</code><p>تاریخ معتبر شمسی برای نمونه ۱۴۰۵/۱۰/۰۵ است. فایل ناقص را پیش از انتخاب مجدد اصلاح کنید.</p></details>'+
  select('stmtAcc','حساب مقصد',active)+
  '<label>فایل صورت‌حساب<input id="stmtFile" type="file" accept=".json,application/json"></label>'+
  '<div id="stmtPreview"></div><p id="problem" class="neg" role="alert"></p>');
 let parsedRows=[], generation=0;
 const accSel=$('[name=stmtAcc]'),fileIn=$('#stmtFile'),box=$('#stmtPreview');
 function draw(account,source){
  if(!parsedRows.length){box.innerHTML='';return}
  const fresh=parsedRows.filter(r=>!r.duplicate);
  box.innerHTML='<div class="preview">'+row('کل ردیف‌ها',fa(parsedRows.length))+row('تکراری احتمالی',fa(parsedRows.length-fresh.length))+row('انتخاب‌شده برای ثبت','<span id="stmtSelected" aria-live="polite">'+fa(fresh.length)+'</span>')+
   row('جمع واریز (تومان)','<bdi id="stmtCredit" dir="ltr"></bdi>')+row('جمع برداشت (تومان)','<bdi id="stmtDebit" dir="ltr"></bdi>')+
   row('خالص انتخاب (تومان)','<bdi id="stmtNet" dir="ltr" aria-live="polite"></bdi>')+'</div>'+
   '<div class="stmtList">'+parsedRows.map(r=>'<label class="checkLine"><input type="checkbox" data-stmt-i="'+r.index+'" '+(r.exact?'disabled':r.duplicate?'':'checked')+'><span>'+stamp(r.date)+' · '+(r.direction==='income'?'واریز ':'برداشت ')+money(r.amount)+' تومان'+(r.note?' · '+esc(r.note):'')+(r.exact?' <small>(شناسهٔ تکراری)</small>':r.duplicate?' <small class="attention">(گردش مشابه موجود است؛ فقط برای رویداد مستقل انتخاب کنید)</small>':'')+'</span></label>').join('')+'</div>'+
   '<button type="button" id="stmtCommit" class="primary full mt">ثبت ردیف‌های انتخاب‌شده</button>';
  const submit=$('#stmtCommit');
  const selected=$('#stmtSelected');
  const selection=()=>{
   const chosen=new Set([...box.querySelectorAll('[data-stmt-i]:checked:not(:disabled)')].map(el=>+el.dataset.stmtI));
   return parsedRows.filter(r=>!r.exact&&chosen.has(r.index));
  };
  // Gross turnover may exceed the safe Number range even with a small net.
  const formatted=n=>{
   if(hidden)return '••••••';
   const abs=n<0n?-n:n;
   return (n<0n?'−':'')+(abs/10n).toLocaleString('fa-IR')+(abs%10n?'٫'+fa(Number(abs%10n)):'');
  };
  const updateCount=()=>{
   const rows=selection();
   let credit=0n,debit=0n;
   for(const r of rows){
    if(r.direction==='income')credit+=Book.toRials(r.amount);
    else debit+=Book.toRials(r.amount);
   }
   selected.textContent=fa(rows.length);
   $('#stmtCredit').textContent=formatted(credit);
   $('#stmtDebit').textContent=formatted(debit);
   $('#stmtNet').textContent=formatted(credit-debit);
   submit.textContent='ثبت '+fa(rows.length)+' از '+fa(parsedRows.length)+' ردیف معتبر · خالص '+formatted(credit-debit)+' تومان';
   submit.disabled=rows.length===0;
  };
  box.onchange=updateCount;
  updateCount();
  submit.onclick=async()=>{
   if(submit.disabled || writing)return;
   try{
    if(account!==accSel.value || source!==record.events)throw Error('دفتر یا حساب تغییر کرده است. فایل را دوباره انتخاب کنید.');
    const acc=account;
    const events=selection().map(r=>{
     const at=atNow();
     return {id:crypto.randomUUID(),kind:r.direction,at,effective:dated([r.date.y,r.date.m,r.date.d].join('/'),at),account:acc,amount:r.amount,...(r.statementId?{statementId:r.statementId}:{}),category:r.category||undefined,note:r.note||'صورت‌حساب بانکی'};
    });
    if(!events.length)throw Error('هیچ ردیفی انتخاب نشده است.');
    submit.disabled=true;
    accSel.disabled=fileIn.disabled=true;
    await save([...source,...events]);
    if(box.isConnected){
     modal.close();render();
     toast(fa(events.length)+' از '+fa(parsedRows.length)+' ردیف ثبت شد.');
    }
   }catch(e){
    if(box.isConnected){
     $('#problem').textContent=e.message;
     accSel.disabled=fileIn.disabled=false;
     updateCount();
    }
   }
  };
 }
 async function preview(){
  const request=++generation, file=fileIn.files[0], account=accSel.value;
  const source=record.events;
  parsedRows=[];
  box.replaceChildren();
  $('#problem').textContent='';
  if(!file)return;
  try{
   const bytes=await file.arrayBuffer();
   if(request!==generation || !box.isConnected)return;
   let text;
   try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
   catch{throw Error('فایل باید متن UTF-8 معتبر باشد.')}
   parsedRows=parseStatementJSON(text,all.rows,account);
   draw(account,source);
  }catch(e){
   if(request===generation && box.isConnected){
    box.replaceChildren();
    const message=e instanceof SyntaxError?'ساختار JSON نامعتبر است.':e.message;
    $('#problem').textContent=message+' هیچ ردیفی ثبت نشد. '+(/واحد/.test(message)?'ریال یا تومان را در فایل تعیین و ':'')+'فایل را اصلاح و دوباره انتخاب کنید.';
   }
  }
 }
 fileIn.onchange=accSel.onchange=preview;
}

// An out-of-range projection must not prevent opening the original ledger.
function previewAmount(calculate){
 try{return calculate()}
 catch(e){
  if(!/خارج از محدوده|از محدودهٔ دقیق|دقت یک ریال/.test(e.message))throw e;
  return null;
 }
}
function previewLiquidity(book,prices,now){
 return previewAmount(()=>computeLiquidityPlan(book,prices,now));
}
function openLiquidity(){
 if(hidden)return show('برنامهٔ نقدینگی','<p class="rt">برای بررسی مبالغ و تعهدات، نمایش مبالغ را با دکمهٔ چشم فعال کنید.</p>');
 const prices=unitPriceMap(),plan=previewLiquidity(all,prices);
 if(!plan)return show('برنامهٔ نقدینگی','<p class="rt">جمع مبالغ از محدودهٔ دقیق پیش‌بینی خارج است. سررسیدها را جداگانه بررسی کنید.</p>');
 show('برنامهٔ نقدینگی و آزمون فشار',
  '<p class="rt">نقد و بانک شامل حساب‌های سرمایه‌گذاری نیست. اقساط باز و هزینه‌های تکراری تا ۳۰ روز آینده، بدون دریافت تازه، از نقد امروز کسر می‌شوند.</p>'+
  '<div class="preview">'+row('نقد و بانک امروز',money(plan.cash)+' تومان')+(plan.deposits?row('ودیعهٔ قابل استرداد',money(plan.deposits)+' تومان'):'')+(plan.unpricedCount?row('دارایی بدون نرخ روز',fa(plan.unpricedCount)+' مورد (قابل فروش فرض نشده)'):'')+'</div>'+
  '<form id="liqForm">'+number('living','هزینهٔ زندگی ۳۰ روز بدون اقساط (تومان)',plan.living!=null?fa(plan.living):'')+'<button class="secondary full">ذخیرهٔ سناریوی هزینه</button></form>'+
  '<div class="mt">'+plan.rows.map(r=>'<div class="preview"><h3>'+r.label+'</h3>'+
   row('اقساط و هزینه‌های تکراری',money(r.dueSum)+' تومان')+
   row('نقد پس از تعهدات',signed(r.cashLessDues)+' تومان')+
   (r.convertible?row('سرمایه‌گذاری و ارز قابل نقد',money(r.convertible)+' تومان'):'')+
   (r.livingCost!=null?row('هزینهٔ زندگی سناریو',money(r.livingCost)+' تومان'):'')+
   (r.scenario!=null?row(r.scenario<0?'کسری احتمالی':'ماندهٔ سناریو',signed(r.scenario)+' تومان'):'')+
   (plan.deposits&&r.afterDeposits!=null?row('پس از استرداد کل ودیعه‌ها',signed(r.afterDeposits)+' تومان'):'')+
  '</div>').join('')+'</div>'+
  (plan.dues.length?'<details class="mt"><summary>تعهدات ۳۰ روز آینده ('+fa(plan.dues.length)+')</summary>'+plan.dues.map(d=>row(esc(d.label)+' · '+stamp(d.date),money(d.left))).join('')+'</details>':''));
 const f=$('#liqForm');
 f.oninput=ev=>formatNumber(ev.target);
 f.onsubmit=async ev=>{
  ev.preventDefault();
  try{
   const raw=cleanNumText(f.elements.living.value);
   const living=raw?parse(raw):null;
   await save([...record.events,{id:crypto.randomUUID(),kind:'wealthPlan',at:atNow(),amount:0,monthlyLiving:living}]);
   openLiquidity();toast('سناریو ذخیره شد.');
  }catch(e){toast(e.message)}
 };
}

function collectNotifications(){
 const s=all.state,now=Book.localDay(),curM=now.y*12+now.m-1,keyIdx=d=>d.y*10000+d.m*100+d.d;
 // Compare valid Jalali dates, including when the next week crosses a month or year.
 const todayK=keyIdx(now),weekEnd=keyIdx(B.localDay(Date.now()+7*86400000)),items=[];
 const plainDate=d=>[d.y,d.m,d.d].map(n=>n.toLocaleString('fa-IR',{useGrouping:false})).join('/');
 for(const [id,l] of Object.entries(s.loans)){
  const p=B.period(l,now);
  if(p.next&&keyIdx(p.next)<=weekEnd)items.push({token:'loan:'+id+':'+keyIdx(p.next),title:'قسط '+l.name,sub:(keyIdx(p.next)<todayK?'معوق · ':'')+plainDate(p.next)+' · '+money(p.installment)+' تومان',action:'form:payment:'+id,urgent:keyIdx(p.next)<todayK});
 }
 for(const [id,l] of Object.entries(s.leases)){
  const p=B.period(l,now);
  if(p.next&&keyIdx(p.next)<=weekEnd)items.push({token:'rent:'+id+':'+keyIdx(p.next),title:'اجارهٔ '+(s.places[id]||''),sub:(keyIdx(p.next)<todayK?'معوق · ':'')+plainDate(p.next)+' · '+money(p.installment)+' تومان',action:'form:rent:'+id,urgent:keyIdx(p.next)<todayK});
 }
 for(const ch of Object.values(s.cheques||{})){
  if(ch.purpose!=='rent'||!['pending','bounced'].includes(ch.status))continue;
  const cd=B.localDay(ch.due),ck=keyIdx(cd);
  if(ch.status==='bounced'||ck<=weekEnd)items.push({token:'cheque:'+ch.id+':'+ck+':'+ch.status,title:(ch.status==='bounced'?'چک برگشتی · ':'چک اجاره · ')+(s.places[ch.property]||'ملک'),sub:plainDate(cd)+' · '+money(ch.amount)+' تومان',action:'clearCheque:'+ch.id,urgent:ch.status==='bounced'||ck<todayK});
 }
 for(const r of Object.values(s.recurring||{})){
  if(r.active===false||s.recurringDone?.[r.id]?.[curM])continue;
  if(now.d>=r.day-3)items.push({token:'recurring:'+r.id+':'+curM,title:'تکراری: '+r.name,sub:'روز '+fa(r.day)+' · '+money(r.amount)+' تومان',action:'recurring',urgent:now.d>r.day});
 }
 const spentMap=new Map();
 for(const r of all.rows){
  if(!r.diff.expense)continue;
  const d=B.localDay(r.at);
  if(d.y*12+d.m-1!==curM)continue;
  const c=resolveCategory(s,'expense',expenseCategory(r));
  spentMap.set(c,B.cashAdd(spentMap.get(c)||0,r.diff.expense));
 }
 const allCats=new Set([...Object.keys(s.defaultBudgets||{}),...spentMap.keys()]);
 for(const bk of Object.keys(s.budgets||{})){try{const [m,c]=JSON.parse(bk);if(m===curM)allCats.add(c)}catch{}}
 for(const c of allCats){
  const cap=effectiveBudget(s,curM,c);if(!(cap>0))continue;
  const spent=spentMap.get(c)||0,pace=budgetPace(spent,cap,curM,now);
  if(pace.status==='over'||pace.status==='warn')items.push({token:'budget:'+curM+':'+c+':'+pace.status,title:'بودجهٔ '+c,sub:fa(Math.round(pace.pct))+'٪ مصرف‌شده ('+money(spent)+' از '+money(cap)+')',action:'budget',urgent:pace.status==='over'});
 }
 return items;
}

function openNotifications(){AlertCenter.open()}

function openLoanEdit(id){
 const s=all.state,l=s.loans[id];if(!l)return;
 const meta=s.loanMeta?.[id]||{};
 const paidBefore=meta.paidBeforeCount||0;
 const settledCount=l.schedule.filter(d=>d.paid>=d.amount).length;
 const openCount0=l.schedule.length-settledCount;
 const minKeepLen=l.schedule.reduce((mx,d,i)=>d.paid>0?i+1:mx,0);
 const initTotal=paidBefore+l.schedule.length;
 const activeAccs=Object.fromEntries(Object.entries(accounts).filter(([k])=>!s.archivedAccounts?.[k]&&!s.mergedAccounts?.[k]));
 const defAccOpts={'':'— بدون حساب پیش‌فرض —',...activeAccs};
 const initDueDay=l.schedule.find(d=>d.paid<d.amount)?.date.d||l.start.d;
 show('ویرایش وام و جدول اقساط · '+esc(l.name),'<form id="loanEditForm">'+
  '<label>نام وام<input required name="name" maxlength="48" value="'+esc(l.name)+'"></label>'+
  '<div class="fieldPair"><label>بانک / وام‌دهنده<input name="lender" maxlength="48" value="'+esc(meta.lender||'')+'"></label><label>شماره قرارداد<input name="contractNo" maxlength="48" value="'+esc(meta.contractNo||'')+'"></label></div>'+
  select('defaultAccount','حساب پیش‌فرض پرداخت قسط',defAccOpts,meta.defaultAccount||'')+
  '<div class="triadGrid">'+
   number('totalCount','تعداد کل اقساط',fa(initTotal))+
   number('paidBeforeCount','پرداخت‌شدهٔ قبلی',paidBefore?fa(paidBefore):'0')+
   number('openCount','اقساط باقی‌مانده',fa(openCount0))+
  '</div>'+
  '<p id="editTriadHint" class="rt"></p>'+
  '<div class="fieldPair">'+number('defaultInterest','سود/کارمزد پیش‌فرض هر قسط',meta.defaultInterest?fa(meta.defaultInterest):'0')+'<label>نرخ سود سالانه (٪)<input name="annualRate" dir="ltr" inputmode="decimal" maxlength="6" placeholder="مثلاً 23" value="'+(meta.rateBps?String(meta.rateBps/100):'')+'"></label></div>'+
  '<label>یادداشت<input name="note" maxlength="200" value="'+esc(meta.note||'')+'"></label>'+
  '<details open class="mt"><summary>جدول و ویرایش گروهی اقساط</summary>'+
   '<div class="fieldPair mt">'+number('bulkAmount','مبلغ جدید اقساط باز',fa(l.monthly))+number('bulkDay','روز سررسید ماهانه (۱–۳۱)',fa(initDueDay))+'</div>'+
   '<button type="button" id="applyBulkSched" class="secondary full">اعمال روی همهٔ اقساط پرداخت‌نشده</button>'+
   '<p class="rt mt">ردیف‌های پرداخت‌شده قفل‌اند؛ سررسید و مبلغ اقساط باز را می‌توانید گروهی یا تک‌تک اصلاح کنید.</p>'+
   '<div id="editSchedRows" class="mt"></div>'+
  '</details>'+
  '<p id="problem" class="neg" role="alert"></p>'+
  '<button class="primary full mt" type="submit">ذخیرهٔ تغییرات</button>'+
  '<button type="button" id="delLoanBtn" class="danger full mt">حذف این وام</button></form>');
 const f=$('#loanEditForm');
 const rowsBox=$('#editSchedRows');
 const hintEl=$('#editTriadHint');
 let lockedTotal=false;
 const readInt=(el,fb=0)=>{try{const t=cleanNumText(el?.value||'');return t?parse(t):fb}catch{return fb}};
 const nextMonthDate=(baseDate,dayHint)=>{
  const mIdx=B.monthIndex(baseDate)+1,y=Math.floor(mIdx/12),m=mIdx%12+1;
  return {y,m,d:Math.min(B.days(y,m),dayHint||baseDate.d)};
 };
 function captureDraft(){
  const map=new Map();
  rowsBox.querySelectorAll('.loanSchedRow').forEach(el=>{
   const i=+el.dataset.idx;
   map.set(i,{d:f.elements['d_'+i]?.value,a:f.elements['a_'+i]?.value});
  });
  return map;
 }
 function renderSched(){
  const draft=captureDraft();
  const pb=Math.max(0,readInt(f.elements.paidBeforeCount,0));
  const oc=Math.max(0,readInt(f.elements.openCount,openCount0));
  const targetLen=settledCount+oc;
  const bulkAmt=readInt(f.elements.bulkAmount,l.monthly)||l.monthly;
  const dayHint=Math.min(31,Math.max(1,readInt(f.elements.bulkDay,initDueDay)||initDueDay));
  hintEl.textContent='کل: '+fa(pb+settledCount+oc)+' قسط ('+fa(pb)+' قبل از ثبت + '+fa(settledCount)+' پرداخت‌شده در اپ + '+fa(oc)+' باز)';
  const working=l.schedule.slice(0,Math.max(targetLen,minKeepLen)).map(d=>({date:{...d.date},amount:d.amount,paid:d.paid}));
  while(working.length<targetLen){
   const base=working.at(-1)?.date||l.start;
   working.push({date:nextMonthDate(base,dayHint),amount:bulkAmt,paid:0});
  }
  rowsBox.innerHTML=working.map((d,i)=>{
   if(d.paid>=d.amount){
    return '<div class="line rt paidSchedLine"><span>قسط '+fa(pb+i+1)+' · '+stamp(d.date)+'</span><b class="pos">'+money(d.amount)+' · پرداخت‌شده</b></div>';
   }
   const prev=draft.get(i);
   const dv=prev?.d||[d.date.y,d.date.m,d.date.d].join('/');
   const av=prev?.a||fa(d.amount);
   return '<div class="fieldPair loanSchedRow" data-idx="'+i+'">'+jDateWrap('d_'+i,'قسط '+fa(pb+i+1)+' تاریخ',dv,'1405/1/1',true)+'<label>مبلغ (تومان)<input inputmode="numeric" name="a_'+i+'" value="'+esc(av)+'"></label></div>';
  }).join('');
 }
 renderSched();
 $('#applyBulkSched').onclick=()=>{
  try{
   const amt=parse(String(f.elements.bulkAmount.value||''));
   const dayNum=parse(String(f.elements.bulkDay.value||''));
   if(!Number.isSafeInteger(amt)||amt<=0)throw Error('مبلغ گروهی معتبر نیست.');
   if(!Number.isInteger(dayNum)||dayNum<1||dayNum>31)throw Error('روز سررسید باید بین ۱ تا ۳۱ باشد.');
   rowsBox.querySelectorAll('.loanSchedRow').forEach(el=>{
    const idx=+el.dataset.idx;
    const origPaid=l.schedule[idx]?.paid||0;
    const rawD=normInput(f.elements['d_'+idx].value);
    const m=rawD.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
    if(m){
     const y=+m[1],mo=+m[2];
     if(mo>=1&&mo<=12)f.elements['d_'+idx].value=[y,mo,Math.min(dayNum,B.days(y,mo))].join('/');
    }
    if(origPaid===0||amt>=origPaid)f.elements['a_'+idx].value=fa(amt);
   });
   $('#problem').textContent='';
   toast('مبلغ و روز سررسید روی اقساط باز اعمال شد.');
  }catch(err){$('#problem').textContent=err.message}
 };
 $('#delLoanBtn').onclick=()=>openLoanDelete(id);
 f.oninput=ev=>{
  formatNumber(ev.target);
  $('#problem').textContent='';
  const nm=ev.target.name;
  if(nm==='totalCount'){
   const tot=readInt(f.elements.totalCount,0),pb=readInt(f.elements.paidBeforeCount,0);
   lockedTotal=!!cleanNumText(f.elements.totalCount.value);
   if(tot>0){
    const nextOpen=Math.max(0,tot-pb-settledCount);
    f.elements.openCount.value=fa(nextOpen);
   }
   renderSched();
  }else if(nm==='paidBeforeCount'){
   const pb=readInt(f.elements.paidBeforeCount,0);
   if(lockedTotal){
    const tot=readInt(f.elements.totalCount,0);
    f.elements.openCount.value=fa(Math.max(0,tot-pb-settledCount));
   }else{
    const oc=readInt(f.elements.openCount,0);
    f.elements.totalCount.value=fa(pb+settledCount+oc);
   }
   renderSched();
  }else if(nm==='openCount'){
   lockedTotal=false;
   const oc=readInt(f.elements.openCount,0),pb=readInt(f.elements.paidBeforeCount,0);
   f.elements.totalCount.value=fa(pb+settledCount+oc);
   renderSched();
  }
 };
 f.onsubmit=async ev=>{
  ev.preventDefault();
  try{
   const v=new FormData(f);
   const pb=parse(String(v.get('paidBeforeCount')||'0'));
   const oc=parse(String(v.get('openCount')||'0'));
   const newTerm=settledCount+oc;
   if(newTerm<1||newTerm>600)throw Error('تعداد کل اقساط جدول باید بین ۱ تا ۶۰۰ باشد.');
   if(newTerm<minKeepLen)throw Error('نمی‌توان قسط دارای پرداخت ثبت‌شده را حذف کرد.');
   const installments=[];
   const rowEls=[...rowsBox.querySelectorAll('.loanSchedRow')];
   let firstOpenAmt=null;
   for(const rowEl of rowEls){
    const idx=+rowEl.dataset.idx;
    if(idx>=newTerm)continue;
    const rawDate=normInput(v.get('d_'+idx));
    const m=rawDate.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
    if(!m)throw Error('تاریخ قسط '+fa(pb+idx+1)+' نامعتبر است.');
    const date={y:+m[1],m:+m[2],d:+m[3]};
    const amount=parse(String(v.get('a_'+idx)));
    if(firstOpenAmt===null)firstOpenAmt=amount;
    const orig=l.schedule[idx];
    if(!orig||amount!==orig.amount||date.y!==orig.date.y||date.m!==orig.date.m||date.d!==orig.date.d)installments.push({index:idx,date,amount});
   }
   const rawRate=normInput(String(v.get('annualRate')||''));
   const rateVal=rawRate?Number(rawRate):0;
   if(!Number.isFinite(rateVal)||rateVal<0||rateVal>1000)throw Error('نرخ سود سالانه معتبر نیست.');
   const rateBps=Math.round(rateVal*100);
   const e={
    id:crypto.randomUUID(),kind:'loanMeta',at:atNow(),amount:firstOpenAmt||l.monthly,loan:id,
    name:String(v.get('name')).trim(),
    lender:String(v.get('lender')||'').trim(),
    contractNo:String(v.get('contractNo')||'').trim(),
    note:String(v.get('note')||'').trim(),
    defaultAccount:String(v.get('defaultAccount')||''),
    paidBeforeCount:pb,
    defaultInterest:parse(String(v.get('defaultInterest')||'0')),
    rateBps,
    ...(newTerm!==l.schedule.length?{term:newTerm}:{}),
    ...(installments.length?{installments}:{})
   };
   await save([...record.events,e]);render();loanDetails(id);toast('مشخصات و جدول اقساط وام ذخیره شد.');
  }catch(err){$('#problem').textContent=err.message}
 };
}

function openLoanDelete(id){
 const l=all.state.loans[id];if(!l)return;
 if(record.transfer&&record.events.slice(0,record.transfer.count).some(r=>r.id===id)){
  show('حذف وام · '+esc(l.name),'<p class="rt">این وام جزو سوابق قفل‌شدهٔ انتقال از برنامهٔ قبلی است و قابل حذف مستقیم نیست.</p>'+link('loanDetail:'+id,'بازگشت','secondary full mt'));
  return;
 }
 const pays=all.rows.filter(r=>r.kind==='payment'&&r.loan===id);
 if(pays.length){
  show('حذف وام · '+esc(l.name),
   '<p>این وام دارای '+fa(pays.length)+' پرداخت قسط ثبت‌شده در حساب‌های بانکی است. برای حفظ دقت ماندهٔ حساب‌ها، ابتدا پرداخت‌ها را تبدیل به هزینهٔ عادی یا برگشت دهید:</p>'+
   '<div class="stmtList">'+pays.map(r=>'<button type="button" class="choice full" data-do="detail:'+r.id+'"><span>'+fd(r.at)+' · '+(accounts[r.account]||'حساب')+'</span><b>'+money(r.amount)+'</b></button>').join('')+'</div>'+
   link('loanDetail:'+id,'بازگشت به وام','secondary full mt'));
  return;
 }
 confirm('حذف وام · '+esc(l.name),'هیچ پرداخت قسطی برای این وام ثبت نشده است. تعریف وام به همراه مشخصات و ماندهٔ اصل آن حذف می‌شود.'+(all.rows.find(r=>r.id===id)?.credit?' واریز اولیهٔ وام به حساب بانکی نیز برگشت داده می‌شود.':''),async()=>{
  const at=atNow();
  const loanRow=all.rows.find(r=>r.id===id);
  const deps=all.rows.filter(r=>r.loan===id&&['loanMeta','balanceCheck'].includes(r.kind)).reverse();
  const targets=[...deps.map(d=>d.id),...(loanRow?.link?[loanRow.link]:[]),id];
  const revs=targets.map(target=>({id:crypto.randomUUID(),kind:'reverse',target,at}));
  await save([...record.events,...revs]);render();toast('وام حذف شد.');
 });
}

function openTagsReport(range='all'){
 const nowDay=B.localDay(),todayNum=B.dayNumber(Date.now());
 const map=new Map();
 for(const r of all.rows||[]){
  const tags=extractTags(r.note);
  if(!tags.length)continue;
  const rd=B.localDay(r.at);
  if(range==='year'&&rd.y!==nowDay.y)continue;
  if(range==='30d'&&todayNum-B.dayNumber(r.at)>30)continue;
  for(const t of tags){
   if(!map.has(t))map.set(t,{tag:t,count:0,expense:0,income:0,minAt:r.at,maxAt:r.at});
   const rec=map.get(t);
   rec.count++;
   if(r.diff?.expense)rec.expense=B.cashAdd(rec.expense,r.diff.expense);
   if(r.diff?.income)rec.income=B.cashAdd(rec.income,r.diff.income);
   if(r.at<rec.minAt)rec.minAt=r.at;
   if(r.at>rec.maxAt)rec.maxAt=r.at;
  }
 }
 const list=[...map.values()].sort((a,b)=>(b.expense+b.income)-(a.expense+a.income)||b.count-a.count);
 const maxVal=Math.max(1,...list.map(x=>x.expense||x.income||0));
 show('برچسب‌ها و رویدادها',
  '<p class="rt">جمع هزینه و درآمد ثبت‌های دارای #برچسب (مثلاً #سفر یا #بازسازی) در طول ماه‌ها.</p>'+
  '<div class="smsTabs">'+[['all','همهٔ زمان‌ها'],['year','امسال'],['30d','۳۰ روز اخیر']].map(([k,t])=>'<button type="button" data-tag-range="'+k+'" aria-pressed="'+(k===range)+'">'+t+'</button>').join('')+'</div>'+
  (list.length?list.map(x=>{
   const pct=Math.max(4,Math.round(((x.expense||x.income)/maxVal)*100));
   return '<button type="button" class="preview full tagReportCard" data-jump-tag="'+esc(x.tag)+'">'+
    '<div class="between"><b class="tagBadge">#'+esc(x.tag)+'</b><small>'+fa(x.count)+' ثبت · '+stamp(B.localDay(x.minAt))+(B.dayNumber(x.minAt)!==B.dayNumber(x.maxAt)?' تا '+stamp(B.localDay(x.maxAt)):'')+'</small></div>'+
    (x.expense?row('مجموع هزینه',money(x.expense)+' تومان'):'')+
    (x.income?row('مجموع درآمد',money(x.income)+' تومان'):'')+
    (hidden?'':'<div class="meter mt"><span style="width:'+pct+'%"></span></div>')+'</button>';
  }).join(''):'<p class="empty">هنوز ثبتی با #برچسب در این بازه پیدا نشد. در توضیحات تراکنش‌ها از # استفاده کنید.</p>'));
 modal.querySelectorAll('[data-tag-range]').forEach(b=>b.onclick=()=>openTagsReport(b.dataset.tagRange));
 modal.querySelectorAll('[data-jump-tag]').forEach(b=>b.onclick=()=>list('home',null,b.dataset.jumpTag));
}

function openAccountDelete(id){
 const s=all.state;
 const deps=all.rows.filter(e=>
  !(e.id===id&&e.kind==='newAccount')&&
  !(e.account===id&&e.kind==='accountMeta')&&
  (e.account===id||e.to===id||e.id===id)
 );
 const recDeps=Object.values(s.recurring||{}).filter(r=>r.account===id);
 const smsDeps=Object.values(s.smsRules||{}).filter(r=>r.account===id);
 if(deps.length||recDeps.length||smsDeps.length){
  show('حذف حساب · '+accounts[id],
   '<p>این حساب دارای '+fa(deps.length+recDeps.length+smsDeps.length)+' ثبت یا قاعدهٔ وابسته است و برای حفظ دقت تاریخچهٔ مالی قابل حذف کامل نیست.</p>'+
   '<p class="rt mt">می‌توانید ماندهٔ آن را به حساب دیگری ادغام کنید یا آن را بایگانی نمایید تا در فهرست‌های ثبت جدید نمایش داده نشود.</p>'+
   '<div class="actions mt">'+link('accMerge:'+id,'ادغام در حساب دیگر','primary')+link('accArchive:'+id,s.archivedAccounts?.[id]?'خروج از بایگانی':'بایگانی حساب','secondary')+'</div>');
  return;
 }
 confirm('حذف حساب · '+accounts[id],'این حساب هیچ تراکنش وابسته‌ای ندارد و به همراه سوابق مشخصاتش برگشت داده می‌شود.',async()=>{
  const metas=all.rows.filter(e=>e.kind==='accountMeta'&&e.account===id).reverse();
  const at=atNow();
  const revs=[...metas.map(m=>({id:crypto.randomUUID(),kind:'reverse',target:m.id,at})),{id:crypto.randomUUID(),kind:'reverse',target:id,at}];
  await save([...record.events,...revs]);
 });
}

function openLoanRelink(loanId){
 const l=all.state.loans[loanId];if(!l)return;
 const cands=all.rows.filter(r=>r.kind==='expense'&&canConvert(r)).reverse();
 show('اتصال هزینهٔ بانکی به قسط · '+esc(l.name),
  (cands.length?'<p class="rt">یکی از هزینه‌های بانکی ثبت‌شده را انتخاب کنید تا بدون تغییر ماندهٔ حساب، به عنوان پرداخت قسط بازثبت شود.</p>'+
   cands.map(r=>'<button type="button" class="choice full mt" data-relink="'+r.id+'"><div><b>'+describe(r)+'</b><small class="captionLine">'+fd(r.at)+' · '+accounts[r.account]+'</small></div><b class="value">'+money(r.amount)+'</b></button>').join(''):
   '<p class="empty">هزینهٔ بانکی قابل اتصالی پیدا نشد.</p>')+
  link('loanDetail:'+loanId,'بازگشت به وام','plain full mt'));
 modal.querySelectorAll('[data-relink]').forEach(b=>b.onclick=()=>{
  const r=all.rows.find(x=>x.id===b.dataset.relink);if(!r)return;
  const t=Book.localDay(r.at);
  payForm(loanId,{account:r.account,amount:r.amount,flow:r.diff.flow,receipt:r.receipt,old:r,when:[t.y,t.m,t.d].join('/')});
 });
}

// ---- 9b. Google Drive / Sheets OAuth2 Atomic Publisher ----
const aiDrive = (()=>{
 const MIME='application/vnd.google-apps.spreadsheet';
 const FILES='https://www.googleapis.com/drive/v3/files';
 const SHEETS='https://sheets.googleapis.com/v4/spreadsheets/';
 const FIELDS='id,mimeType,ownedByMe,shared,trashed,appProperties,driveId,permissions(type,role,deleted)';
 const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{8,180}$/.test(id);
 const nonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 async function hashObj(v){
  const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(v)));
  return Array.from(new Uint8Array(buf),b=>b.toString(16).padStart(2,'0')).join('');
 }
 function assertPrivate(file,config){
  if(!validId(file.id)||file.id!==config.file||file.mimeType!==MIME||file.trashed!==false)throw Error('فایل Google Sheets پیدا نشد یا حذف شده است.');
  if(file.ownedByMe!==true||file.shared!==false||file.driveId||file.appProperties?.sarmayeExport!==config.tag||
   file.permissions?.length!==1||file.permissions[0].type!=='user'||file.permissions[0].role!=='owner'||file.permissions[0].deleted)
   throw Error('حریم خصوصی فایل Google Sheets تأیید نشد. دسترسی اشتراکی نباید فعال باشد.');
 }
 function cellVal(v){
  if(v===null||v===undefined)return {};
  if(typeof v==='number'&&Number.isFinite(v))return {userEnteredValue:{numberValue:v}};
  if(typeof v==='boolean')return {userEnteredValue:{boolValue:v}};
  return {userEnteredValue:{stringValue:String(v)}};
 }
 function batch(tables,oldIds){
  const used=new Set(oldIds);
  const newId=()=>{let n;do{n=crypto.getRandomValues(new Uint32Array(1))[0]&0x7fffffff}while(used.has(n));used.add(n);return n};
  const guard=newId();
  const requests=[{addSheet:{properties:{sheetId:guard,title:'Stage_'+guard}}},...oldIds.map(sheetId=>({deleteSheet:{sheetId}}))];
  for(const [title,rows] of Object.entries(tables)){
   const sheetId=newId(),width=rows[0]?.length||1;
   requests.push(
    {addSheet:{properties:{sheetId,title,gridProperties:{rowCount:Math.max(rows.length,2),columnCount:width,frozenRowCount:1}}}},
    {updateCells:{start:{sheetId,rowIndex:0,columnIndex:0},rows:rows.map(r=>({values:r.map(cellVal)})),fields:'userEnteredValue'}},
    {repeatCell:{range:{sheetId,startRowIndex:0,endRowIndex:1},cell:{userEnteredFormat:{backgroundColor:{red:0.07,green:0.25,blue:0.45},textFormat:{bold:true,foregroundColor:{red:1,green:1,blue:1}}}},fields:'userEnteredFormat(backgroundColor,textFormat)'}},
    {updateDimensionProperties:{range:{sheetId,dimension:'COLUMNS',startIndex:0,endIndex:width},properties:{pixelSize:200},fields:'pixelSize'}}
   );
  }
  requests.push({deleteSheet:{sheetId:guard}});
  return {requests};
 }
 function decode(data){
  const tables=Object.create(null),ids=[];
  if(!Array.isArray(data?.sheets)||!data.sheets.length)throw Error('پاسخ Google Sheets نامعتبر است.');
  for(const sheet of data.sheets){
   const {title,sheetId}=sheet.properties;
   if(!Number.isInteger(sheetId)||Object.hasOwn(tables,title))throw Error('ساختار تب‌های Google Sheets نامعتبر است.');
   ids.push(sheetId);
   const rows=(sheet.data?.[0]?.rowData||[]).map(r=>(r.values||[]).map(c=>{
    const v=c.userEnteredValue;if(!v)return null;
    if(Object.hasOwn(v,'formulaValue'))throw Error('فرمول غیرمجاز در فایل مقصد یافت شد.');
    return v.stringValue??v.numberValue??v.boolValue??null;
   }));
   const width=rows[0]?.length||0;
   for(const row of rows){while(row.length<width)row.push(null)}
   tables[title]=rows;
  }
  return {tables,ids};
 }
 async function publish({token,tables,config,persist}){
  if(!token||typeof token!=='string')throw Error('توکن OAuth معتبر نیست.');
  if(!/^[0-9a-f]{32}$/.test(config.tag||''))config.tag=nonce();
  async function req(url,body){
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),30000);
   try{
    const res=await fetch(url,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body,signal:ctrl.signal,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
    if(!res.ok)throw Error('خطای Google API ('+res.status+') — مجوز یا اتصال را بررسی کنید.');
    return await res.json();
   }finally{clearTimeout(timer)}
  }
  const saveCfg=patch=>{Object.assign(config,patch);if(persist)persist(config)};
  if(!config.file){
   if(config.creating){
    const q=encodeURIComponent("appProperties has { key='sarmayeExport' and value='"+config.tag+"' } and trashed=false");
    const list=await req(FILES+'?spaces=drive&fields=files(id)&q='+q);
    if(list.files?.length!==1)throw Error('نتیجهٔ ایجاد فایل قبلی مشخص نیست. لطفاً دوباره امتحان کنید.');
    saveCfg({file:list.files[0].id,creating:false});
   }else{
    saveCfg({creating:true});
    const made=await req(FILES+'?fields=id',JSON.stringify({name:'Sarmaye AI · '+config.tag.slice(0,8),mimeType:MIME,appProperties:{sarmayeExport:config.tag}}));
    if(!validId(made.id))throw Error('ساخت فایل در Google Drive ناموفق بود.');
    saveCfg({file:made.id,creating:false});
   }
  }
  const inspect=async()=>assertPrivate(await req(FILES+'/'+config.file+'?fields='+FIELDS),config);
  const read=async()=>decode(await req(SHEETS+config.file+'?fields=sheets(properties(sheetId,title),data(rowData(values(userEnteredValue))))'));
  await inspect();
  const current=await read();
  const history=current.tables.History||[['snapshot_utc','scope','events']];
  const metaMap=Object.fromEntries((tables.Meta||[]).slice(1));
  const nextTables={...tables,History:[...history.slice(-19),[metaMap.snapshot_utc||new Date().toISOString(),metaMap.scope||'summary',metaMap.event_count||0]]};
  const body=JSON.stringify(batch(nextTables,current.ids));
  if(new TextEncoder().encode(body).length>8000000)throw Error('حجم داده‌ها از سقف Google Sheets بیشتر است.');
  const expectedDigest=await hashObj(nextTables);
  await inspect();
  await req(SHEETS+config.file+':batchUpdate',body);
  const verified=await read();
  const actualDigest=await hashObj(verified.tables);
  if(actualDigest!==expectedDigest)throw Error('بررسی بازخوانی داده‌های ارسالی ناموفق بود.');
  saveCfg({lastAt:new Date().toISOString(),lastDigest:expectedDigest});
  return {fileId:config.file,url:'https://docs.google.com/spreadsheets/d/'+config.file+'/edit',digest:expectedDigest};
 }
 return {validId,nonce,assertPrivate,batch,decode,publish};
})();

function openAiPanel(){
 const prices=unitPriceMap();
 const aiCfgKey='plus.ai.1.client';
 const aiDriveKey='plus.ai.1.drive';
 let savedClient='';try{savedClient=localStorage.getItem(aiCfgKey)||''}catch{}
 const loadCfg=()=>{try{return JSON.parse(localStorage.getItem(aiDriveKey)||'{}')||{}}catch{return {}}};
 const saveCfg=c=>{try{localStorage.setItem(aiDriveKey,JSON.stringify(c))}catch{}};
 const existingCfg=loadCfg();
 show('Sarmaye AI · تحلیل هوشمند و خروجی',
  '<p class="rt">گزارش مالی خلاصه یا کامل روی همین دستگاه ساخته می‌شود و بدون اجازهٔ شما جایی ارسال نمی‌شود. می‌توانید فایل تحلیلی را دانلود کنید، متن دستور تحلیلگر را کپی کنید یا به Google Sheets شخصی وصل شوید.</p>'+
  select('aiScope','محدودهٔ گزارش',{summary:'خلاصهٔ مالی، املاک، ارز و نقدینگی (پیشنهادی)',full:'کامل با ریز تراکنش‌ها'},'summary')+
  '<div class="actions"><button type="button" id="aiCheck" class="primary">بررسی روی دستگاه</button><button type="button" id="aiDownload" class="secondary">دانلود کارپوشهٔ JSON</button><button type="button" id="aiPrompt" class="secondary">کپی دستور تحلیلگر</button></div>'+
  '<div id="aiOut" class="mt">'+(existingCfg.file?'<a class="secondary full fileButton" href="https://docs.google.com/spreadsheets/d/'+esc(existingCfg.file)+'/edit" target="_blank" rel="noopener noreferrer">باز کردن آخرین Google Sheet خصوصی</a>':'')+'</div>'+
  '<details class="mt"><summary>اتصال و ارسال به Google Sheets خصوصی</summary>'+
  '<p class="rt">با شناسهٔ OAuth وب خود (یا توکن دسترسی موقت) گزارش را به‌صورت خصوصی و اتمیک به Google Sheets ارسال کنید. هیچ کلید یا توکنی ذخیره نمی‌شود.</p>'+
  '<label>Google OAuth Client ID<input id="aiClient" dir="ltr" placeholder="xxxx.apps.googleusercontent.com" value="'+esc(savedClient)+'"></label>'+
  '<div class="actions"><button type="button" id="aiSaveClient" class="secondary">ذخیرهٔ Client ID</button><button type="button" id="aiOauthSend" class="primary">اتصال با Google و ارسال به Sheets</button></div>'+
  '<details class="mt"><summary>ارسال با توکن OAuth دستی (اختیاری)</summary>'+
  '<label>توکن دسترسی موقت (فقط در حافظهٔ نشست)<input id="aiToken" type="password" dir="ltr" autocomplete="off" placeholder="ya29..."></label>'+
  '<button type="button" id="aiTokenSend" class="secondary full mt">ارسال با این توکن</button></details>'+
  '<small class="rt" style="display:block;margin-top:8px">نشانی مجاز OAuth: <bdi dir="ltr">'+esc(location.origin+location.pathname)+'</bdi></small></details>');
 const liquidityWarning=tables=>tables.Liquidity.length===1?
  '<p class="neg">جمع مبالغ از محدودهٔ دقیق پیش‌بینی خارج است. گزارش بدون پیش‌بینی نقدینگی تهیه شد.</p>':'';
 $('#aiCheck').onclick=()=>{
  const tables=buildAiTables(all,$('[name=aiScope]').value,prices);
  $('#aiOut').innerHTML=liquidityWarning(tables)+'<div class="preview">'+Object.entries(tables).map(([k,rows])=>row(k,fa(rows.length-1)+' ردیف')).join('')+'</div>';
 };
 $('#aiDownload').onclick=()=>{
  const tables=buildAiTables(all,$('[name=aiScope]').value,prices);
  const blob=new Blob([JSON.stringify(tables,null,2)],{type:'application/json'});
  releaseFile();downloadUrl=URL.createObjectURL(blob);
  $('#aiOut').innerHTML=liquidityWarning(tables)+'<a class="primary full mt fileButton" href="'+downloadUrl+'" download="Sarmaye-AI-'+Date.now()+'.json">ذخیرهٔ فایل تحلیلی JSON</a>';
 };
 $('#aiPrompt').onclick=async()=>{
  try{await navigator.clipboard.writeText(AI_PROMPT);toast('دستور تحلیلگر کپی شد.')}
  catch{$('#aiOut').innerHTML='<textarea readonly>'+esc(AI_PROMPT)+'</textarea>'}
 };
 $('#aiSaveClient').onclick=()=>{
  const v=$('#aiClient').value.trim();
  try{localStorage.setItem(aiCfgKey,v);toast('تنظیم ذخیره شد.')}catch{toast('ذخیره نشد.')}
 };
 async function runPublish(token){
  const out=$('#aiOut');
  out.innerHTML='<p class="rt">در حال ارسال و راستی‌آزمایی فایل خصوصی در Google Drive…</p>';
  try{
   const cfg=loadCfg();
   const tables=buildAiTables(all,$('[name=aiScope]').value,prices);
   const res=await aiDrive.publish({token,tables,config:cfg,persist:saveCfg});
   out.innerHTML=liquidityWarning(tables)+'<div class="preview">'+row('وضعیت ارسال','موفق و تأییدشده')+row('امضای صحت',res.digest.slice(0,12))+'</div><a class="primary full mt fileButton" href="'+esc(res.url)+'" target="_blank" rel="noopener noreferrer">باز کردن Google Sheet</a>';
   toast('گزارش در Google Sheets ذخیره شد.');
  }catch(err){out.innerHTML='<p class="neg">'+esc(err.message)+'</p>'}
 }
 $('#aiTokenSend').onclick=()=>{
  const t=$('#aiToken').value.trim();
  if(!t)return toast('توکن را وارد کنید.');
  $('#aiToken').value='';
  runPublish(t);
 };
 $('#aiOauthSend').onclick=()=>{
  const clientId=$('#aiClient').value.trim();
  if(!clientId)return toast('ابتدا Google OAuth Client ID را وارد کنید.');
  const state=aiDrive.nonce();
  const redirect=location.origin+location.pathname;
  const authUrl='https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({
   client_id:clientId,redirect_uri:redirect,response_type:'token',
   scope:'https://www.googleapis.com/auth/drive.file',state,prompt:'consent'
  }).toString();
  const pop=window.open(authUrl,'sarmaye_oauth','width=520,height=640');
  if(!pop)return toast('پنجرهٔ ورود Google توسط مرورگر مسدود شد. از توکن دستی استفاده کنید.');
  const started=Date.now();
  const poll=setInterval(()=>{
   if(pop.closed||Date.now()-started>180000){clearInterval(poll);return}
   try{
    if(pop.location.origin===location.origin&&pop.location.hash.includes('access_token=')){
     const hash=new URLSearchParams(pop.location.hash.slice(1));
     const token=hash.get('access_token'),gotState=hash.get('state');
     pop.close();clearInterval(poll);
     if(gotState!==state||!token)return toast('تطابق امنیتی OAuth ناموفق بود.');
     runPublish(token);
    }
   }catch{}
  },500);
 };
}

function attachAmountHelper(inputEl,formEl,onChange){
 if(!inputEl||inputEl.dataset.helper)return;
 inputEl.dataset.helper='1';
 const wrap=document.createElement('div');
 wrap.className='amtHelper';
 wrap.innerHTML='<div class="amtWords" aria-live="polite"></div><div class="amtQuick">'+
  '<button type="button" data-mult="1000">× هزار</button>'+
  '<button type="button" data-mult="1000000">× میلیون</button>'+
  '<button type="button" data-op="+">+</button>'+
  '<button type="button" data-op="-">−</button>'+
  '<button type="button" data-eq="1">=</button></div>';
 inputEl.closest('label')?.after(wrap);
 const words=wrap.querySelector('.amtWords');
 const refresh=()=>{
  const v=evalExpr(inputEl.value);
  words.textContent=v?amtWords(v):'';
  wrap.querySelector('[data-eq]').hidden=!hasExprOp(inputEl.value);
 };
 wrap.onclick=ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.mult){
   const cur=evalExpr(inputEl.value);
   if(cur){inputEl.value=fa(cur*Number(b.dataset.mult));}
   else if(!cleanNumText(inputEl.value)){inputEl.value=fa(Number(b.dataset.mult))}
  }else if(b.dataset.op){
   const t=inputEl.value.trim();
   if(t&&!/[+-]\s*$/.test(t))inputEl.value=t+' '+b.dataset.op+' ';
  }else if(b.dataset.eq){
   const v=evalExpr(inputEl.value);
   if(v)inputEl.value=fa(v);
  }
  refresh();inputEl.focus({preventScroll:true});
  if(onChange)onChange();
 };
 inputEl.addEventListener('input',refresh);
 refresh();
}

return {dayGap,recurringWindow,homeLiquidity,previewLiquidity,BANKS,BANK_MAP,CARD_COLORS,ASSET_LABELS,MANUAL_ASSET_CODES,HORIZONS,DEFAULT_CATS,CAT_ICONS,bankInfo,bankBadge,categoryVisual,loanStats,calcLoanAmortization,categoryAvg3m,resolveCategory,mergedCategories,normInput,cleanNumText,evalExpr,hasExprOp,fmtCard,fmtExp,fmtIban,amtWords,extractTags,allTags,matchSmsRule,effectiveBudget,budgetPace,parseStatementJSON,computeLiquidityPlan,buildAiTables,AI_PROMPT,aiDrive,unitPriceMap,liveAccountValue,openAccountEdit,openAccountDelete,openBalanceAdjust,openAccountMerge,openCategories,openRecurring,openSmsRules,openBalanceAudit,openStatementImport,openLiquidity,collectNotifications,openNotifications,openLoanEdit,openLoanDelete,openLoanRelink,openTagsReport,openAiPanel,attachAmountHelper};
})();
if(typeof module!=='undefined')module.exports=Finance;
