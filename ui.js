'use strict';
const $=s=>document.querySelector(s);
const {names,types,fx,estate}=Book;
let accounts={},places={};
const safeNames=obj=>Object.fromEntries(Object.entries(obj).map(([key,value])=>[key,esc(value)]));
const icons={
 dots252:'M12 5h.01M12 12h.01M12 19h.01 M11 5a1 1 0 1 0 2 0a1 1 0 1 0-2 0 M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0 M11 19a1 1 0 1 0 2 0a1 1 0 1 0-2 0',
 cart249:'M2 4h3l3 12h12l2-9H6M9 20h1m8 0h1',
 car249:'M4 10l2-6h12l2 6M3 10h18v8H3ZM6 14h2m8 0h2M5 18v2m14-2v2',
 care249:'M3 3h18v18H3ZM12 7v10M7 12h10',
 family249:'M2 20v-2q0-5 7-5t7 5v2M5 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M17 4q6 3 0 6m1 4q4 1 4 6',
 study249:'M2 6q6-3 10 0 5-3 10 0v14q-5-3-10 0-4-3-10 0ZM12 6v14',
 home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
 finance:'M3 7v12a2 2 0 0 0 2 2h15V7H5a2 2 0 0 1 0-4h12v4M20 12h-5v4h5',
 exchange:'M3 7h17l-4-4M21 17H4l4 4',
 property:'M3 21h18M5 21V4h10v17m0-12h5v12M9 8h2m-2 4h2m-2 4h2',
 more:'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z',
 add:'M5 12h14M12 5v14',close:'M6 6l12 12M6 18 18 6',search:'M17 17l5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
 eye:'M2 12Q12-4 22 12 12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 hidden:'M3 3l18 18M7 6Q4 8 2 12q6 9 14 6M11 5q6-1 11 7l-2 3M9 10q-2 5 5 5',
 next:'m15 6-6 6 6 6',expense:'M4 9h16l-1 12H5ZM9 10V6a3 3 0 0 1 6 0v4',
 income:'M2 5h20v14H2zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0M5 12h.3M19 12h.3',
 repair:'m4 20 9-9q-3-9 6-9l-4 4 3 3 4-3q0 8-7 7l-9 9Z',
 reset:'M3 10a9 9 0 1 1 1 7M3 4v6h6',
 history:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 7v5l4 2',
 chart:'M3 3v18h18M7 16v-3m5 3V8m5 8V5',
 check:'m4 12 5 5L20 6',list:'M3 6h2m3 0h13M3 12h2m3 0h13M3 18h2m3 0h13'
};
const I=(i,w=22)=>'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[i]+'"/></svg>';
const pages={home:'خانه',transactions:'تراکنش‌ها',hub:'بخش‌ها',finance:'حساب‌ها',loans:'وام و اقساط',exchange:'صرافی',property:'املاک و اجاره',budgets:'بودجه',reports:'گزارش‌ها',more:'تنظیمات'};
const colors={property:'#4564eb',finance:'#0f9f92',exchange:'#9563dc',receivable:'#db8135',investment:'#2184b7'};
const kinds={finance:['expense','income','transfer'],exchange:fx,property:estate};
const labels={property:'املاک',finance:'حساب‌ها',exchange:'ارزها'};
const day=86400000,preference='studio.which.2',themeKey='plus.theme.1',appNameKey='plus.appName.1';
function getTheme(){try{const v=localStorage.getItem(themeKey);return ['light','dark','auto'].includes(v)?v:'auto'}catch{return 'auto'}}
function applyTheme(mode=getTheme()){
 const root=document.documentElement;
 if(mode==='light'||mode==='dark')root.dataset.theme=mode;else delete root.dataset.theme;
 const dark=mode==='dark'||(mode==='auto'&&typeof matchMedia==='function'&&matchMedia('(prefers-color-scheme: dark)').matches);
 const meta=document.querySelector('meta[name="theme-color"]');
 if(meta)meta.setAttribute('content',dark?'#0d1424':'#f5f7fb');
}
applyTheme();
if(typeof matchMedia==='function')try{matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>{if(getTheme()==='auto')applyTheme('auto')})}catch{}
function getAppName(){try{return (localStorage.getItem(appNameKey)||'').trim()}catch{return ''}}
let blank=false;
try{blank=localStorage.getItem(preference)==='blank'}catch{}
const currentKey=()=>blank?'studio.practice.2':'studio.sandbox.1';
let key=currentKey();
let renderedEvents=null,renderedBlank=null;
const readBook=events=>Book.read(events,blank,null,record?.events);
const setup=['renewal','newAccount','newPlace','lease'];
const sections={locationConfig:'exchange',orderMeta:'exchange',placeMeta:'property',leaseMeta:'property',tenantRecord:'property',propertyConfig:'property',chequeMeta:'property',rentTarget:'property',accountMeta:'finance',balanceAdjust:'finance',mergeAccount:'finance',categoryConfig:'finance',recurring:'finance',recurringSkip:'finance',loanMeta:'finance',smsRule:'finance',wealthPlan:'finance',recoverCost:'property',propertyMirror:'finance',fxCount:'exchange',budget:'finance',cheque:'property',chequeState:'property',fxSpend:'exchange',fxSwap:'exchange',fxStart:'exchange',payPartner:'property',closeLease:'property',investMark:'finance',investDelta:'finance',bankRecord:'finance',priorFx:'exchange',priorRent:'property',priorDeposit:'property',fxMark:'exchange',relocate:'exchange',custody:'exchange',renewal:'property',order:'exchange',settle:'exchange',deliver:'exchange',balanceCheck:'finance',loan:'finance',payment:'finance',sms:'finance',newAccount:'finance',newPlace:'property',lease:'property'};
const configKinds=new Set(['locationConfig','orderMeta','accountMeta','categoryConfig','recurring','recurringSkip','loanMeta','smsRule','wealthPlan','placeMeta','leaseMeta','tenantRecord','propertyConfig','chequeMeta','rentTarget']);
const actionsTitle={renewal:'تمدید قرارداد',newAccount:'حساب جدید',newPlace:'ملک جدید',lease:'قرارداد اجاره'};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=new Intl.NumberFormat('fa-IR',{maximumFractionDigits:2});
const formatters=new Map();
const fd=(x,opts={day:'numeric',month:'long'})=>{
 const id=JSON.stringify(opts);
 if(!formatters.has(id))formatters.set(id,new Intl.DateTimeFormat('fa-IR-u-ca-persian',{...opts,timeZone:'Asia/Tehran'}));
 return formatters.get(id).format(x);
};
const today=()=>fd(Date.now(),{year:'numeric',month:'long',day:'numeric'});
const fa=x=>fmt.format(x);
const money=x=>hidden?'••••••':fa(x);
const signed=x=>hidden?'••••••':'<bdi dir="ltr">'+(x<0?'−':x>0?'+':'')+fa(Math.abs(x))+'</bdi>';
const link=(act,text,cls='',aria='')=>'<button type="button" class="'+cls+'" data-do="'+act+'" '+(aria?'aria-label="'+aria+'"':'')+'>'+text+'</button>';
const icon=(action,art,label)=>link(action,I(art),'icon',label);
const row=(a,b)=>'<div class="line"><span>'+a+'</span><b>'+b+'</b></div>';
const badge=(ic,cl='')=>'<span class="badge '+cl+'">'+I(ic)+'</span>';
const panel=(title,body)=>'<div class="panel"><h2>'+title+'</h2>'+body+'</div>';
const pageOf=k=>sections[k]||(fx.includes(k)?'exchange':estate.includes(k)?'property':'finance');
const art=k=>icons[k]?k:sections[k]||(k==='repair'?'repair':k==='transfer'||fx.includes(k)?'exchange':estate.includes(k)?'property':k);
const modal=$('#modal');
let page='home',hidden=false,period=30,record,raw=null,temp=false,blocked=false,timer,all;
let vault,studioLocked=true,writing=false;
function initialSample(){
 const seed='studio.sampleTime.4';
 let at=Number(localStorage.getItem(seed));
 if(!Number.isSafeInteger(at)||at<1000000000000||at>Date.now()){
   at=Date.now();localStorage.setItem(seed,String(at));
 }
 return Book.demo(at);
}
function load(checked){
 raw=vault.current(key);
 // The user may have switched journals during the asynchronous unlock.
 if(checked?.key===key&&checked.text===raw){
  record=checked.record;all=checked.book;
  renderedEvents=record.events;renderedBlank=blank;
  return;
 }
 record=raw===null?{events:blank?[]:initialSample()}:vault.parse(raw,key);
}
async function save(events,restore=false){
 if(studioLocked||writing)throw Error('ثبت دیگری در جریان است.');
 if(blank&&!migrationSession&&!vault.secured())throw Error('ابتدا قفل دفتر شخصی را فعال کنید.');
 if(migrationSession&&events.at(-1)?.kind==='reverse'&&migrationSession.data.plan.events.some(e=>e.id===events.at(-1).target))
   throw Error('ردیف مبدأ فقط خواندنی است. تطبیق را در بررسی فایل‌ها اصلاح کنید.');
 if(migrationSession){
  const next=readBook(events);
  if(restore)throw Error('بازیابی در دفتر موقت غیرفعال است.');
  record={events};all=next;renderedEvents=events;renderedBlank=blank;await SmsBox.settled();return;
 }
 const previous={events:record.events,at:Date.now()};
 // PLUS is append-only between restores. Keep the prior restore point
 // without duplicating a potentially large journal on every new entry.
 const updated={events,...(record.transfer?{transfer:record.transfer}:{}),previous:restore||record.transfer?undefined:previous,beforeRestore:restore?previous:record.beforeRestore};
 writing=true;
 const lockedBtns=modal.open?[...modal.querySelectorAll('button[data-do]:not(:disabled)')]:[];
 for(const b of lockedBtns)b.disabled=true;
 try{
   const {text,book:next}=await vault.commit(key,raw,updated,undefined,true,restore);
   if(studioLocked)throw Error();
   raw=text;record=updated;all=next;renderedEvents=events;renderedBlank=blank;
   // Commit the journal first. A failed sidecar cleanup must never undo a bank receipt.
   await SmsBox.settled();
 }finally{
   writing=false;
   for(const b of lockedBtns)if(b.isConnected)b.disabled=false;
 }
}
function show(title,html){
 if(studioLocked)return;
 Settings245.begin();
 modal.classList.remove('record24');
 modal.innerHTML='<div class="between dialogHead"><h2 id="dialogTitle">'+title+'</h2>'+icon('close','close','بستن')+'</div><div class="dialogBody">'+html+'</div>';
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
 $('#dialogTitle').tabIndex=-1;
 $('#dialogTitle').focus({preventScroll:true});
}
function toast(s){clearTimeout(timer);$('#notice').textContent=s;timer=setTimeout(()=>$('#notice').textContent='',2200)}
// Show a shortcut to the saved row even when its effective date places it below recent activity.
function expenseReceipt(id){
 const notice=$('#notice');
 clearTimeout(timer);
 notice.innerHTML=I('check',20)+'هزینه ثبت شد.'+link('detail:'+id,'مشاهدهٔ ثبت','receiptLink');
 timer=setTimeout(()=>notice.replaceChildren(),5500);
}
function ledgerStatus(){
 const state=all.state;
 const info=['<p class="rt">«نقد و بانک» ماندهٔ حساب‌های غیرسرمایه‌گذاری در دفتر است. موجودی کل حساب‌ها شامل حساب‌های سرمایه‌گذاری هم می‌شود. برای مقایسه با بانک، از «تطبیق مانده با بانک» استفاده کنید.</p>'];
 if(!migrationSession&&!temp&&!blocked&&vault.secured())info.push('<p class="preview" id="savedTime" role="status">بررسی زمان ذخیرهٔ دستگاه…</p>');
 if(!hidden){
  info.push(row('خالص دارایی به تومان',money(all.summary.net))+row('موجودی حساب‌ها',money(all.summary.cash))+row('بدهی ثبت‌شده',money(all.summary.debt)));
  const rates=Object.keys(names).filter(c=>state.qty[c]);
  if(rates.length)info.push(link('rateHistory','نرخ مبنای دفتر و تاریخچهٔ نرخ‌ها','secondary full mt'));
  const appraisals=new Map();
  for(const e of all.rows)if(e.kind==='mark'||e.kind==='newPlace')appraisals.set(e.kind==='mark'?e.property:e.id,e.effective??e.at);
  if(Object.keys(places).length)info.push('<h3 class="mt">تاریخ ارزش‌گذاری در دفتر</h3>'+Object.entries(places).map(([id,title])=>row(title,appraisals.has(id)?fd(appraisals.get(id),{dateStyle:'medium'}):'تاریخ نامشخص')).join(''));
  const messages=Object.keys(accounts).map(id=>[id,SmsBox.lastBalanceFor?.(id)]).filter(([,m])=>m?.day);
  if(messages.length)info.push('<h3 class="mt">تاریخ آخرین پیامک دارای مانده</h3>'+messages.map(([id,m])=>row(accounts[id],stamp(m.day))).join(''));
 }
 info.push(link('report','کارنامه و تغییرات دارایی','primary full mt'));
 if(!migrationSession&&!hidden)info.push(link('balAudit','تطبیق مانده با بانک','secondary full mt'));
 show('وضعیت دفتر',info.join(''));
 const target=$('#savedTime');
 if(target)device.points().then(({time})=>{
  if(target.isConnected&&!studioLocked)target.textContent=time?'آخرین ذخیرهٔ محلی روی دستگاه · '+fd(time,{dateStyle:'medium',timeStyle:'short'}):'نسخهٔ محلی ثبت نشده است.';
 }).catch(()=>{if(target.isConnected&&!studioLocked)target.textContent='زمان ذخیرهٔ محلی در دسترس نیست.'});
}
function homeMesh(){
 const mesh=Array.from({length:22},(_,i)=>'<path d="M-50 '+(60+i*6)+' C95 '+(160+i*5)+' 80 '+(-40+i*5)+' 235 '+(-40+i*4)+'"/>').join('');
 return '<svg class="mesh" aria-hidden="true" viewBox="0 0 220 180" stroke="#78e3be" stroke-width=".8" fill="none">'+mesh+'</svg>';
}
function displayHome(v,exact){
 return '<bdi dir="ltr" class="'+(!hidden&&Math.abs(v)>=1e11?'wideAmount':'')+'">'+summaryAmount(v,exact).replaceAll('٬','٬<wbr>')+'</bdi>';
}
function assets250(){
 const s=all.summary;
 return '<details class="panel wealth250"><summary>وضعیت دارایی و بدهی</summary>'+'<div class="cashDebt">'+link('ledgerStatus','<small>'+(s.unknown?'خالص دارایی با بدهی‌های ثبت‌شده':'خالص دارایی')+' '+I('info',15)+'</small>'+displayHome(s.net),'heroAccounts heroInfo')+'<div><small>'+(s.unknown?'بدهی ثبت‌شده':'کل بدهی')+'</small>'+displayHome(s.debt)+'</div></div>'+'</details>';
}
function hero(bank,plan,alerts){
 const cash=plan.cash;
 return '<section class="panel cash250" aria-label="نقدینگی امروز">'+homeMesh()+'<div class="row248">'+
  link('page:finance',I('finance',19)+' نقد و بانک امروز '+I('next',16),'bank246','نقد و بانک امروز، مشاهدهٔ حساب‌ها')+
  '<span class="figure">'+(cash==null?'خارج از محدوده':displayHome(cash))+' <small>تومان</small></span></div>'+
  alerts+HomeInsights.timeline(plan)+(bank.length?'<div class="quickBalances">'+bank.slice(0,2).map((a,i)=>link('account:'+a,'<small>'+(hidden?'حساب '+fa(i+1):accounts[a])+'</small>'+displayHome(all.state.cash[a],true),'heroAccounts')).join('')+'</div>':'')+'</section>';
}
function homePerformance(days=period){
 const now=Date.now();
 const first=blank&&all.rows.length&&fd(all.rows[0].at,{dateStyle:'short'})===fd(now,{dateStyle:'short'});
 const stats=Book.performance(all.rows,now,first?1:days);
 return {first,stats};
}
function periodReview({first,stats}){
 const {series:vs,change:delta}=stats,min=Math.min(...vs),max=Math.max(...vs);
 const daily='<div class="daily"><div>درآمد'+(first?' امروز':' دوره')+'<b>'+money(stats.income)+'</b></div><div>هزینهٔ'+(first?' امروز':' دوره')+'<b>'+money(stats.expense)+'</b></div></div>';
 const pts=vs.map((y,i)=>[4+492*i/period,max===min?50:87-(y-min)/(max-min)*74]);
 const path='M'+pts.map(([x,y])=>x+','+y).join(' L');
 const chart='<svg role="img" aria-label="تغییر خالص دارایی بدون مانده‌های اولیه در '+fa(period)+' روز" viewBox="0 0 500 110" preserveAspectRatio="none"><defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#68f8e5" stop-opacity=".4"/><stop offset="1" stop-color="#68f8e5" stop-opacity="0"/></linearGradient></defs><path d="M4 14H496M4 49H496M4 84H496" stroke="#ffffff27" stroke-dasharray="4 6"/><path d="'+path+' L496 110H4Z" fill="url(#fade)"/><path d="'+path+'" vector-effect="non-scaling-stroke" fill="none" stroke="#70f3dd" stroke-linejoin="round" stroke-width="2.8"/><circle cx="496" cy="'+pts.at(-1)[1]+'" r="4" fill="#77ffe3" stroke="white" stroke-width="2"/></svg>';
 return '<section class="hero periodReview"><div class="between"><h2>تغییرات دوره</h2><span>تومان</span></div><div class="trend '+(!hidden&&delta<0?'negative':'')+'">'+signed(delta)+'<span class="caption">تومان '+(first?'امروز':'در '+fa(period)+' روز اخیر')+(stats.openings?'، بدون ماندهٔ اولیه':'')+'</span></div>'+(first?'':'<div class="plot">'+(hidden?'':chart)+'</div><div class="periods">'+[7,30,90].map((d,i)=>'<button type="button" data-do="range:'+d+'" class="'+(period===d?'on':'')+'" aria-pressed="'+(period===d)+'">'+['۷ روز','۳۰ روز','۹۰ روز'][i]+'</button>').join('')+'</div>')+daily+'</section>';
}
function allocation(){
 const {property,cash,foreign,deposits,gross,unknown}=all.summary;
 const investments=all.rows.filter(e=>e.kind==='newAccount'&&e.role==='investment').reduce((n,e)=>Book.cashAdd(n,all.state.cash[e.id]),0);
 const parts=[['property',property],['property',all.summary.receivables,'طلب اجاره و هزینه از شریک','receivable'],['finance',Book.cashAdd(cash,-investments)],...(investments?[['finance',investments,'حساب‌های سرمایه‌گذاری','investment']]:[]),['exchange',foreign,'ارز موجود'],['exchange',all.summary.prepaid,'پیش‌پرداخت و طلب صرافی','receivable']].filter(([,v])=>v>0);
 let offset=0;
 const ring=!hidden&&gross>0&&cash>=0?'<svg class="ring" viewBox="0 0 42 42" aria-hidden="true">'+parts.map(([k,v,,color=k])=>{
  const share=100*v/gross;
  const segment='<circle cx="21" cy="21" r="15.915494" fill="none" stroke="'+colors[color]+'" stroke-width="6" stroke-dasharray="'+share+' 100" stroke-dashoffset="'+(-offset)+'" transform="rotate(-90 21 21)"/>';
  offset+=share;return segment;
 }).join('')+'</svg>':'';
 return '<div class="panel allocation"><div class="between"><div class="right">'+ring+'<h2>ترکیب دارایی‌ها</h2></div><small>تومان</small></div>'+
 parts.map(([k,v,title,color=k])=>link('page:'+k,'<span class="right"><i class="dot" style="background:'+colors[color]+'"></i>'+(title||labels[k])+'<small>'+(hidden?'':fa(gross?Math.round(v*100/gross):0)+'٪')+'</small></span><span class="right"><b>'+money(v)+'</b>'+I('next',15)+'</span>','line legend')).join('')+
 row('جمع دارایی پیش از بدهی',money(gross))+(deposits?row('ودیعه‌های قابل استرداد',signed(-deposits)):'')+priceNote()+
 (all.summary.partners?row('بدهی به شریک از اجاره',signed(-all.summary.partners)):'')+
 (all.summary.unpaid?row('بدهی صرافی',signed(-all.summary.unpaid)):'')+(all.summary.principal?row('اصل وام‌های مشخص',signed(-all.summary.principal)):'')+row('جمع بدهی مشخص',money(all.summary.debt))+row('خالص پس از بدهی مشخص',money(all.summary.net))+(unknown?link('loans','ماندهٔ اصل '+fa(unknown)+' وام مشخص نیست','plain attention'):'')+'</div>';
}
function describe(e){
 const k=e.kind,c=e.currency;
 if(k==='locationConfig')return 'محل نگهداری ارز · '+esc(e.name||e.op||'');
 if(k==='orderMeta')return 'ویرایش معاملهٔ مرحله‌ای';
 if(k==='placeMeta')return 'ویرایش مشخصات · '+(places[e.property]||'ملک');
 if(k==='leaseMeta')return 'ویرایش قرارداد · '+(places[e.property]||'ملک');
 if(k==='tenantRecord')return 'مستأجر · '+esc(e.name||'حذف');
 if(k==='propertyConfig')return 'تنظیمات یادآور املاک';
 if(k==='chequeMeta')return 'ویرایش چک · '+(places[e.property]||'ملک');
 if(k==='rentTarget')return 'تغییر ماه اجاره · '+(places[e.property]||'ملک');
 if(k==='accountMeta')return 'ویرایش حساب · '+(accounts[e.account]||'حساب');
 if(k==='balanceAdjust')return 'اصلاح مانده · '+(accounts[e.account]||'حساب');
 if(k==='mergeAccount')return 'ادغام به '+(accounts[e.to]||'حساب');
 if(k==='categoryConfig')return (e.deleted?'حذف دسته · ':'دسته · ')+esc(e.name||'');
 if(k==='recurring')return (e.deleted?'حذف تکراری · ':'تکراری · ')+esc(e.name||'');
 if(k==='recurringSkip')return 'رد نوبت تکراری';
 if(k==='loanMeta')return 'ویرایش وام · '+esc(all.state.loans[e.loan]?.name||e.name||'');
 if(k==='smsRule')return (e.deleted?'حذف قاعده پیامک':'قاعده پیامک · '+esc(e.keyword||''));
 if(k==='wealthPlan')return 'به‌روزرسانی برنامهٔ نقدینگی';
 if(k==='recoverCost')return types[k]+' · '+places[e.property];
 if(k==='propertyMirror')return types[k]+' · '+accounts[e.account];
 if(k==='fxCount')return 'شمارش '+names[c]+' · '+(hidden?'محل':esc(e.location));
 if(k==='budget')return 'بودجهٔ '+budgetLabel(e.month)+' · '+(hidden?'دسته':esc(e.category));
 if(k==='cheque'||k==='chequeState')return types[k]+' · '+(places[e.property]||'ملک');
 if(['fxSpend','fxStart','fxSwap'].includes(k))return types[k]+' · '+money(e.quantity/100)+' '+names[c]+(e.dest?' به '+money(e.received/100)+' '+names[e.dest]:'');
 if(k==='payPartner'&&e.direction==='in')return 'دریافت از شریک · '+(e.partnerParts?fa(e.partnerParts.length)+' ملک':places[e.property]);
 if(k==='rent'&&all.state.owners[e.property]?.collector==='partner')return 'وصول توسط شریک · '+places[e.property];
 if(k==='payPartner'&&e.partnerParts)return 'تسویه با شریک · '+fa(e.partnerParts.length)+' ملک';
 if(k==='payPartner'||k==='closeLease')return types[k]+' · '+(places[e.property]||'ملک');
 if(k==='priorFx')return (e.direction==='buy'?'خرید ':'مصرف ')+money(e.quantity/100)+' '+names[c];
 if(k==='priorRent'||k==='priorDeposit')return types[k]+' · '+places[e.property];
 if(k==='bankRecord'&&e.entry==='excluded')return 'ثبت تکراری · بدون اثر مالی';
 if(k==='relocate')return 'جابه‌جایی '+names[c];
 if(k==='custody')return types[k];
 if(k==='order')return orderName(e);
 if(k==='settle'||k==='deliver')return types[k]+' · '+names[c];
 if(k==='renewal')return 'تمدید · '+(places[e.property]||'ملک');
 if(k==='balanceCheck')return 'اصل وام · '+esc(all.state.loans[e.loan]?.name||'وام قبلی');
 if(k==='loan')return 'وام · '+esc(e.name);
 if(k==='payment')return 'قسط · '+esc(all.state.loans[e.loan]?.name||'وام قبلی');
 if(k==='smsLink')return 'تطبیق پیامک';
 if(k==='newAccount'||k==='newPlace')return esc(e.name);
 if(k==='lease')return 'قرارداد · '+(places[e.property]||'ملک');
 if(k==='buy'||k==='sell')return (k==='buy'?'خرید ':'فروش ')+money(e.quantity/100)+' '+names[c];
 if(k==='fxMark')return e.direction==='income'?'افزایش ارزش ارز در مبدأ':'کاهش ارزش ارز در مبدأ';
 if(k==='rate')return 'نرخ '+names[c];
 if(estate.includes(k))return types[k]+' · '+(places[e.property]||'ملک قبلی');
 if(k==='transfer')return 'انتقال به '+(accounts[e.to]||'حساب قبلی');
 if(hidden)return types[k];
 if(['expense','income'].includes(k)){
  const cat=e.category?Finance.resolveCategory(all.state,k,e.category):'';
  const autoBankNote=['برداشت بانکی','واریز بانکی'].includes(e.note);
  if(cat&&e.note)return autoBankNote?esc(cat)+' · '+esc(e.note):esc(e.note)+' · '+esc(cat);
  if(cat)return esc(cat);
 }
 return e.note?esc(e.note):types[k];
}
function item(e,account,runBal=null,meta=''){
 const k=e.kind;
 const isCatKind=['expense','income'].includes(k)&&e.category;
 const catVis=isCatKind?Finance.categoryVisual(all.state,k,e.category):null;
 const clr=fx.includes(k)?'purple':e.diff.income?'teal':e.diff.expense?'rose':'';
 const icHtml=catVis?'<span class="badge catBadge" style="--cc:'+esc(catVis.color)+'">'+I(icons[catVis.icon]?catVis.icon:k)+'</span>':badge(art(k),clr);
 const tags=!hidden&&e.note?Finance.extractTags(e.note).slice(0,3):[];
 const tagHtml=tags.length?'<span class="miniTags">'+tags.map(t=>'<i class="miniTag">#'+esc(t)+'</i>').join('')+'</span>':'';
 const label=({locationConfig:'محل نگهداری',orderMeta:'معامله',placeMeta:'ویرایش ملک',leaseMeta:'قرارداد',tenantRecord:'دفترچه مستأجران',propertyConfig:'تنظیمات',chequeMeta:'چک',rentTarget:'تخصیص اجاره',accountMeta:'ویرایش حساب',balanceAdjust:'اصلاح مانده',mergeAccount:'ادغام حساب',categoryConfig:'تنظیمات',recurring:'تکراری',recurringSkip:'رد نوبت',loanMeta:'ویرایش وام',smsRule:'قاعده پیامک',wealthPlan:'نقدینگی',fxCount:'بدون تغییر موجودی',budget:'سقف ماهانه',cheque:'بدون اثر بانکی',chequeState:'بدون اثر بانکی',fxStart:'بهای اولیه',fxSpend:'بهای مصرف',fxSwap:'تبدیل',closeLease:'قرارداد',priorRent:'رسید املاک',priorDeposit:'رسید املاک',priorFx:'بهای تمام‌شده',fxMark:'بدون اثر نقدی',relocate:'انتقال داخلی',custody:'صرافی',order:'مبلغ نهایی',deliver:'ارزش معامله',renewal:'اجارهٔ ماهانه',balanceCheck:'طبق اعلام بانک',loan:e.installments?'قسط اول':'مبلغ هر قسط',newPlace:'ارزش اولیه',newAccount:'ماندهٔ اولیه',lease:'اجارهٔ ماهانه'})[k]||(k==='mark'||k==='rate'?'ارزش‌گذاری':k==='transfer'?'انتقال داخلی':e.external?'خارج از بانک':accounts[e.account]);
 const right=configKinds.has(k)?(k==='recurring'&&!e.deleted?money(e.amount)+'<small>تومان</small>':'ثبت تنظیمات'):k==='closeLease'?'تسویه':k==='fxSwap'?money(e.received/100)+' '+names[e.dest]:['relocate','fxCount'].includes(k)?money(e.amount/100)+'<small>'+names[e.currency]+'</small>':k==='custody'?fa(e.amount)+' محل':(e.diff.flow?signed(e.to&&account===e.to?e.amount:e.diff.flow):money(k==='fxSpend'?e.diff.expense:k==='order'?all.state.orders[e.id].total:e.amount))+'<small>تومان</small>';
 const runHtml=runBal!==null&&!hidden?'<small class="runBal">مانده '+fa(runBal)+' تومان</small>':'';
 return link('detail:'+e.id,icHtml+'<div class="main">'+describe(e)+tagHtml+meta+'<small>'+fd(e.at)+'<span class="mobileAccount"> · '+(k==='transfer'?accounts[e.account]:label)+'</span></small></div><span class="acc muted">'+(k==='transfer'?accounts[e.account]:label)+'</span><div class="value '+(e.diff.income?'pos':e.diff.expense?'neg':'')+'">'+right+runHtml+'</div>'+I('next',16),right.split('<small>')[0].replace(/<[^>]+>/g,'').length>11?'item wideRow241':'item');
}
function items(rows,account,runBalMap=null){return rows.length?[...rows].reverse().map(e=>item(e,account,runBalMap?.has(e.id)?runBalMap.get(e.id):null)).join(''):'<div class="empty">موردی پیدا نشد.</div>'}
function groupedItems(rows,account='',runBalMap=null,reverse=false){
 if(!rows.length)return '<div class="empty">موردی پیدا نشد.</div>';
 const list=reverse?rows:[...rows].reverse();
 const todayKey=Book.dayNumber(Date.now());
 let curKey=null,groups=[];
 for(const e of list){
  const dk=Book.dayNumber(e.at);
  if(dk!==curKey){curKey=dk;groups.push({dk,at:e.at,rows:[],net:0})}
  const g=groups.at(-1);
  g.rows.push(e);
  if(account){
   const d=e.kind==='transfer'&&e.to===account?e.amount:e.kind==='newAccount'&&e.id===account?0:(e.account===account?e.diff.flow:0);
   g.net=Book.cashAdd(g.net,d);
  }else if(e.diff.income||e.diff.expense){
   g.net=Book.cashAdd(g.net,Book.cashAdd(e.diff.income,-e.diff.expense));
  }
 }
 return groups.map(g=>{
  const title=g.dk===todayKey?'امروز · '+fd(g.at):g.dk===todayKey-1?'دیروز · '+fd(g.at):fd(g.at,{weekday:'long',day:'numeric',month:'long'});
  const sumTxt=g.net?'<b class="'+(g.net>0?'pos':'neg')+'">'+signed(g.net)+' تومان</b>':'';
  return '<div class="dayHdr"><span>'+title+'</span>'+sumTxt+'</div>'+g.rows.map(e=>item(e,account,runBalMap?.has(e.id)?runBalMap.get(e.id):null)).join('');
 }).join('');
}
function monthPulseCard(){
 if(blank&&!all.rows.length)return '';
 const s=all.state,now=Book.localDay(),curM=now.y*12+now.m-1;
 let inc=0,nonLoanExp=0,loanCash=0;
 const spentMap=new Map();
 for(const r of all.rows){
  const d=Book.localDay(r.at);
  if(d.y*12+d.m-1!==curM)continue;
  if(r.diff.income)inc=Book.cashAdd(inc,r.diff.income);
  if(r.kind==='payment')loanCash=Book.cashAdd(loanCash,r.amount);
  else if(r.diff.expense)nonLoanExp=Book.cashAdd(nonLoanExp,r.diff.expense);
  if(r.diff.expense){
   const c=Finance.resolveCategory(s,'expense',expenseCategory(r));
   spentMap.set(c,Book.cashAdd(spentMap.get(c)||0,r.diff.expense));
  }
 }
 const catKeys=new Set([...Object.keys(s.defaultBudgets||{}),...spentMap.keys()]);
 for(const bk of Object.keys(s.budgets||{})){try{const [m,c]=JSON.parse(bk);if(m===curM)catKeys.add(c)}catch{}}
 let totalCap=0,totalSpent=0;
 for(const c of catKeys){
  const cap=Finance.effectiveBudget(s,curM,c);
  if(cap>0){totalCap=Book.cashAdd(totalCap,cap);totalSpent=Book.cashAdd(totalSpent,spentMap.get(c)||0)}
 }
 if(!inc&&!nonLoanExp&&!loanCash&&!totalCap)return '';
 const totalOut=Book.cashAdd(nonLoanExp,loanCash);
 const netAfter=Book.cashAdd(inc,-totalOut);
 const daysInM=Book.days(now.y,now.m),pace=Math.min(100,Math.round(now.d*100/daysInM));
 const pct=totalCap>0?Math.round(totalSpent*100/totalCap):0;
 const barCls=pct>=100?'over':pct>=80?'warn':pace>10&&pct>pace+15?'fast':'';
 return '<section class="panel monthPulse"><div class="between"><h2>نبض نقدی و بودجهٔ ماه</h2><small>روز '+fa(now.d)+' از '+fa(daysInM)+'</small></div>'+
  '<div class="pulseRow"><div><small>تراز پس از اقساط</small><b class="'+(!hidden&&netAfter<0?'neg':!hidden&&netAfter>0?'pos':'')+'">'+signed(netAfter)+'</b></div>'+
  '<div><small>هزینه + اقساط ماه</small><b>'+money(totalOut)+'</b></div></div>'+
  (totalCap>0&&!hidden?'<button type="button" class="pulseBudgetBtn" data-do="budget">'+
   '<div class="between"><span>بودجهٔ ماه</span><small class="'+(barCls==='over'?'neg':barCls==='warn'?'attention':'')+'">'+fa(pct)+'٪ از '+money(totalCap)+' تومان</small></div>'+
   '<div class="pulseMeter '+barCls+'"><span style="width:'+Math.min(100,Math.max(2,pct))+'%"></span><i class="paceTick" style="inset-inline-start:'+pace+'%" title="سرعت تقویم ماه"></i></div>'+
  '</button>':(!totalCap?link('budget','تعیین سقف بودجهٔ ماهانه','plain'):''))+
  '</section>';
}
function recent(){
 const rows=all.rows.filter(e=>e.kind!=='rate'&&!configKinds.has(e.kind)&&(page==='home'||page==='finance'&&e.diff.flow||pageOf(e.kind)===page));
 return '<div class="panel activities"><div class="between"><h2>آخرین فعالیت‌ها</h2>'+link('list:'+page,'مشاهده همه','plain')+'</div>'+items(rows.slice(-5))+'</div>';
}
function card(label,val,ic,cl='',sub=''){const value=page==='finance'?summaryAmount(val):money(val);return '<div class="panel"><div class="right">'+badge(ic,cl)+'<h3>'+label+'</h3></div><div class="balance"><bdi dir="ltr" class="'+(value.length>11?'long241':'')+'">'+value+'</bdi><small>تومان</small></div>'+(sub?'<small class="kpiSub">'+sub+'</small>':'')+'</div>'}
const buttonPanel=(title,action,label,body)=>'<section class="panel"><div class="between"><h2>'+title+'</h2>'+link(action,I('add',18)+label,'plain')+'</div>'+body+'</section>';
function actions(){
 if(page==='property'&&!Object.keys(places).length||page==='finance'&&!Object.keys(accounts).length)return '<div class="mt"></div>';
 const quick=page==='property'?['rent','repair','add']:page==='finance'?[...kinds.finance,'sms','budget']:kinds[page];
 return quickButtons(quick);
}
function accountPage(){
 const rows=all.rows.filter(e=>recentDay(e.at)>=0&&recentDay(e.at)<30);
 const s=all.state,now=Book.localDay(),curM=now.y*12+now.m-1;
 const review=record.transfer&&!hidden&&!s.propertyMirror&&Object.keys(places).length&&Object.keys(s.investments||{}).length?
 '<p class="rt">اگر حساب سرمایه‌گذاری شامل همان ارزش املاک است، آن حساب را باز و نمایندهٔ املاک را مشخص کنید.</p>':'';
 const total=k=>rows.reduce((v,e)=>Book.cashAdd(v,e.diff[k]),0);
 const payments=rows.filter(e=>e.kind==='payment');
 const inst30=payments.reduce((v,e)=>Book.cashAdd(v,e.amount),0);
 const paid=!inst30||hidden?'':'<details class="panel paid244"><summary>پرداخت اقساط ۳۰ روز · '+money(inst30)+' تومان</summary>'+
  payments.slice().reverse().map(e=>{
   const a=e.diff.allocation;
   const split=a?.part==null?'بدون تفکیک اصل و سود':'اصل '+money(a.part)+' · سود '+money(a.interest);
   return link('detail:'+e.id,fd(e.at,{dateStyle:'short'})+' · '+money(e.amount)+' تومان<small class="captionLine">'+split+'</small>','plain full');
  }).join('')+'</details>';
 const activeIds=Object.keys(accounts).filter(a=>!s.archivedAccounts?.[a]&&!s.mergedAccounts?.[a]);
 const bankIds=activeIds.filter(a=>!s.investments?.[a]);
 const invIds=activeIds.filter(a=>!!s.investments?.[a]);
 const archivedIds=Object.keys(accounts).filter(a=>s.archivedAccounts?.[a]||s.mergedAccounts?.[a]);
 const sumIds=ids=>ids.reduce((n,a)=>Book.cashAdd(n,s.cash[a]||0),0);
 const accBtn=a=>{
  const meta=s.accountMeta?.[a]||{},live=s.investments?.[a]?Finance.liveAccountValue(a):null;
  const bankLabel=meta.bank&&meta.bank!=='other'?Finance.bankInfo(meta.bank).name:'';
  const cardLabel=meta.card&&!hidden?'<bdi dir="ltr">'+esc(Finance.fmtCard(meta.card))+'</bdi>':meta.card?'••••':'';
  const statusLabel=s.mergedAccounts?.[a]?'ادغام‌شده':s.archivedAccounts?.[a]?'بایگانی':'';
  const sub=[bankLabel,cardLabel,statusLabel].filter(Boolean).join(' · ');
  const smsBal=typeof SmsBox!=='undefined'&&SmsBox.lastBalanceFor?SmsBox.lastBalanceFor(a):null;
  let reconHtml='';
  if(smsBal&&!hidden&&!s.archivedAccounts?.[a]&&!s.mergedAccounts?.[a]){
   const diff=Book.cashAdd(s.cash[a]||0,-smsBal.tomans);
   reconHtml=diff===0?'':'<small class="accReconPill diff">⚠ اختلاف با پیامک بانک · '+stamp(smsBal.day)+'<br>'+signed(diff)+' تومان</small>';
  }
  return link('account:'+a,'<span class="right accMain">'+Finance.bankBadge(meta)+'<span class="accTexts"><b>'+accounts[a]+'</b>'+(sub?'<small class="captionLine">'+sub+'</small>':'')+reconHtml+'</span></span><div class="right accAmt'+(money(s.cash[a]).length>11?' wide241':'')+'"><span><b>'+money(s.cash[a])+'</b>'+(live!=null?'<small class="captionLine">روز: '+money(live)+'</small>':'')+'</span><small>تومان</small>'+I('next',16)+'</div>','block between accCard');
 };
 const alerts=[];
 const dueRec=Object.values(s.recurring||{}).filter(r=>r.active!==false&&!s.recurringDone?.[r.id]?.[curM]&&now.d>=r.day);
 if(dueRec.length)alerts.push(link('recurring',fa(dueRec.length)+' تراکنش تکراری سررسیدشده','secondary full'));
 const spentMap=new Map();
 for(const r of all.rows)if(r.diff.expense){const d=Book.localDay(r.at);if(d.y*12+d.m-1===curM){const c=Finance.resolveCategory(s,'expense',expenseCategory(r));spentMap.set(c,Book.cashAdd(spentMap.get(c)||0,r.diff.expense))}}
 const overCats=[...new Set([...Object.keys(s.defaultBudgets||{}),...spentMap.keys()])].filter(c=>{const cap=Finance.effectiveBudget(s,curM,c);return cap>0&&(spentMap.get(c)||0)/cap>=0.8});
 if(overCats.length)alerts.push(link('budget','هشدار بودجه: '+overCats.map(esc).join('، '),'secondary full mt'));
 const everydayTools='<div class="actions">'+link('categories','دسته‌بندی‌ها')+link('tagsReport','#برچسب‌ها و رویدادها')+link('recurring','تراکنش‌های تکراری')+link('balAudit','تطبیق مانده با بانک')+'</div>';
 const advTools='<div class="actions bankTools">'+link('csvExport:finance','خروجی اکسل (CSV)')+link('stmtImport','ورود صورت‌حساب بانکی')+'</div>';
 const bankSection=bankIds.length?(invIds.length?'<div class="accGroupTitle"><span>حساب‌های بانکی و نقد</span><b>'+money(sumIds(bankIds))+' تومان</b></div>':'')+bankIds.map(accBtn).join(''):'';
 const invSection=invIds.length?'<div class="accGroupTitle mt"><span>حساب‌های سرمایه‌گذاری</span><b>'+money(sumIds(invIds))+' تومان</b></div>'+invIds.map(accBtn).join(''):'';
 const archSection=archivedIds.length?'<details class="mt"><summary>حساب‌های بایگانی‌شده ('+fa(archivedIds.length)+')</summary>'+archivedIds.map(accBtn).join('')+'</details>':'';
 return review+(alerts.length?'<div class="mt">'+alerts.join('')+'</div>':'')+
  '<div class="cards">'+card('موجودی حساب‌ها',all.summary.cash,'finance')+card('درآمد ۳۰ روز',total('income'),'income','teal')+card('هزینهٔ ۳۰ روز',total('expense'),'expense','rose')+'</div>'+paid+
  actions()+
  '<div class="workspace"><div>'+buttonPanel('حساب‌ها','form:newAccount','حساب جدید',(bankSection+invSection+archSection)||'<div class="empty">هنوز حسابی ثبت نشده است.</div>')+'</div>'+recent()+'</div>'+
  panel('ابزارهای حساب',advTools+everydayTools)
}
function fxCoverage(){
 const s=all.state,held=Object.keys(names).filter(c=>s.qty[c]),priced=held.filter(c=>s.rates[c]);
 return {count:held.length,priced:priced.length,missing:held.length-priced.length,
  old:priced.filter(c=>!s.rateDates?.[c]||!Market.today(s.rateDates[c],Date.now())).length};
}
function currencies(){
 const s=all.state;
 const totalBasis=Object.keys(names).reduce((n,c)=>n+(s.basis[c]||0),0);
 const totalUnreal=Object.keys(names).reduce((n,c)=>n+(s.qty[c]&&s.rates[c]?Book.fxValue(s,c)-s.basis[c]:0),0);
 const coverage=fxCoverage();
 const valuation=coverage.missing?(coverage.priced?'ارزش‌گذاری با نرخ ناقص':'ارزش دفتری ارزها'):
  coverage.old?'ارزش با آخرین نرخ دفتر':'ارزش روز ارزها';
 const basisNote=coverage.missing?(coverage.priced?fa(coverage.priced)+' از '+fa(coverage.count)+' ارز با نرخ دفتر · باقی به بهای تمام‌شده':'به بهای تمام‌شده · بدون نرخ دفتر'):'';
 const note=[basisNote,coverage.old?'نرخ قبلی برای '+fa(coverage.old)+' ارز':'',totalBasis&&coverage.priced?'بهای تمام‌شده: '+money(totalBasis)+' تومان':''].filter(Boolean).join(' · ');
 const totalRealized=Object.keys(names).reduce((n,c)=>n+(s.realized[c]||0),0);
 const tools='<div class="actions">'+link('fxDeals','همهٔ معاملات')+link('fxLocs','محل‌های نگهداری')+link('fxReport','گزارش تحلیلی')+link('csvExport:exchange','خروجی CSV')+'</div>';
 return '<div class="cards">'+card(valuation,all.summary.foreign,'exchange','purple',note)+
  (coverage.missing&&!coverage.priced?'<div class="panel"><div class="right">'+badge('rate','teal')+'<h3>سود / زیان موجودی</h3></div>'+link('form:rate','ثبت نرخ برای محاسبه','plain full addRate243')+'</div>':
   card('سود / زیان موجودی',totalUnreal,totalUnreal<0?'expense':'income',totalUnreal<0?'rose':'teal',coverage.missing?'فقط ارزهای دارای نرخ':coverage.old?'با نرخ قبلی دفتر':''))+
  card('سود قطعی فروش‌ها',totalRealized,'rate',totalRealized<0?'rose':'teal')+'</div>'+
  actions()+tools+'<div id="marketBoard">'+MarketBoard.summary()+'</div>'+'<details><summary>موجودی و عملیات ارزی</summary><div class="actions">'+['fxStart','fxSpend','fxSwap'].map(k=>link('form:'+k,types[k])).join('')+link('fxLocs','مدیریت محل‌های نگهداری')+'</div></details>'+priceNote()+'<div class="workspace"><div>'+orderPanel()+panel('موجودی ارزی',Object.keys(names).filter(c=>s.qty[c]||all.rows.some(e=>e.currency===c||e.dest===c)).map(c=>link('currency:'+c,'<span class="badge purple currency">'+c+'</span><span class="currencyName">'+names[c]+'</span><b class="value">'+money(Book.fxValue(s,c))+'</b><small>'+money(s.qty[c]/100)+' واحد</small><small class="currencyRate">'+(s.rates[c]?'با نرخ دفتر':'به بهای تمام‌شده')+'</small>'+I('next',16),'block fxRow')).join('')+(!all.rows.some(e=>e.currency)&&!all.summary.foreign?'<div class="empty">هنوز ارزی ندارید.</div>':'')+'<p class="rt">نرخ مبنا و تاریخچه در تابلوی بازار است.</p>')+ '</div>'+recent()+'</div>'
}
function estatePage(){
 const s=all.state;
 const leases=Object.values(s.leases||{});
 const monthlyRent=leases.reduce((n,l)=>n+(l.monthly||0),0);
 const totalArrears=leases.reduce((n,l)=>n+Book.period(l).arrears,0);
 const totalDeposits=all.summary.deposits||0;
 const tools='<div class="actions">'+link('tenants','مستأجران و یادآورها')+link('chequesView','چک‌ها')+link('propReport','گزارش بازده و ودیعه')+link('propIcs','تقویم سررسید (.ics)')+link('csvExport:property','خروجی CSV')+'</div>';
 const propCard=([p,n])=>{
  const meta=s.placeMeta?.[p]||{},l=s.leases?.[p];
  const fullVal=s.fullValue?.[p]??(s.owners[p]?.total??s.value[p]??0);
  const pm=Property.pricePerSqm(fullVal,meta.area);
  const pills=[
   Book.propertyTypes[s.propertyTypes[p]],
   meta.usage?Property.USAGES[meta.usage]:'',
   meta.mode==='sold'?'فروخته‌شده':meta.mode?Property.MODES[meta.mode]:'',
   meta.area?fa(meta.area)+' متر':'',
   pm?'متری '+money(pm):''
  ].filter(Boolean);
  return link('place:'+p,'<div style="min-width:0;flex:1">'+n+'<div class="propMetaRow">'+pills.map(x=>'<span class="propPill '+(x==='فروخته‌شده'?'sold':'')+'">'+esc(x)+'</span>').join('')+'</div><small style="display:block">'+(s.owners[p]?'سهم من '+money(s.owners[p].share)+'٪ · ':'')+leaseLabel(p)+'</small>'+(l?Property.monthStripHtml(l):'')+'</div><span class="right">'+money(s.value[p])+'<small>تومان</small>'+I('next',16)+'</span>','block between');
 };
 return '<div class="cards">'+card('ارزش املاک',all.summary.property,'property')+
  card('اجارهٔ ماهانهٔ فعال',monthlyRent,'rent','teal',totalArrears?'معوقات: '+money(totalArrears)+' تومان':leases.length?'بدون معوق':'')+
  card('ودیعهٔ مستأجران',totalDeposits,'backup','amber')+'</div>'+
  actions()+(leases.length?Property.stripLegendHtml():'')+'<div class="workspace"><div>'+buttonPanel('ملک‌ها','form:newPlace','ملک جدید',Object.entries(places).map(propCard).join(''))+panel('ابزارهای املاک',tools)+'</div>'+recent()+'</div>';
}
let renderedSlot243;
function render(){
 if(studioLocked)return;
 if($('#notice .receiptLink'))$('#notice').replaceChildren();
 const slot=key+'|'+(record.transfer?.id||'')+'|'+!!migrationSession;
 if(slot!==renderedSlot243){Sections.clearSearch();renderedSlot243=slot}
 if(!all||renderedEvents!==record.events||renderedBlank!==blank){
   all=readBook(record.events);renderedEvents=record.events;renderedBlank=blank;
 }
 MarketBoard.schedule();
 accounts=safeNames(all.state.accounts);
 const mirror=all.state.propertyMirror;
 if(mirror)Object.defineProperty(accounts,mirror,{enumerable:false});
 places=safeNames(all.state.places);
 $('.asideFoot').textContent=migrationSession?'دفتر مستقل و موقت':!record.transfer?.sample&&blank?'سرمایه پلاس ۲۵٫۳ · دفتر محلی':'دفتر نمونه · ارقام آزمایشی';
 document.documentElement.classList.toggle('large244',displayPrefs().large);
 const customName=getAppName(),alias=bookAlias();
 const multi252=page==='home'&&!migrationSession&&vault.secured()&&Books252.state().visible.length>1;
 const homeName=migrationSession?'دفتر موقت':record.transfer?.sample?'نمونهٔ ذخیره‌شده':!blank?'دفتر نمونه':
  alias||(multi252?Settings245.label():customName||'سرمایه پلاس');
 const brandEl=$('.brand');
 if(brandEl&&customName){brandEl.childNodes.forEach(n=>{if(n.nodeType===3&&n.textContent.trim())n.textContent=' '+customName+' '});}
 else if(brandEl){brandEl.childNodes.forEach(n=>{if(n.nodeType===3&&n.textContent.trim())n.textContent=' سرمایه '});}
 const titleEl=$('#title');
 titleEl.textContent=page==='home'?homeName:pages[page];
 if(page==='home'&&!Sections.covered){
  const multiple=multi252||record.transfer?.sample||!blank;
  if(multiple){
   titleEl.innerHTML=link('books251',esc(homeName)+I('next',16),'book251','مدیریت دفترها، '+esc(homeName));
  }else if(!alias&&!migrationSession){
   titleEl.insertAdjacentHTML('afterbegin','<img src="./plus-180.png" alt="" width="26" height="26">');
  }
 }
 $('#date').textContent=page==='home'?today():page==='more'?'سرمایه پلاس · ۲۵٫۳':Settings245.label()+' · تومان';
 $('#nav').innerHTML=Transactions.nav(page);
 $('#nav .on').setAttribute('aria-current','page');
 if(Sections.covered){$('#nav [data-do=add]').disabled=true;return Sections.coverView()}
 const emptyHome=page==='home'&&blank&&!all.rows.length;
 const homeTools=link('notifications',I('bell243')+'<span aria-hidden="true"></span>','icon bell244','مرکز اعلان‌ها')+icon('list:home','search','جست‌وجو در همهٔ سوابق');
 const secondary=[['report','chart','کارنامه مالی'],['list:home','search','جست‌وجو در سوابق']];
 if(!migrationSession)secondary.push(['backups','backup','پشتیبان و بازیابی']);
 $('#tools').innerHTML=emptyHome?link('news',I('spark',18)+'۲۵٫۳','releaseTag','تازه‌های نسخهٔ ۲۵٫۳'):
  icon('eye',hidden?'hidden':'eye',hidden?'نمایش ارقام':'پنهان کردن ارقام')+
  (page==='home'?homeTools:'<details class="tools243"><summary aria-label="ابزارهای بیشتر">'+I('more243')+'</summary><div>'+menuLinks(secondary)+'</div></details>')+
  link('add',I('add',24)+'<span>ثبت جدید</span>','primary','ثبت جدید');
 Sections.bindEye();
 $('#view').dataset.page=page;
 $('#view').innerHTML=migrationBar()+(blocked||temp?'<p class="preview">'+(blocked?'خواندن دفتر ممکن نشد. ثبت غیرفعال است.':'ذخیره‌سازی در دسترس نیست. تغییرات موقت‌اند.')+'</p>':'')+
 Transactions.sections(page)+({home:overview,hub:Sections.hub,loans:loanStrip,budgets:budgetsPage,reports:reportPage,transactions:Transactions.view,finance:accountPage,exchange:currencies,property:estatePage,more:morePage})[page]();
 Settings245.bind();
 if(page==='transactions')Transactions.mount();
 if(page==='hub')Sections.bindHub();
 if(hidden&&!emptyHome)$('#view').insertAdjacentHTML('afterbegin',Sections.privacyBar());
 if(page==='loans')Sections.mountLoans();
 if(!$('#smsBanner'))$('#view').insertAdjacentHTML('afterbegin','<div id="smsBanner"></div>');
 SmsBox.renderBox();
}
function choose(){
 const quick=blank&&!all.rows.length?['newAccount','newPlace','fxStart']:page==='property'?[...estate,'newPlace']:['finance','transactions'].includes(page)?[...kinds.finance,'newAccount','loan','sms']:kinds[page]||['expense','income','buy','rent'];
 const buttons=ks=>'<div class="choices">'+ks.map(k=>link('form:'+k,I(art(k),19)+(k==='sms'?'پیامک':k==='loan'?'وام جدید':k==='transfer'?'ثبت انتقال':types[k]),'choice')).join('')+'</div>';
 const other=Object.entries({...kinds,finance:[...kinds.finance,'newAccount','loan','sms'],property:[...kinds.property,'newPlace']}).map(([p,ks])=>{
  const rest=ks.filter(k=>!quick.includes(k)&&!(k==='loan'&&Object.keys(accounts).length));
  return rest.length?'<div class="groupLabel">'+pages[p]+'</div>'+buttons(rest):'';
 }).join('');
 show('ثبت جدید',buttons(quick)+(Object.keys(accounts).length?'<div class="actions">'+link('pickLoan',I('loan',19)+'ثبت قسط','secondary')+(quick.includes('loan')?'':link('form:loan','وام جدید','secondary'))+'</div>':'')+'<details class="quickMore"><summary>سایر عملیات</summary>'+other+'</details>');
}
function select(name,label,options,selected){
 return '<label>'+label+'<select name="'+name+'">'+Object.entries(options).map(([v,n])=>'<option value="'+v+'" '+(v===selected?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'
}
function number(name,label,value='',decimal=false){
 return '<label>'+label+'<input name="'+name+'" autocomplete="off" inputmode="'+(decimal?'decimal':'numeric')+'" maxlength="22" placeholder="۰" value="'+value+'"></label>'
}
function digits(s){return String(s??'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g,'.').replace(/[−–]/g,'-').trim()}
function parse(s,decimal=false){
 const raw=digits(s);
 if(!decimal&&Finance.hasExprOp(raw)){
  const ev=Finance.evalExpr(raw);
  if(ev!==null&&Number.isSafeInteger(ev))return ev;
 }
 const x=raw.replace(/[،]/g,',').replace(/\s+/g,'');
 if(!/^(?:\d+|\d{1,3}(?:[,٬]\d{3})+|\d+)(?:\.\d{1,2})?$/.test(x)||(!decimal&&x.includes('.')))throw Error(decimal?'مقدار را تا دو رقم اعشار وارد کنید.':'مبلغ را به تومان و بدون اعشار وارد کنید.');
 const [whole,fraction='']=x.replace(/[,٬]/g,'').split('.');
 const n=Number(decimal?whole+fraction.padEnd(2,'0'):whole);
 if(!Number.isSafeInteger(n))throw Error('عدد بیش از حد بزرگ است.');
 return n;
}
function impact(e){
 const d=e.diff;
 let out='';
 if(e.kind==='fxCount')return row('شمارش واقعی',money(e.amount/100))+row('موجودی دفتر هنگام شمارش',money(e.expected/100))+row('اختلاف',signed((e.amount-e.expected)/100))+'<small>شمارش، موجودی و بهای تمام‌شده را تغییر نمی‌دهد.</small>';
 if(e.kind==='custody')return e.locations.map(x=>esc(x.name)).join(' · ');
 if(e.kind==='relocate')return row('از',esc(all.state.locations[e.from]))+row('به',esc(all.state.locations[e.to]))+row(names[e.currency],money(e.amount/100))+row('تغییر خالص دارایی',money(0));
 if(e.kind==='priorFx'){
   out+=row('بهای تمام‌شده',money(e.amount));
   if(Array.isArray(e.payments))for(const pay of e.payments){
     out+=row((pay.manual?'پرداخت دستی':pay.account?accounts[pay.account]:'پرداخت')+' · '+fd(pay.at),money(pay.amount));
   }
 }
 if(e.kind==='bankRecord'){
  if(e.entry==='adjustment')out+=row('اصلاح مانده','خارج از درآمد و هزینه');
  if(e.entry==='excluded')out+=row('مبلغ مبدأ',money(e.amount));
  if(e.category&&!hidden)out+=row('دستهٔ قبلی',esc(String(e.category)));
 }
 if(e.loc)out+=row('محل نگهداری',esc(all.state.locations[e.loc]));
 if(e.owner)out+=row('ارزش کل ملک',money(e.owner.total))+row('سهم من',money(e.owner.share)+'٪');
 if(e.kind==='repair')out+=row('نوع هزینه',e.costType==='cap'?'سرمایه‌ای':'جاری')+row('سهم من',money(d.expense));
 if(e.kind==='propertyMirror')out+=row('خروج از جمع حساب‌ها',money(e.amount));
 if(d.receivable)out+=row('تغییر طلب از شریک',signed(d.receivable));
 if(d.partner)out+=row('تغییر بدهی به شریک',signed(d.partner));
 if(e.kind==='newAccount')out+=row('ماندهٔ اولیه',money(e.amount));
 if(e.kind==='order')return out+row('مبلغ نهایی با کارمزد',money(Book.mul(e.quantity,e.amount)+(e.side==='buy'?e.fee:-e.fee)))+'<p class="rt">پرداخت و تحویل جدا ثبت می‌شوند.'+(e.side==='sell'?' تا تحویل، این مقدار برای فروش کنار گذاشته می‌شود.':'')+'</p>';
 if(e.kind==='deliver')out+=row('ارزش معامله',money(e.amount))+(d.gain?row('سود یا زیان فروش',signed(d.gain)):'');
 if(d.exposure)out+=row('تغییر خالص طلب از صرافی',signed(d.exposure));
 if(e.kind==='lease'||e.kind==='renewal')out+=row('مستأجر',hidden?'••••':esc(e.tenant))+row('شروع قرارداد',stamp(e.start))+row('مدت',fa(e.term)+' ماه')+row('اجارهٔ ماهانه',money(e.amount))+row('ودیعهٔ توافقی',money(e.deposit));
 if(e.kind==='sell')out+=row('سود یا زیان فروش',signed(d.gain));
 if(e.kind==='loan')out+=row('تعداد اقساط',fa(e.term))+row(e.installments?'قسط اول از برنامهٔ متغیر':'مبلغ هر قسط',money(e.amount))+row('اولین سررسید',stamp(e.start))+(e.principal==null?row('ماندهٔ اصل','ثبت نشده'):'');
 if(d.principal)out+=row('تغییر بدهی وام',signed(d.principal));
 if(d.rentParts)out+=d.rentParts.map(x=>row('ماه '+fa(x.index+1),money(x.amount))).join('');
 if(d.allocation){
  const a=d.allocation,pb=all.state.loanMeta?.[e.loan]?.paidBeforeCount||0;
  out+=a.parts.map(x=>row('قسط '+fa(pb+x.index+1),money(x.amount))).join('');
  if(a.mode==='end')out+=row('روش تخصیص مازاد','کسر از انتهای وام');
  else if(a.mode==='single')out+=row('روش تخصیص مازاد','منظور در همین قسط');
  if(a.part===null)out+='<small>پرداخت بدون تفکیک اصل و سود</small>';
 }
 if(e.kind==='cheque')out+=row('سررسید چک',fd(e.due,{dateStyle:'short'}));
 if(d.flow)out+=row(accounts[e.account],signed(d.flow));
 if(e.kind==='transfer')out+=row(accounts[e.to],signed(e.amount));
 if(e.kind==='payPartner'&&e.settlementYear){
   out+=row('سال اجاره',fa(e.settlementYear));
   if(e.split)out+=row('ردیف '+fa(e.split.index)+' از '+fa(e.split.count)+' · کل تسویه',money(e.split.total));
   if(e.split||e.id.startsWith('partner_'))out+=row('شناسهٔ تسویهٔ املاک',hidden?'••••':esc(e.split?.id??e.id.slice(8)));
   if(e.partnerParts)out+=e.partnerParts.map(t=>row(places[t.property],money(t.amount))).join('');
 }
 if(e.external)out+=row('تسویه','خارج از حساب‌های دفتر');
 if(e.kind==='buy'||e.kind==='sell')out+=row(names[e.currency],signed((e.kind==='buy'?1:-1)*e.quantity/100));
 if(d.fx)out+=row('ارزش ارزها',signed(d.fx));
 if(d.debt)out+=row('بدهی ودیعه',signed(d.debt));
 if(d.property)out+=row('تغییر ارزش سهم من',signed(d.property));
 if(d.income||d.expense)out+=row(d.income?'درآمد':e.kind==='payment'?'سود پرداختی':'هزینه',money(d.income||d.expense));
 if(d.allocation?.part===null||e.kind==='loan'&&e.principal==null)return out;
 return out+row(['loan','balanceCheck'].includes(e.kind)?'اثر بدهی اولیه':d.opening?'تغییر ماندهٔ مبنا':'تغییر خالص دارایی',signed(d.net));
}
function atNow(){return Math.max(Date.now(),record.events.at(-1)?.at||0)}
function editable(e){
 return !hidden&&!e.chequeLink&&!e.cheque&&!e.receipt&&!e.inReceipt&&!e.link&&!e.inLink&&(!e.external||e.kind==='rent'&&all.state.owners[e.property]?.collector==='partner')&&
  ['income','expense','transfer','buy','sell','rent','deposit','refund','repair','rate','mark','fxStart','fxSpend','fxSwap','relocate','fxCount'].includes(e.kind)&&
  !record.transfer?.origins?.some(([id])=>id===e.id)&&!migrationSession&&
  !(record.transfer&&record.events.slice(0,record.transfer.count).some(x=>x.id===e.id));
}
// A confirmation lives inside the existing modal. Losing the modal drops the
// callback. Only commit the already-validated event set shown to the user.
function clearFieldError(form){
 const hint=form.querySelector('#fieldError243');
 if(!hint)return;
 const field=form.querySelector('[aria-errormessage="fieldError243"]');
 if(field){field.removeAttribute('aria-invalid');field.removeAttribute('aria-errormessage')}
 hint.remove();
}
function pointToError(form,message,fieldName){
 const el=form.elements[fieldName];
 if(!el?.getClientRects().length||el.disabled)return false;
 clearFieldError(form);
 const hint=document.createElement('small');
 hint.id='fieldError243';hint.className='neg';hint.setAttribute('role','alert');hint.textContent=message;
 el.setAttribute('aria-invalid','true');el.setAttribute('aria-errormessage',hint.id);
 (el.closest('label')||el).after(hint);
 el.focus({preventScroll:true});el.scrollIntoView({block:'center'});
 return true;
}
function reviewPosting(f,title,body,commit){
 if(!f.isConnected||!modal.open||writing||studioLocked||$('#review23'))return;
 const source=record.events,oldScroll=modal.scrollTop;
 const card=document.createElement('section');
 card.id='review23';
 card.innerHTML='<h3 tabindex="-1">'+esc(title)+'</h3><div class="reviewBook243">'+I('finance',18)+esc(Settings245.label())+'</div>'+body+
  '<p class="neg" role="alert"></p><div class="between mt"><button type="button" class="secondary full" id="edit23">اصلاح</button><button type="button" id="accept23" class="primary full">تأیید و ثبت</button></div>';
 f.after(card);f.hidden=true;modal.scrollTop=0;card.querySelector('h3').focus({preventScroll:true});
 const restore=()=>{
  card.remove();f.hidden=false;modal.scrollTop=oldScroll;
  f.querySelector('button.primary:last-child')?.focus({preventScroll:true});
 };
 $('#edit23').onclick=restore;
 const send=$('#accept23');
 send.onclick=async()=>{
  if(send.disabled||writing||studioLocked||!modal.open||!card.isConnected)return;
  if(source!==record.events){card.querySelector('[role=alert]').textContent='دفتر تغییر کرده است. فرم را ببندید و دوباره بررسی کنید.';return}
  send.disabled=true;$('#edit23').disabled=true;
  try{await commit()}catch(e){
   if(card.isConnected){restore();const box=f.querySelector('#effect,#problem');if(box){box.textContent=e.message;box.scrollIntoView({block:'center'})}toast(e.message)}
  }
 };
}
function postingReview(event,next){
 const value=x=>'<bdi dir="ltr">'+money(x)+'</bdi> تومان';
 const transfer=event.kind==='transfer',fee=event.fee||0;
 return row('مبلغ',value(event.amount))+row('معادل ریال',hidden?'••••••':Book.toRials(event.amount).toLocaleString('fa-IR'))+
  row('تاریخ',stamp(Book.localDay(event.effective??event.at)))+
  row(transfer?'مبدأ':'حساب',accounts[event.account])+
  (event.kind==='expense'?row('نوع هزینه',event.expenseUse==='durable'?'خرید بادوام':'هزینهٔ جاری'):'')+
  (event.category?row('دسته',esc(event.category)):'')+
  (event.kind==='expense'&&!hidden&&event.note?row('توضیحات',esc(event.note)):'')+
  (transfer?row('مقصد',accounts[event.to])+row('کارمزد',value(fee))+row('کل برداشت',value(Book.cashAdd(event.amount,fee)))+row('ماندهٔ مقصد پس از ثبت',value(next.state.cash[event.to])):'')+
  '<div class="preview">'+(event.kind==='expense'?row('ماندهٔ کنونی',value(all.state.cash[event.account])):'')+row('ماندهٔ '+accounts[event.account]+' پس از ثبت',value(next.state.cash[event.account]))+'</div>';
}
// Browser language may differ from the ledger language.
modal.addEventListener('invalid',ev=>{
 const el=ev.target,f=el.form;
 if(!f||!['setup','entry','pay','budget'].includes(f.id))return;
 ev.preventDefault();
 if(f.querySelector(':invalid')!==el)return;
 const label=el.labels?.[0]?.firstChild?.textContent?.trim()||'این فیلد';
 let msg=f.querySelector('#fieldError23');
 if(!msg){
  msg=document.createElement('p');msg.id='fieldError23';msg.className='neg';msg.setAttribute('role','alert');
 }
 for(const field of f.querySelectorAll('[aria-errormessage="fieldError23"]')){
  field.removeAttribute('aria-invalid');field.removeAttribute('aria-errormessage');
 }
 for(let a=el.parentElement;a&&a!==f;a=a.parentElement)if(a.tagName==='DETAILS')a.open=true;
 (el.closest('label')||el).after(msg);
 msg.textContent=label+(el.validity.valueMissing?' را وارد کنید.':' را اصلاح کنید.');
 el.setAttribute('aria-invalid','true');el.setAttribute('aria-errormessage',msg.id);
 el.addEventListener('input',()=>{if(el.hasAttribute('aria-errormessage')){msg.remove();el.removeAttribute('aria-invalid');el.removeAttribute('aria-errormessage')}},{once:true});
 el.focus();el.scrollIntoView({block:'center'});
},true);
function form(k,pre='',edit=null,ctx=null){
 if(blank&&!migrationSession&&!vault.secured())return securityPage();
 const isFx=fx.includes(k),trade=['buy','sell'].includes(k),noCash=['mark','rate'].includes(k);
 if(hidden){show('نمایش مبالغ', '<p>برای ثبت و بررسی مانده‌ها ابتدا نمایش مبالغ را فعال کنید.</p>'+link('reveal:'+k+':'+pre,'نمایش و ادامه','primary full mt'));return}
 if(k==='fxCount')return countCurrency(pre,edit);
 if(['payPartner','investMark','fxStart','fxSpend','fxSwap','custody'].includes(k))return extraForm(k,pre,edit);
 if(k==='relocate')return moveCurrency(pre,edit);
 if(k==='sms')return SmsBox.start();
 if(k==='settle'||k==='settleRefund'||k==='deliver')return settlementForm(k,pre);
 if(k==='editPayment')return editPayment(pre);
 if(k==='balanceCheck')return balanceForm(pre);
 if(k==='loan')return loanForm();
 if(k==='payment')return payForm(pre);
 if(setup.includes(k))return setupForm(k,pre);
 if(estate.includes(k)&&!Object.keys(places).length)return needs('newPlace','ابتدا یک ملک اضافه کنید.');
 const partnerRent=k==='rent'&&Object.values(all.state.owners).some(o=>o.collector==='partner');
 if(!noCash&&!partnerRent&&Object.keys(accounts).length<(k==='transfer'?2:1))return needs('newAccount',k==='transfer'?'انتقال بین دو حساب انجام می‌شود. یک حساب دیگر بسازید.':'ابتدا یک حساب بسازید.');
 const activeAccs=Object.fromEntries(Object.entries(accounts).filter(([id])=>!all.state.archivedAccounts?.[id]&&!all.state.mergedAccounts?.[id]||id===edit?.account||id===edit?.to));
 if(!noCash&&!partnerRent&&Object.keys(activeAccs).length<(k==='transfer'?2:1))
  return toast('ابتدا حساب مورد نیاز را فعال کنید یا حساب تازه‌ای بسازید.');
 if(!noCash&&pre&&Object.hasOwn(accounts,pre)&&!activeAccs[pre])return toast('حساب بایگانی‌شده را ابتدا فعال کنید.');
 const accChoices=activeAccs;
 const properties=ctx&&k==='rent'?Object.fromEntries(Object.entries(places).filter(([id])=>all.state.owners[id]?.collector!=='partner')):places;
 if(ctx&&k==='rent'&&!Object.keys(properties).length)return toast('دریافت سهم اجاره از شریک را انتخاب کنید.');
 const code=isFx?pre||'USD':'USD';
 const catList=['expense','income'].includes(k)?Finance.mergedCategories(all.state,k):[];
 const usedCatNames=[...new Set([...catList.map(c=>c.name),...all.rows.filter(r=>(r.kind===k||k==='expense'&&r.kind==='budget')&&r.category).map(r=>Finance.resolveCategory(all.state,k,r.category))])].slice(0,80);
 const knownTags=Finance.allTags(all.rows,12);
 show((edit?'ویرایش ':'')+(k==='transfer'?'ثبت انتقال بین حساب‌ها':types[k]),'<form id="entry"><p class="rt" style="margin-bottom:10px">مبالغ به تومان</p>'+
 (ctx?'<div class="preview">'+row(accounts[ctx.account],signed(ctx.flow))+row('تاریخ',esc(ctx.when))+(ctx.old?'ثبت قبلی با همین گردش جایگزین می‌شود.':'')+'</div>':'')+
 (isFx?select('currency','نوع ارز',names,code):'')+
 (estate.includes(k)?select('property','ملک',ctx&&!pre?{'':'انتخاب کنید',...properties}:properties,edit?.property||pre||(partnerRent&&!Object.keys(accounts).length?Object.keys(places).find(p=>all.state.owners[p]?.collector==='partner'):'')):'')+
 (['rent','deposit','refund'].includes(k)?'<div id="agreement" class="rt"></div>':'')+
 (trade&&Object.keys(all.state.locations).length?select('loc','محل نگهداری',locationNames(),edit?.loc||Exchange.defaultLocFor(all.state,code)):'')+
 (trade?number('quantity','مقدار ارز','',true):'')+
 number('amount',trade?'نرخ معامله برای هر واحد':k==='rate'?'نرخ روز هر واحد':k==='mark'?'ارزش روز کل ملک':'مبلغ',trade&&all.state.rates[code]?fa(all.state.rates[code]):'')+
 (k==='rent'?select('method','روش دریافت',{transfer:'کارت یا واریز',cash:'نقد'},edit?.method||'transfer'):'')+
 (['deposit','refund'].includes(k)&&!ctx?select('holder','طرف ودیعه',{me:'نزد من (حساب بانکی)',partner:'نزد شریک (بدون اثر بر حساب من)'},edit?.holder||'me'):'')+
 (k==='mark'?select('source','منبع برآورد',Property.APPRAISAL_SOURCES,edit?.source||'personal')+'<div id="markPerSqm" class="rt"></div><details><summary>نرخ دستی دلار و طلا (اختیاری)</summary>'+number('usdRate','نرخ دلار در تاریخ ارزیابی (تومان)')+number('goldRate','نرخ طلای ۱۸ عیار (تومان)')+'</details>':'')+
 (k==='repair'?select('costType','نوع هزینه',{op:'جاری',cap:'سرمایه‌ای'},edit?.costType)+
 '<div id="splitCost" hidden>'+select('shareMode','تقسیم هزینه',{mine:'تماماً با من',ratio:'به نسبت مالکیت',custom:'سهم مشخص'},edit?.shareMode)+number('mine','سهم من به تومان',edit?.mine!=null?fa(edit.mine):'')+'</div>':'')+
 (trade&&!edit&&!ctx?'<label class="checkLine"><input type="checkbox" name="staged">پرداخت و تحویل جداگانه</label>':'')+
 (!noCash?select('account',k==='transfer'?'از حساب':'حساب',accChoices,pre&&accChoices[pre]?pre:Object.keys(accChoices)[0]):'')+
 (k==='transfer'?'<div class="swapRow"><button type="button" id="qaSwap" class="secondary">⇅ جابه‌جایی مبدأ و مقصد</button></div>'+select('to','به حساب',accChoices,Object.keys(accChoices).find(x=>x!==(pre||Object.keys(accChoices)[0])))+number('fee','کارمزد به تومان (اختیاری)'):'')+
 (k==='expense'?'<div class="expenseUseToggle" role="radiogroup" aria-label="نوع هزینه"><input type="hidden" name="expenseUse" value="'+(edit?.expenseUse||'current')+'"><button type="button" data-use="current" aria-pressed="'+((edit?.expenseUse||'current')==='current')+'">هزینهٔ جاری</button><button type="button" data-use="durable" aria-pressed="'+(edit?.expenseUse==='durable')+'">خرید بادوام</button></div>':'')+
 (['expense','income'].includes(k)?'<div class="catGroup"><span class="fieldLabel">دسته‌بندی (اختیاری)</span><div class="catChipBar">'+catList.map(c=>'<button type="button" class="catChip" data-pick-cat="'+esc(c.name)+'" aria-pressed="false" style="--cc:'+esc(c.color)+'">'+I(icons[c.icon]?c.icon:'more',15)+'<span>'+esc(c.name)+'</span></button>').join('')+'<button type="button" class="plain" data-do="categories:'+k+'">+ مدیریت دسته‌ها</button></div><label>نام دسته<input name="category" list="usedCats" maxlength="40" placeholder="انتخاب از بالا یا نوشتن دستهٔ دلخواه"></label><datalist id="usedCats">'+usedCatNames.map(x=>'<option>'+esc(x)+'</option>').join('')+'</datalist></div>':'')+
 dateInput('when','تاریخ تراکنش',edit?.at)+
 '<label>توضیحات یا #برچسب (اختیاری)<input type="text" name="note" maxlength="72" autocomplete="off" placeholder="توضیح کوتاه یا #برچسب" value="'+esc(ctx?.note||'')+'"></label>'+(knownTags.length?'<div class="tagChips">'+knownTags.map(t=>'<button type="button" class="tagChip" data-tag="'+esc(t)+'">#'+esc(t)+'</button>').join('')+'</div>':'')+
 (trade?'<details '+(edit?'open':'')+'><summary>کارمزد و جزئیات معامله</summary>'+number('fee','کارمزد')+(trade?'<label>نام طرف معامله / صرافی<input name="party" maxlength="48" value="'+esc(edit?.party||'')+'"></label><label class="checkLine"><input type="checkbox" name="feeInSettlement" '+(edit?.feeInSettlement===false?'':'checked')+'>کارمزد در مبلغ تسویه منظور شود</label>'+number('mkt','نرخ بازار مرجع (اختیاری)',edit?.mkt?fa(edit.mkt):(all.state.rates[code]?fa(all.state.rates[code]):'')):'')+'</details>':'')+
 '<label class="checkLine" id="repeat" hidden><input type="checkbox" id="separate">این گردش از ثبت هم‌مبلغ همان روز جداست.</label><div id="convertPrior"></div><div class="preview" id="effect" aria-live="polite"></div><button class="primary full" type="submit">'+(edit?'ذخیرهٔ اصلاح':'ثبت')+'</button></form>');
 const f=$('#entry'),effect=$('#effect'),id=crypto.randomUUID();
 let drawBalance;
 if(k==='expense'&&!ctx){
  f.classList.add('pilotExpense');
  const account=f.elements.account,hint=document.createElement('small');
  hint.id='expenseBalance';hint.setAttribute('role','status');
  account.setAttribute('aria-describedby',hint.id);
  account.after(hint);
  drawBalance=()=>{
   const current=all.state.cash[account.value];
   hint.textContent=current==null?'':'ماندهٔ فعلی · '+money(current)+' تومان';
  };
  account.addEventListener('change',drawBalance);
 }
 Finance.attachAmountHelper(f.elements.amount,f,()=>compute(false));
 if(k==='transfer'){
  const source=f.elements.account,dest=f.elements.to;
  const balance=document.createElement('div');
  balance.id='sourceBalance';balance.setAttribute('role','status');
  source.setAttribute('aria-describedby',balance.id);
  drawBalance=()=>{
   const value=all.state.cash[source.value];
   balance.textContent='ماندهٔ فعلی در دفتر · '+(value==null?'نامشخص':money(value)+' تومان');
  };
  const origin=source.closest('label');
  f.elements.amount.closest('label').before(origin,balance,f.querySelector('.swapRow'),dest.closest('label'));
  source.addEventListener('change',drawBalance);
  $('#qaSwap').onclick=()=>{const a=source.value;source.value=dest.value;dest.value=a;drawBalance();compute(false)};
 }
 f.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>{
  f.elements.expenseUse.value=b.dataset.use;
  f.querySelectorAll('[data-use]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
 });
 const syncCatChips=()=>{
  if(!f.elements.category)return;
  const val=f.elements.category.value.trim();
  f.querySelectorAll('[data-pick-cat]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.pickCat===val)));
 };
 f.querySelectorAll('[data-pick-cat]').forEach(b=>b.onclick=()=>{
  f.elements.category.value=b.dataset.pickCat;syncCatChips();compute(false);
 });
 if(f.elements.category)f.elements.category.addEventListener('input',syncCatChips);
 f.querySelectorAll('[data-tag]').forEach(b=>b.onclick=()=>{
  const n=f.elements.note,tag='#'+b.dataset.tag;
  if(!n.value.includes(tag))n.value=(n.value.trim()+' '+tag).trim().slice(0,72);
  compute(false);
 });
 f.elements.amount.enterKeyHint='done';
 if(ctx){
  f.elements.account.value=ctx.account;f.elements.account.closest('label').hidden=true;
  f.elements.when.value=ctx.when;f.elements.when.readOnly=true;
  if(!trade){f.elements.amount.value=fa(ctx.amount);f.elements.amount.readOnly=true}
 }
 const base=edit?[...record.events,{kind:'reverse',target:edit.id,at:atNow(),id:crypto.randomUUID()}]:record.events;
 let prior=all;
 if(edit&&['rent','deposit','refund'].includes(k))try{prior=readBook(base)}catch{return show('ویرایش','<p>ابتدا ثبت‌های وابسته به این عملیات را بررسی کنید.</p>')}
 if(['income','expense','transfer'].includes(k))f.elements.amount.inputMode='decimal';
 function splitCost(){
  if(k!=='repair')return;
  const owner=all.state.owners[f.elements.property.value];
  $('#splitCost').hidden=!owner;
  if(!owner)f.elements.shareMode.value='mine';
  f.elements.mine.closest('label').hidden=f.elements.shareMode.value!=='custom';
 }
 function suggest(){
  const h=$('#agreement');if(!h)return;
  const p=f.elements.property.value,l=prior.state.leases[p],held=prior.state.held[p]||0,pHeld=prior.state.partnerHeld?.[p]||0;
  let msg='',amount=0;
  h.innerHTML='';
  if(k==='rent'&&l){
   const due=Book.period(l);amount=due.installment;
   msg=!due.left?'اجارهٔ کل قرارداد دریافت شده است.':(due.arrears?'تا امروز '+fa(due.arrears)+' تومان مانده است.':'پرداخت زودتر از سررسید')+' مازاد به ماه‌های بعد می‌رسد.';
  }
  if(k==='deposit'&&l){amount=Math.max(0,l.deposit-(held+pHeld));msg='ودیعهٔ توافقی '+fa(l.deposit)+' · نزد شما '+fa(held)+(pHeld?' · نزد شریک '+fa(pHeld):'');}
  if(k==='refund'){
   const byPartnerHolder=f.elements.holder?.value==='partner';
   amount=byPartnerHolder?pHeld:(l&&held>l.deposit?held-l.deposit:held);
   msg=byPartnerHolder?'ودیعهٔ نزد شریک '+fa(pHeld)+' تومان':'ودیعهٔ قابل استرداد نزد شما '+fa(held)+' تومان';
  }
  if(['deposit','refund'].includes(k)&&f.elements.holder){
   const isP=f.elements.holder.value==='partner';
   f.elements.account.disabled=isP;
   f.elements.account.closest('label').hidden=!!ctx||isP;
  }
  if(k==='rent'){
   const byPartner=prior.state.owners[p]?.collector==='partner';
   f.elements.account.disabled=byPartner;
   f.elements.account.closest('label').hidden=!!ctx||byPartner;
   if(byPartner)msg='شریک اجاره را گرفته است. سهم شما به طلب اضافه می‌شود. '+msg;
   else if(!Object.keys(accounts).length)msg='برای دریافت توسط خودتان ابتدا حساب بسازید.';
  }
  h.textContent=msg;if(k==='rent'&&l&&amount)h.insertAdjacentHTML('beforeend',dueChoices(l,Book.period(l).index,'بابت کدام ماه'));if(!ctx)f.elements.amount.value=amount?fa(amount):'';
 }
 function updateMarkSqm(){
  if(k!=='mark'||!$('#markPerSqm'))return;
  const area=all.state.placeMeta?.[f.elements.property.value]?.area;
  try{
   const v=f.elements.amount.value?parse(f.elements.amount.value):0;
   const pm=Property.pricePerSqm(v,area);
   $('#markPerSqm').textContent=pm?'ارزش هر متر: '+money(pm)+' تومان':'';
  }catch{$('#markPerSqm').textContent=''}
 }
 const send=f.querySelector('[type=submit]');
 const reviewCash=['expense','income','transfer'].includes(k);
 let rial=false;
 if(reviewCash){
  send.textContent=k==='transfer'?'بررسی ثبت انتقال':'بررسی '+types[k];
  const input=f.elements.amount;
  const unitBar=document.createElement('div');
  unitBar.className='unitBar';
  unitBar.innerHTML='<span>واحد مبلغ</span><button type="button" aria-pressed="true">تومان</button><button type="button" aria-pressed="false">ریال</button>';
  const label=input.closest('label');
  label.before(unitBar);
  const title=label.firstChild;
  title.textContent='مبلغ به تومان';
  const hint=f.querySelector('p.rt');
  hint.textContent=k==='transfer'?'این انتقال فقط در دفتر ثبت می‌شود. پولی از حساب بانکی جابه‌جا نمی‌شود.':'واحد ورودی را انتخاب کنید. مانده به تومان نمایش داده می‌شود.';
  if(k==='transfer')hint.classList.add('transferNote');
  input.inputMode='decimal';
  unitBar.querySelectorAll('button').forEach((button,i)=>{
   button.disabled=!!ctx||input.readOnly;
   button.onclick=()=>{
    if(Boolean(i)===rial)return;
    try{
     if(input.value.trim()){
      const amount=rial?Book.fromRials(BigInt(parse(input.value))):parseCash(input.value);
      input.value=i?Book.toRials(amount).toLocaleString('fa-IR'):fa(amount);
     }
     rial=!!i;input.inputMode=rial?'numeric':'decimal';
     title.textContent=rial?'مبلغ به ریال':'مبلغ به تومان';
     unitBar.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
     const helper=f.querySelector('.amtHelper');if(helper)helper.hidden=rial;
     input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();
    }catch{toast('ابتدا مبلغ را با واحد فعلی اصلاح کنید.')}
   };
  });
 }
 let done=false;
 async function compute(submit){
   if(done)return;
   clearFieldError(f);
   let invalid=null;
   try{
     const v=Object.fromEntries(new FormData(f));
     $('#repeat').hidden=true;$('#convertPrior').innerHTML='';
     if(ctx&&estate.includes(k)&&!v.property)throw Error('ملک را انتخاب کنید.');
     if(!submit&&(!v.amount||trade&&!v.quantity)){effect.innerHTML='';return}
     invalid='when';const at=atNow(),effective=dated(v.when,at);invalid='amount';
     delete v.when;
     const event={...v,id,kind:k,at,...(edit?{replaces:edit.id}:{}),...(effective===at?{}:{effective}),amount:reviewCash?(rial?Book.fromRials(BigInt(parse(v.amount))):parseCash(v.amount)):parse(v.amount),note:v.note.trim()};
     invalid='fee';if(k==='transfer')event.fee=v.fee?parse(v.fee):0;invalid=null;
     if(k==='rent'&&prior.state.owners[v.property]?.collector==='partner'){event.external=true;delete event.account}
     if(['deposit','refund'].includes(k)&&v.holder==='partner'){event.external=true;event.holder='partner';delete event.account}
     if(k==='mark'){
       if(v.usdRate)event.usdRate=parse(v.usdRate);else delete event.usdRate;
       if(v.goldRate)event.goldRate=parse(v.goldRate);else delete event.goldRate;
     }
     if(k==='repair'){
       if(v.shareMode==='custom')event.mine=digits(v.mine)==='0'?0:parse(v.mine);
       else delete event.mine;
     }
     if(k==='rent'&&all.state.leases[v.property])event.lease=all.state.leases[v.property].id;
     invalid=null;
     if(v.dueIndex!=null)event.dueIndex=Number(v.dueIndex);
     if(trade&&v.staged){event.kind='order';event.side=k;delete event.account;delete event.staged;}
     if(trade){
       invalid='quantity';event.quantity=parse(v.quantity,true);invalid='fee';event.fee=v.fee?parse(v.fee):0;invalid=null;
       if(v.party)event.party=v.party.trim();else delete event.party;
       if(v.mkt)event.mkt=parse(v.mkt);else delete event.mkt;
       event.feeInSettlement=!!f.elements.feeInSettlement?.checked;
     }
     const next=bankBatch(event,ctx,base),preview=readBook(next),last=preview.rows.find(x=>x.id===id);
     const ordinary=['income','expense'].includes(k);
     const matches=prior.rows.filter(r=>r.id!==edit?.id&&r.id!==ctx?.old?.id&&Book.dayNumber(r.at)===Book.dayNumber(effective)&&
       (k==='rent'&&r.kind==='rent'&&r.property===event.property&&r.amount===event.amount||
       last.diff.flow&&r.account===event.account&&r.diff.flow===last.diff.flow&&
        (ordinary||['income','expense'].includes(r.kind)||r.kind===k&&r.property===event.property)));
     if(matches.length){
       $('#repeat').hidden=false;
       const old=matches.length===1&&canConvert(matches[0])?matches[0]:null;
       if(old&&!ordinary&&!edit&&!ctx&&k!=='transfer')$('#convertPrior').innerHTML=link('convert:'+old.id+':'+k,'تبدیل ثبت قبلی به '+types[k],'secondary full mt');
       if(!$('#separate').checked)throw Error('ثبت هم‌مبلغ در این روز وجود دارد. ابتدا سابقه را بررسی کنید.');
     }
     effect.innerHTML=(reviewCash?row('مبلغ به تومان',money(event.amount))+row('معادل ریال',hidden?'••••••':Book.toRials(event.amount).toLocaleString('fa-IR')):'')+impact(last)+(trade&&!v.staged?'<p class="rt">'+rateInfo(preview.state,v.currency)+'</p>':'');
     if(event.lease&&preview.state.leases[v.property])effect.innerHTML+=row('ماندهٔ سررسیدشده پس از ثبت',money(Book.period(preview.state.leases[v.property]).arrears));

     if(!submit)return;
     const post=async()=>{
      await save(next);bankDone(ctx);done=true;send.disabled=true;
      if(v.staged){page='exchange';render();orderDetail(id);return}
      modal.close();render();
      if(k==='expense'&&!ctx&&!edit&&!studioLocked)expenseReceipt(id);
      else toast('ثبت شد.');
     };
     if(reviewCash)return reviewPosting(f,'بررسی '+types[k],postingReview(event,preview),post);
     await post();
   }catch(err){
     let msg='<span class="neg">'+esc(err.message)+'</span>';
     if(trade&&/موجودی آزاد/.test(err.message))msg+='<div class="mt">'+link('form:fxStart:'+f.elements.currency.value,'ثبت موجودی اولیه ارز','secondary full')+'</div>';
     effect.innerHTML=msg;
     if(submit){
      const field=invalid||(/ثبت هم‌مبلغ/.test(err.message)?'separate':/موجودی حساب کافی نیست/.test(err.message)?'account':null);
      if(field&&pointToError(f,err.message,field))effect.replaceChildren();
      else{effect.setAttribute('role','alert');effect.scrollIntoView({block:'center'})}
     }
   }
 }
 f.oninput=ev=>{
   const el=ev.target;
   if(el.id!=='separate')$('#separate').checked=false;
   if(el.name==='property'||el.name==='holder')suggest();splitCost();updateMarkSqm();
   if(el.name==='staged'){
    f.elements.account.closest('label').hidden=el.checked;
    send.textContent=el.checked?'ثبت معاملهٔ مرحله‌ای':'ثبت';
   }
   if(el.name==='dueIndex'){
    const d=all.state.leases[f.elements.property.value].schedule[Number(el.value)];
    if(!ctx)f.elements.amount.value=fa(d.amount-d.paid);
   }
   if(el.name==='currency'&&trade)f.elements.amount.value=all.state.rates[el.value]?fa(all.state.rates[el.value]):'';
   formatNumber(el);
   compute(false);
 };
 f.onsubmit=async ev=>{ev.preventDefault();compute(true)};
 suggest();splitCost();updateMarkSqm();
 if(!ctx&&!edit&&['income','expense','repair'].includes(k))f.elements.amount.focus({preventScroll:true});
 if(edit){
   for(const name of ['account','to','currency','loc','property','category','note','dueIndex']){
     if(f.elements[name]&&edit[name]!=null)f.elements[name].value=edit[name];
   }
   syncCatChips();
   f.elements.amount.value=fa(edit.amount);
   if(trade)f.elements.quantity.value=fa(edit.quantity/100);
   if(f.elements.fee)f.elements.fee.value=edit.fee?fa(edit.fee):'';
 }
 drawBalance?.();
 compute(false);
}
function detail(id){
 const e=all.rows.find(x=>x.id===id);if(!e)return;
 show(types[e.kind],'<h3>'+describe(e)+'</h3><p class="rt">'+fd(e.at,{year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'})+' · '+(e.kind==='fxCount'?names[e.currency]:'تومان')+'</p>'+
 (!hidden&&e.category?row('دسته‌بندی',esc(['income','expense'].includes(e.kind)?Finance.resolveCategory(all.state,e.kind,e.category):e.category)):'')+
 (!hidden&&e.note&&(pageOf(e.kind)!=='finance'||['transfer','payment','loan'].includes(e.kind))?'<p>'+esc(e.note)+'</p>':'')+
 (['priorRent','priorDeposit','priorFx'].includes(e.kind)?'<p class="rt">این سابقه به‌تنهایی ماندهٔ حساب بانکی را تغییر نمی‌دهد.</p>':'')+
 (e.kind==='fxMark'?'<p class="rt">ارزش ارز از موجودی و نرخ صرافی محاسبه شده است. این سابقه دوباره به دارایی اضافه نمی‌شود.</p>':'')+
 (fx.includes(e.kind)?row('نرخ ثبت‌شده',money(e.amount))+(e.fee?row('کارمزد',money(e.fee)):''):'')+
 '<div class="preview">'+impact(e)+'</div>'+row(e.unknown?'خالص دارایی با بدهی‌های ثبت‌شده':'خالص دارایی پس از ثبت',money(e.net))+
 (!hidden&&e.statementId?row('منبع','فایل گردش حساب'):'')+
 (!hidden&&(sourceIds(e.id)?.length||e.kind==='bankRecord')?row('منبع','انتقال از دفتر'):'')+
 (e.receipt||e.inReceipt?'<p class="rt mt">پیامک تطبیق داده شده است.</p>'+link('sms','بازگشت به صندوق','secondary full mt'):'')+
 (canConvert(e)?link('convert:'+id,'اصلاح نوع ثبت بدون تغییر مبلغ حساب','secondary full mt'):'')+
 (e.chequeLink?link('unlink:'+e.chequeLink,'لغو اتصال چک به اجاره','plain full'):'')+
 (e.link?link('unlink:'+e.link,'لغو تطبیق پیامک برداشت یا واریز','plain full'):'')+
 (e.inLink?link('unlink:'+e.inLink,'لغو تطبیق پیامک مقصد','plain full'):'')+
 migrationOrigin(id)+
 (e.note&&!hidden?Finance.extractTags(e.note).map(t=>'<button type="button" class="tagBadge" data-do="tagJump:'+esc(t)+'">#'+esc(t)+'</button>').join(' '):'')+
 (['rent','priorRent'].includes(e.kind)?link('rentReceipt:'+id,'تصویر رسید اجاره (PNG)','secondary full mt'):'')+
 (['rent','priorRent'].includes(e.kind)&&all.state.leases[e.property]?.allocations?.[id]?link('rentRetarget:'+id,'تغییر ماه اجاره','secondary full mt'):'')+
 (['buy','sell'].includes(e.kind)?link('dealShare:'+id,'اشتراک‌گذاری رسید معامله','secondary full mt'):'')+
 (e.kind==='settle'&&!record.transfer?.origins?.some(([oid])=>oid===e.id)&&!(record.transfer&&record.events.slice(0,record.transfer.count).some(x=>x.id===e.id))?link('settleEdit:'+id,'ویرایش تسویه','secondary full mt'):'')+
 (editable(e)?link('edit:'+id,'ویرایش','secondary full mt'):'')+
 (['income','expense','transfer'].includes(e.kind)&&!hidden?link('repeat:'+id,'ثبت مشابه با تاریخ امروز','secondary full mt'):'')+
 (canEditPayment(e)?link('form:editPayment:'+id,'ویرایش پرداخت و تفکیک اصل/سود','secondary full mt')+link('unpay:'+id,'تبدیل به هزینهٔ عادی بانکی','plain full'):'')+
 (['order','settle','deliver'].includes(e.kind)?link('orderDetail:'+(e.order||e.id),'مشاهدهٔ معامله','secondary full mt'):'')+
 ((migrationSession?.data.plan.events||record.events.slice(0,record.transfer?.count||0)).some(x=>x.id===id)?'<p class="rt">سابقهٔ انتقال‌یافته · فقط خواندنی</p>':['custody','fxMark'].includes(e.kind)?'':link('reverse:'+id,'برگشت این ثبت','danger full mt')));
}
function confirm(title,msg,doIt){
 show(title,'<p>'+msg+'</p><div id="problem" class="neg" role="alert"></div><div class="between mt">'+link('close','انصراف','secondary full')+'<button class="danger full" id="yes">'+title+'</button></div>');
 $('#yes').onclick=async ()=>{const btn=$('#yes');try{await doIt();if(btn?.isConnected)modal.close();render();toast('انجام شد.')}catch(e){if($('#problem'))$('#problem').textContent=e.message}};
}
function inspect(act,id){
 const s=all.state;
 const canMirror=record.transfer&&!s.propertyMirror&&s.investments?.[id]&&Object.keys(places).length&&!hidden;
 if(act==='account'){
  const meta=s.accountMeta?.[id]||{},live=s.investments?.[id]?Finance.liveAccountValue(id):null;
  const copyRow=(lbl,val,rawVal)=>row(lbl,'<span class="right"><bdi dir="ltr">'+esc(val)+'</bdi>'+(!hidden?'<button type="button" class="copyChip" data-copy="'+esc(rawVal)+'" aria-label="کپی '+lbl+'">کپی</button>':'')+'</span>');
  const metaRows=(meta.bank&&meta.bank!=='other'?row('بانک / مؤسسه',esc(Finance.bankInfo(meta.bank).name)):'')+
   (meta.card?copyRow('شماره کارت',hidden?'••••-••••-••••-••••':Finance.fmtCard(meta.card),meta.card):'')+
   (meta.expiry?row('انقضا','<bdi dir="ltr">'+esc(hidden?'••/••':meta.expiry)+'</bdi>'):'')+
   (meta.iban?copyRow('شماره شبا',hidden?'IR••••••••••••••••••••••••':meta.iban,meta.iban):'')+
   (meta.accountNo?copyRow('شماره حساب',hidden?'••••••••':meta.accountNo,meta.accountNo):'')+
   (meta.assetCode&&meta.assetUnits?row('واحد دارایی',esc(Finance.ASSET_LABELS[meta.assetCode]||meta.assetCode)+' · '+fa(meta.assetUnits/1000)):'')+
   (live!=null?row('برآورد ارزش روز',money(live)+' تومان'):'');
  const smsBal=typeof SmsBox!=='undefined'&&SmsBox.lastBalanceFor?SmsBox.lastBalanceFor(id):null;
  const balDiff=smsBal?Book.cashAdd(s.cash[id]||0,-smsBal.tomans):0;
  const reconBanner=smsBal&&!hidden&&balDiff!==0?
   '<div class="smsWarn"><b>اختلاف با آخرین پیامک بانک ('+stamp(smsBal.day)+')</b>'+row('ماندهٔ پیامک',money(smsBal.tomans)+' تومان')+row('اختلاف',signed(balDiff)+' تومان')+link('balAdj:'+id+':'+smsBal.tomans,'تطبیق با ماندهٔ پیامک','secondary full mt')+'</div>':
   (smsBal&&!hidden?'<p class="accReconPill ok mt">✓ مطابق آخرین پیامک بانک · '+stamp(smsBal.day)+'</p>':'');
  // Chronological running balance & account ledger totals
  const accRows=all.rows.filter(e=>(e.account===id&&(e.diff.flow||['investMark','investDelta'].includes(e.kind)))||e.kind==='transfer'&&e.to===id||e.id===id&&e.kind==='newAccount');
  const runBalMap=new Map();
  let run=0,inSum=0,outSum=0,invContrib=0,invReval=0;
  for(const e of accRows){
   if(e.id===id&&e.kind==='newAccount'){run=e.amount;invContrib=Book.cashAdd(invContrib,e.amount);runBalMap.set(e.id,run);continue}
   if(e.kind==='investMark'){invReval=Book.cashAdd(invReval,Book.cashAdd(e.amount,-run));run=e.amount;runBalMap.set(e.id,run);continue}
   if(e.kind==='investDelta'){const d=e.direction==='income'?e.amount:-e.amount;invReval=Book.cashAdd(invReval,d);run=Book.cashAdd(run,d);runBalMap.set(e.id,run);continue}
   const delta=e.kind==='transfer'&&e.to===id?e.amount:e.diff.flow;
   run=Book.cashAdd(run,delta);runBalMap.set(e.id,run);
   if(delta>0){inSum=Book.cashAdd(inSum,delta);if(s.investments?.[id])invContrib=Book.cashAdd(invContrib,delta)}
   else if(delta<0){outSum=Book.cashAdd(outSum,-delta);if(s.investments?.[id])invContrib=Book.cashAdd(invContrib,delta)}
  }
  const hasShare=!!(!hidden&&(meta.card||meta.iban||meta.accountNo));
  const invBox=s.investments?.[id]?'<div class="preview"><h3>تفکیک سرمایه و سود</h3>'+row('خالص اصل پول واردشده',money(invContrib)+' تومان')+row('تعدیل / سود ثبت‌شده',signed(invReval)+' تومان')+(live!=null?row('اختلاف با ارزش روز',signed(Book.cashAdd(live,-(s.cash[id]||0)))+' تومان'):'')+'</div>':'';
  show(accounts[id],'<div class="accHeroHead">'+Finance.bankBadge(meta,true)+'<div><small>'+(meta.bank&&meta.bank!=='other'?esc(Finance.bankInfo(meta.bank).name):s.investments?.[id]?'حساب سرمایه‌گذاری':'حساب بانکی')+'</small><div class="accHeroBal">'+money(s.cash[id])+' <small>تومان</small></div></div></div>'+
   reconBanner+
   (canMirror?link('mirror:'+id,'این حساب فقط نمایندهٔ ارزش املاک است','secondary full mt'):'')+
   (s.investments?.[id]?link('form:investMark:'+id,'ثبت ارزش جدید','secondary full mt'):'')+
   (live!=null?'<button type="button" id="applyLiveVal" class="secondary full mt">به‌روزرسانی دفتر به نرخ روز</button>':'')+
   (metaRows?'<div class="preview">'+metaRows+(hasShare?'<button type="button" id="shareAccBtn" class="secondary full mt">کپی / اشتراک‌گذاری مشخصات حساب</button>':'')+'</div>':'')+
   invBox+
   '<div class="accStatGrid"><div><small>کل ورودی</small><b class="pos">'+money(inSum)+'</b></div><div><small>کل خروجی</small><b class="neg">'+money(outSum)+'</b></div></div>'+
   '<div class="actions">'+['expense','income','transfer'].map(k=>link('form:'+k+':'+id,k==='transfer'?'ثبت انتقال':types[k])).join('')+'</div>'+
   '<details><summary>مدیریت و تنظیمات حساب</summary><div class="actions">'+link('accEdit:'+id,'ویرایش مشخصات')+link('balAdj:'+id,'اصلاح مانده')+link('accMerge:'+id,'ادغام حساب')+link('accArchive:'+id,s.archivedAccounts?.[id]?'خروج از بایگانی':'بایگانی')+link('accDelete:'+id,'حذف حساب')+'</div></details>'+
   '<div class="accLedgerTools mt"><input id="accQuery" type="search" placeholder="جست‌وجو در گردش این حساب" autocomplete="off"><div class="smsTabs"><button type="button" data-acc-dir="all" aria-pressed="true">همه</button><button type="button" data-acc-dir="in" aria-pressed="false">ورودی</button><button type="button" data-acc-dir="out" aria-pressed="false">خروجی</button></div></div>'+
   '<div id="accLedger"></div>');
  const drawAccLedger=(dir='all')=>{
   const q=Finance.normInput($('#accQuery')?.value||'').toLowerCase().replace(/[,٬،]/g,'');
   const filtered=accRows.filter(e=>{
    const delta=e.kind==='transfer'&&e.to===id?e.amount:e.diff.flow;
    if(dir==='in'&&!(delta>0))return false;
    if(dir==='out'&&!(delta<0))return false;
    if(!q)return true;
    return Finance.normInput([describe(e),e.note,e.category,Math.abs(delta||e.amount)].join(' ')).toLowerCase().replace(/[,٬،]/g,'').includes(q);
   });
   $('#accLedger').innerHTML=groupedItems(filtered,id,runBalMap);
  };
  let curDir='all';
  modal.querySelectorAll('[data-acc-dir]').forEach(b=>b.onclick=()=>{
   curDir=b.dataset.accDir;
   modal.querySelectorAll('[data-acc-dir]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
   drawAccLedger(curDir);
  });
  if($('#accQuery'))$('#accQuery').oninput=()=>drawAccLedger(curDir);
  drawAccLedger('all');
  modal.querySelectorAll('[data-copy]').forEach(cb=>cb.onclick=async()=>{
   try{await navigator.clipboard.writeText(cb.dataset.copy);toast('کپی شد.')}catch{toast('امکان کپی خودکار نبود.')}
  });
  if($('#shareAccBtn'))$('#shareAccBtn').onclick=async()=>{
   const lines=[s.accounts[id],meta.bank&&meta.bank!=='other'?Finance.bankInfo(meta.bank).name:'',meta.card?'شماره کارت: '+Finance.fmtCard(meta.card):'',meta.iban?'شبا: '+meta.iban:'',meta.accountNo?'شماره حساب: '+meta.accountNo:''].filter(Boolean).join('\n');
   try{if(navigator.share)await navigator.share({title:s.accounts[id],text:lines});else{await navigator.clipboard.writeText(lines);toast('مشخصات حساب کپی شد.')}}
   catch{try{await navigator.clipboard.writeText(lines);toast('مشخصات حساب کپی شد.')}catch{}}
  };
  if($('#applyLiveVal'))$('#applyLiveVal').onclick=async()=>{
   try{await save([...record.events,{id:crypto.randomUUID(),kind:'investMark',at:atNow(),account:id,amount:live}]);render();inspect('account',id);toast('ارزش روز ثبت شد.')}
   catch(e){toast(e.message)}
  };
  return;
 }
 if(act==='place')return propertyDetails(id);
 if(act==='currency')return currencyDetails(id);
}
document.addEventListener('keydown',ev=>{
 const tools=$('.tools243[open]');
 if(tools&&ev.key==='Escape'){tools.open=false;tools.querySelector('summary').focus()}
});
document.addEventListener('focusin',ev=>{
 const tools=$('.tools243[open]');
 if(tools&&!tools.contains(ev.target))tools.open=false;
});
document.addEventListener('click',ev=>{
 const tools=$('.tools243[open]');
 if(tools&&(!tools.contains(ev.target)||ev.target.closest('[data-do]'))){
  if(tools.contains(ev.target))tools.querySelector('summary').focus({preventScroll:true});
  tools.open=false;
 }
 const btn=ev.target.closest('[data-do]');if(!btn)return;
 const [a,b,c]=btn.dataset.do.split(':');
 if(studioLocked||writing)return;
 if(Sections.covered&&!['curtain','page','close'].includes(a))return;
 if(migrationSession&&['offline','switch','security','backups','intake','trial','reset','about','openPlus','leavePlus'].includes(a))return;
 if(record.transfer&&['switch','intake','trial','reset','openPlus'].includes(a))return;
 switch(a){
 case 'keepPlus':keepPlus();break;
 case 'openPlus':openPlus(b==='example');break;
 case 'leavePlus':leavePlus();break;
 case 'plusReport':plusReport();break;
 case 'migrationReport':showMigrationReport();break;
 case 'leaveMigration':leaveMigration();break;
 case 'orderDetail':orderDetail(b);break;
 case 'offline':PlusOffline.panel();break;
 case 'security':securityPage();break;
 case 'backups':backupPage();break;
 case 'intake':intakePage();break;
 case 'trial':trialPage();break;
 case 'loans':{
   const missing=Object.values(all.state.loans).filter(l=>l.principal===null);
   if(missing.length===1)loanDetails(missing[0].id);
   else Sections.navigate('loans');
   break;
 }
 case 'loanDetail':loanDetails(b);break;
 case 'sms':form('sms');break;
 case 'categories':Finance.openCategories(b||'expense');break;
 case 'tagsReport':Finance.openTagsReport(b||'all');break;
 case 'tagJump':list('home',null,b||'');break;
 case 'unpay':unassignPayment(b);break;
 case 'recurring':Finance.openRecurring(b||'');break;
 case 'smsRules':Finance.openSmsRules();break;
 case 'balAudit':Finance.openBalanceAudit();break;
 case 'stmtImport':Finance.openStatementImport();break;
 case 'due250':{
  const due=$('.week246 .dueRow');
  if(due){due.tabIndex=0;due.focus({preventScroll:true});due.scrollIntoView({block:'center'})}
  break;
 }
 case 'point249':HomeInsights.point(b);break;
 case 'month248':HomeInsights.action(b,c);break;
 case 'liquidity':Finance.openLiquidity();break;
 case 'notifications':Finance.openNotifications();break;
 case 'allocation244':show('گزارش دارایی','<div class="dailyHome report244">'+allocation()+'</div>');break;
 case 'period244':if(b==='30')period=30;show('عملکرد مالی','<div id="trend244" class="dailyHome report244">'+periodReview(homePerformance())+'</div>');break;
 case 'displayOptions':displayOptions();break;
 case 'ai':ownerAction('تأیید خروجی تحلیلی',()=>Finance.openAiPanel());break;
 case 'accEdit':Finance.openAccountEdit(b);break;
 case 'accDelete':Finance.openAccountDelete(b);break;
 case 'loanRelink':Finance.openLoanRelink(b);break;
 case 'tenants':Property.openTenants(b||'');break;
 case 'chequesView':Property.openChequesView(b||'open');break;
 case 'chequeEdit':Property.openChequeEdit(b);break;
 case 'propReport':Property.openPropertyReport();break;
 case 'propIcs':ownerAction('تأیید خروجی تقویم',()=>Property.exportICS());break;
 case 'placeEdit':Property.openPlaceEdit(b);break;
 case 'placeDelete':Property.openPlaceDelete(b);break;
 case 'placeRoi':Property.openPlaceRoi(b);break;
 case 'leaseEdit':Property.openLeaseEdit(b);break;
 case 'leaseStmt':Property.shareStatement(b).catch(e=>toast(e.message));break;
 case 'leaseSms':Property.sendReminderSms(b);break;
 case 'rentReceipt':Property.shareReceipt(b).catch(e=>toast(e.message));break;
 case 'rentRetarget':Property.openRentRetarget(b);break;
 case 'fxLocs':Exchange.openLocations();break;
 case 'fxDeals':Exchange.openDealsView();break;
 case 'fxReport':Exchange.openReport(b||'USD');break;
 case 'orderEdit':Exchange.openOrderEdit(b);break;
 case 'dealShare':Exchange.shareDeal(b);break;
 case 'settleEdit':Exchange.openSettleEdit(b);break;
 case 'undoDeliver':confirm('لغو تحویل ارز','اثر تحویل ارز بر موجودی و بهای تمام‌شده برگشت داده می‌شود.',()=>save([...record.events,{id:crypto.randomUUID(),kind:'reverse',target:b,at:atNow()}]));break;
 case 'csvExport':ownerAction('تأیید خروجی CSV',()=>Shared.openExportModal(b||'unified'));break;
 case 'cloudBackup':ownerAction('تأیید دسترسی به پشتیبان ابری',()=>Shared.openCloudBackup());break;
 case 'balAdj':Finance.openBalanceAdjust(b,c!=null&&c!==''?Number(c):null);break;
 case 'accMerge':Finance.openAccountMerge(b);break;
 case 'accArchive':{
  const nextArch=!all.state.archivedAccounts?.[b];
  save([...record.events,{id:crypto.randomUUID(),kind:'accountMeta',at:atNow(),account:b,amount:0,archived:nextArch}]).then(()=>{render();inspect('account',b);toast(nextArch?'حساب بایگانی شد.':'حساب فعال شد.')}).catch(e=>toast(e.message));
  break;
 }
 case 'loanEdit':Finance.openLoanEdit(b);break;
 case 'loanDel':Finance.openLoanDelete(b);break;
 case 'settleLoan':payForm(b,null,null,{settleEarly:true});break;
 case 'repeat':{
  const r=all.rows.find(x=>x.id===b);
  if(r&&['income','expense','transfer'].includes(r.kind)){
   form(r.kind,r.account);
   const f=$('#entry');
   if(f){
    f.elements.amount.value=fa(r.amount);
    if(f.elements.category&&r.category)f.elements.category.value=r.category;
    if(f.elements.note&&r.note)f.elements.note.value=r.note;
    if(f.elements.to&&r.to)f.elements.to.value=r.to;
    if(f.elements.expenseUse&&r.expenseUse)f.elements.expenseUse.value=r.expenseUse;
    f.dispatchEvent(new Event('input',{bubbles:true}));
   }
  }
  break;
 }
 case 'unlink':confirm('لغو تطبیق','مبلغ و ماندهٔ حساب تغییر نمی‌کنند.',()=>save([...record.events,{id:crypto.randomUUID(),kind:'reverse',target:b,at:atNow()}]));break;
 case 'switch':
   if(temp){toast('امکان ذخیره در این مرورگر وجود ندارد.');break}
   try{localStorage.setItem(preference,blank?'sample':'blank')}catch{toast('تعویض دفتر امکان‌پذیر نیست.');break}
   blank=!blank;key=currentKey();try{load()}catch{return failClosed()}page='home';render();window.scrollTo(0,0);break;
 case 'dismiss252':btn.closest('.restoreSummary')?.remove();$('#title').focus();break;
 case 'books251':Books252.manager();break;
 case 'book252':Books252.handle(b,c);break;
 case 'page':Sections.navigate(b,false,!!btn.closest('.sectionPath'));break;
 case 'pickLoan':Sections.pickLoan();break;
 case 'loanSchedule':Sections.pickLoan(true);break;
 case 'lateLoans':Sections.navigate('loans');Sections.filterLoans('late');break;
 case 'openDeals':Sections.deals();break;
 case 'privacy':Sections.privacy();break;
 case 'curtain':Sections.toggle();break;
 case 'theme':Settings245.applyThemeChoice(b);break;
 case 'alertOptions':Settings245.permission();break;
 case 'smsSetup245':
  if(hidden)toast('برای تنظیم پیامک ابتدا نمایش اطلاعات را فعال کنید.');
  else if(blank&&!vault.secured())securityPage();
  else SmsBox.settings();
  break;
 case 'editAppName':{
   show('نام نمایشی برنامه','<form id="appNameForm"><label>نام برنامه روی این دستگاه<input name="name" maxlength="32" placeholder="مثلاً سرمایه پلاس" value="'+esc(getAppName())+'"></label><p class="rt">نام دفتر جداگانه تنظیم می‌شود. برای بازگرداندن نام برنامه، کادر را خالی بگذارید.</p><button type="submit" class="primary full mt">ذخیره</button></form>');
   $('#appNameForm').onsubmit=ev=>{ev.preventDefault();const val=ev.target.elements.name.value.trim().slice(0,32);try{if(val)localStorage.setItem(appNameKey,val);else localStorage.removeItem(appNameKey)}catch{return toast('نام برنامه ذخیره نشد.')}modal.close();render();toast(val?'نام برنامه ذخیره شد.':'نام پیش‌فرض بازگردانی شد.');};
   break;
 }
 case 'visibility':
 case 'eye':
  if(a==='eye'&&modal.open)break;
  if(a==='visibility')modal.close();
  Sections.clearSearch();hidden=a==='eye'?!hidden:b==='mask';render();$('#tools [data-do=eye]')?.focus({preventScroll:true});break;
 case 'range':period=Number(b);
  if(modal.open&&$('#trend244')){$('#trend244').innerHTML=periodReview(homePerformance());$('#trend244 .periods .on')?.focus({preventScroll:true});break}
  render();$('#view .periods .on')?.focus({preventScroll:true});break;
 case 'close':if(!Settings245.discard())modal.close();break;
 case 'add':choose();break;
 case 'ledgerStatus':ledgerStatus();break;
 case 'reveal':hidden=false;render();form(b,c);break;
 case 'form':form(b,c);break;
 case 'edit':{
   const r=all.rows.find(x=>x.id===b);
   if(r&&editable(r))form(r.kind,r.currency||r.property||r.account,r);
   break;
 }
 case 'closeLease':{
   const l=all.state.leases[b];
   confirm('پایان قرارداد','پس از تسویه، سوابق قبلی می‌ماند و ثبت مستأجر جدید ممکن می‌شود.',()=>save([...record.events,{kind:'closeLease',id:crypto.randomUUID(),at:atNow(),amount:1,lease:l.id,property:b}]));
   break;
 }
 case 'recover':recoverForm(b);break;
 case 'convert':convertBank(b,c);break;
 case 'mirror':{
   const amount=all.state.cash[b];
   confirm('تأیید حساب نماینده','فقط اگر کل ماندهٔ «'+accounts[b]+'» همان ارزش املاک ثبت‌شده است، تأیید کنید. '+money(amount)+' تومان از جمع حساب‌ها کم می‌شود. سوابق باقی می‌مانند.',()=>save([...record.events,{id:crypto.randomUUID(),kind:'propertyMirror',at:atNow(),account:b,amount}]));
   break;
 }
 case 'detail':detail(b);break;
 case 'list':list(b);break;
 case 'report':report();break;
 case 'market':MarketBoard.open();break;
 case 'rateHistory':MarketBoard.historyView(b);break;
 case 'nameBook':nameBook();break;
 case 'budget':if(blank&&!migrationSession&&!vault.secured())securityPage();else if(!hidden)budgetView();else toast('ابتدا نمایش ارقام را فعال کنید.');break;
 case 'newCheque':case 'clearCheque':case 'checkState':handleCheque(a,b);break;
 case 'account':case 'place':case 'currency':inspect(a,b);break;
 case 'reverse':{
   const target=all.rows.find(e=>e.id===b);
   if(!target)break;
   const related=[target.link,target.inLink,target.chequeLink,b].filter(Boolean);
   const source=record.events;
   const reversals=related.map(id=>({id:crypto.randomUUID(),kind:'reverse',target:id,at:atNow()}));
   let preview;
   try{preview=readBook([...source,...reversals])}
   catch(e){show('برگشت ممکن نیست','<p role="alert">'+esc(e.message)+'</p>'+link('close','بستن','secondary full'));break}
   const summary=describe(target)+' · '+stamp(Book.localDay(target.at))+
    (target.account?' · '+accounts[target.account]:'')+
    (target.diff.flow?' · '+signed(target.diff.flow)+' تومان':'')+
    (target.account&&preview.state.cash[target.account]!=null?row('ماندهٔ پس از برگشت',money(preview.state.cash[target.account])+' تومان'):'')+
    row('خالص پس از برگشت',money(preview.summary.net)+' تومان')+
    (related.length>1?row('تعداد ثبت‌های مرتبط',fa(related.length-1)):'');
   confirm('تأیید برگشت',summary+'<br>تمام اثرهای این عملیات از مانده‌ها و گزارش‌ها حذف می‌شود. اصل ثبت در سوابق برگشت می‌ماند.',async()=>{
    if(source!==record.events)throw Error('دفتر تغییر کرده است. دوباره بررسی کنید.');
    await save([...source,...reversals]);
   });break;}
 case 'undoList':{
   const undone=record.events.filter(e=>e.kind==='reverse').reverse();
   show('سوابق برگشت',undone.length?undone.map(e=>{const r=record.events.find(x=>x.id===e.target);return '<div class="preview">'+describe(r)+row('تاریخ ثبت',fd(r.at))+row('تاریخ برگشت',fd(e.at))+(r.kind==='smsLink'?'':row(fx.includes(r.kind)?'نرخ':'مبلغ',money(r.kind==='order'?Book.mul(r.quantity,r.amount)+(r.side==='buy'?r.fee:-r.fee):r.amount)))+'</div>'}).join(''):'<p class="empty">هنوز ثبتی برگشت نخورده است.</p>');break;
 }
 case 'reset':if(blank)break;ownerAction('تأیید بازنشانی دفتر',()=>confirm('بازنشانی','فقط ثبت‌های دفتر آزمایشی فعلی پاک می‌شوند. دفتر دیگر دست‌نخورده می‌ماند.',async()=>{await save(blank?[]:Book.demo(Date.now()));page='home'}));break;
 case 'news':whatsNew();break;
 case 'about':show('سرمایه پلاس · ۲۵٫۳','<p>مدیریت یکپارچهٔ حساب‌ها، ارز و املاک.</p><p class="rt mt">دفتر نمونه داده‌های ساختگی دارد. برای آزمون انتقال از فایل‌های کپی استفاده کنید. پیش از پاک کردن داده‌های مرورگر، پشتیبان رمزدار بگیرید.</p>');break;
 }
});

function needs(k,msg){show(types[k],'<p>'+msg+'</p>'+link('form:'+k,actionsTitle[k],'primary full mt'))}
function stamp(t){return '<bdi dir="ltr">'+[t.y,t.m,t.d].map(x=>String(x).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d])).join('/')+'</bdi>'}
function setupForm(k,p){
 const input=(name,label,placeholder)=>'<label>'+label+'<input '+(name==='partner'?'':'required')+' autocomplete="off" name="'+name+'" maxlength="48" placeholder="'+placeholder+'"></label>';
 const old=k==='renewal'?all.state.leases[p]:null,now=old?old.end:Book.localDay();
 let body='',tip='';
 if(k==='newAccount'){
  body=select('bank','بانک یا مؤسسه',Object.fromEntries(Finance.BANKS.map(b=>[b.id,b.name])),'other')+
   input('name','نام حساب','مثلاً حساب جاری ملی')+
   number('amount','موجودی اولیه به تومان')+
   '<div class="fieldLabel">رنگ کارت</div><div class="colorSwatches" role="radiogroup" aria-label="رنگ کارت">'+
    Finance.CARD_COLORS.map((col,i)=>'<button type="button" class="swatch '+(i===0?'on':'')+'" data-color="'+col+'" style="background:'+col+'" aria-label="رنگ '+col+'"></button>').join('')+
   '</div><input type="hidden" name="color" value="'+Finance.CARD_COLORS[0]+'">'+
   '<div class="fieldPair"><label>شماره کارت<input name="card" dir="ltr" inputmode="numeric" maxlength="19" placeholder="6037-xxxx-xxxx-xxxx"></label><label>انقضا (سال/ماه)<input name="expiry" dir="ltr" inputmode="numeric" maxlength="5" placeholder="06/09"></label></div>'+
   '<label>شماره شبا<input name="iban" dir="ltr" maxlength="26" placeholder="IR..."></label>'+
   '<label>شماره حساب<input name="accountNo" dir="ltr" maxlength="36"></label>'+
   '<label class="checkLine"><input name="investment" type="checkbox">حساب سرمایه‌گذاری</label>'+
   '<div id="newInvMeta" hidden>'+
    select('assetCode','واحد دارایی (ویژه سرمایه‌گذاری)',Finance.ASSET_LABELS,'')+
    number('assetUnits','تعداد یا وزن','',true)+
    select('horizon','سرعت نقدشوندگی',Object.fromEntries(Object.entries(Finance.HORIZONS).map(([hk,hv])=>[hk,hv])),'0')+
   '</div>';
  tip='ماندهٔ اولیه درآمد محسوب نمی‌شود. برای حساب خالی مبلغ را خالی بگذارید.';
 }else if(k==='newPlace'){
  body=input('name','نام ملک','مثلاً آپارتمان سرو')+select('type','نوع ملک',Book.propertyTypes,'flat')+number('amount','ارزش روز کل ملک به تومان')+
   '<details><summary>مالکیت شراکتی</summary>'+number('share','درصد سهم من','',true)+input('partner','نام شریک','نام')+select('collector','اجاره را چه کسی می‌گیرد؟',{me:'من',partner:'شریک'},'me')+'</details>'+
   '<details class="mt"><summary>مشخصات تکمیلی و اطلاعات خرید (اختیاری)</summary>'+
   '<div class="fieldPair">'+select('usage','کاربری',Property.USAGES,'')+select('mode','وضعیت بهره‌برداری',Property.MODES,'')+'</div>'+
   '<div class="fieldPair">'+number('area','مساحت (متر مربع)','',true)+number('yearBuilt','سال ساخت شمسی','')+'</div>'+
   '<label>نشانی<input name="address" maxlength="160"></label>'+
   '<label class="checkLine"><input type="checkbox" name="excludeWealth">خارج از سبد دارایی من (فروخته‌شده / مدیریتی)</label>'+
   number('purchaseValue','قیمت کل خرید (تومان)')+
   jDateWrap('purchaseDate','تاریخ خرید شمسی','','1400/6/1')+
   number('purchaseFees','هزینه‌های جانبی خرید (تومان)')+
   '<div id="newBuyPerSqm" class="rt"></div></details>';
  tip='این فرم برای ملکی است که از قبل دارید. پولی از حساب کم نمی‌شود.';
 }else{
  const held=(all.state.held[p]||0)+(all.state.partnerHeld?.[p]||0);
  const existingTenants=Object.values(all.state.tenants||{});
  const tenSelect=!old&&existingTenants.length?select('existingTenant','انتخاب از مستأجران موجود',{'':'مستأجر جدید',...Object.fromEntries(existingTenants.map(t=>[t.id,esc(t.name)+(t.phone?' · '+esc(t.phone):'')]))},''):'';
  body=(old?row('مستأجر',esc(old.tenant)):tenSelect+input('tenant','نام مستأجر','مثلاً مستأجر یک')+'<label>موبایل مستأجر (اختیاری)<input name="tenantPhone" dir="ltr" inputmode="tel" maxlength="24" placeholder="09..."></label>')+
   number('amount','اجارهٔ ماهانه (برای رهن کامل ۰ بگذارید)',old?fa(old.monthly):'')+number('deposit','ودیعهٔ توافقی به تومان',old?fa(old.deposit):held?fa(held):'')+
   jDateWrap('start','تاریخ شروع شمسی',[now.y,now.m,now.d].join('/'),'1405/1/1',true)+
   number('term','مدت به ماه',old?fa(old.periods.at(-1).term):'۱۲')+
   '<label class="checkLine"><input type="checkbox" name="inArrears" '+(old?.periods.at(-1).inArrears?'checked':'')+'>اولین سررسید یک ماه بعد از شروع باشد</label>';
  tip='دریافت و بازگشت وجه را جدا ثبت کنید.'+(held?' ودیعهٔ ثبت‌شده '+fa(held)+' تومان است.':'');
 }
 if(['newAccount','newPlace'].includes(k))body+='<details><summary>تاریخ ماندهٔ اولیه</summary>'+dateInput('when','تاریخ شمسی')+'</details>';
 show(actionsTitle[k]+(k==='lease'||old?' · '+places[p]:''),'<form id="setup"><p class="rt">'+(esc(Settings245.label())+' · مبالغ به تومان')+'</p>'+body+'<p class="rt">'+tip+'</p><div role="alert" id="problem" class="neg"></div><button type="submit" class="primary full mt">ثبت</button></form>');
 const f=$('#setup'),id=crypto.randomUUID();
 if(k==='newAccount'){
  f.elements.amount.inputMode='decimal';
  f.elements.card.oninput=()=>{f.elements.card.value=Finance.fmtCard(f.elements.card.value)};
  f.elements.expiry.oninput=()=>{f.elements.expiry.value=Finance.fmtExp(f.elements.expiry.value)};
  f.elements.iban.oninput=()=>{f.elements.iban.value=Finance.fmtIban(f.elements.iban.value)};
  f.elements.investment.onchange=()=>{$('#newInvMeta').hidden=!f.elements.investment.checked};
  f.elements.bank.onchange=()=>{
   const b=Finance.bankInfo(f.elements.bank.value);
   if(b.id!=='other'){
    f.elements.name.placeholder='مثلاً '+b.name;
    if(f.elements.color)f.elements.color.value=b.color;
    f.querySelectorAll('.swatch').forEach(x=>x.classList.toggle('on',x.dataset.color===b.color));
   }
  };
  f.querySelectorAll('[data-color]').forEach(btn=>btn.onclick=()=>{
   f.elements.color.value=btn.dataset.color;
   f.querySelectorAll('.swatch').forEach(x=>x.classList.toggle('on',x===btn));
  });
 }
 if(f.elements.amount)Finance.attachAmountHelper(f.elements.amount,f);
 f.oninput=ev=>{
  formatNumber(ev.target);
  if(k==='newPlace'&&$('#newBuyPerSqm')){
   const pm=Property.pricePerSqm(Number(Finance.cleanNumText(f.elements.purchaseValue?.value||'')),Number(Finance.cleanNumText(f.elements.area?.value||'')));
   $('#newBuyPerSqm').textContent=pm?'قیمت خرید هر متر: '+money(pm)+' تومان':'';
  }
  if((k==='lease')&&ev.target.name==='existingTenant'){
   const t=all.state.tenants?.[ev.target.value];
   if(t){f.elements.tenant.value=t.name;if(f.elements.tenantPhone)f.elements.tenantPhone.value=t.phone||''}
  }
 };
 let submitted=false;
 f.onsubmit=async ev=>{
  ev.preventDefault();if(submitted)return;
  let extraEvents=[];
  try{
   const v=Object.fromEntries(new FormData(f)),rawAmt=Finance.cleanNumText(v.amount||'0');
   const event={id,at:atNow(),kind:k,amount:k==='newAccount'?parseCash(v.amount||'0'):((k==='lease'||old)&&rawAmt==='0'?0:parse(v.amount))};
   if(v.when)event.effective=dated(v.when,event.at);
   if(k==='lease'||old){
    if(old)event.lease=old.id;
    let date=digits(v.start).replace(/[-.]/g,'/').replace(/\s+/g,'');
    if(/^(\d{4})(\d{2})(\d{2})$/.test(date))date=date.replace(/^(\d{4})(\d{2})(\d{2})$/,'$1/$2/$3');
    if(!/^\d{4}\/\d{1,2}\/\d{1,2}$/.test(date))throw Error('تاریخ را به صورت سال/ماه/روز وارد کنید.');
    const [y,m,d]=date.split('/').map(Number);
    const tenantName=old?old.tenant:v.tenant.trim();
    const tenantId=!old?(v.existingTenant||('ten_'+crypto.randomUUID().slice(0,8))):old.tenantId;
    if(!old&&!v.existingTenant&&v.tenantPhone){
     extraEvents.push({id:crypto.randomUUID(),kind:'tenantRecord',at:event.at,amount:0,tenantId,name:tenantName,phone:Finance.normInput(v.tenantPhone).trim()});
    }else if(!old&&!v.existingTenant){
     extraEvents.push({id:crypto.randomUUID(),kind:'tenantRecord',at:event.at,amount:0,tenantId,name:tenantName,phone:''});
    }
    Object.assign(event,{property:p,start:{y,m,d},inArrears:!!v.inArrears,tenant:tenantName,...(tenantId?{tenantId}:{}),deposit:v.deposit?parse(v.deposit):0,term:parse(v.term)});

   }else{
    event.name=v.name.trim();
    if(k==='newAccount'){
     if(v.investment)event.role='investment';
     if(v.bank&&v.bank!=='other')event.bank=v.bank;
     if(v.color&&/^#[0-9a-fA-F]{6}$/.test(v.color))event.color=v.color;
     if(v.card)event.card=v.card.replace(/[\s-]/g,'');
     if(v.expiry)event.expiry=v.expiry.trim();
     if(v.iban)event.iban=Finance.fmtIban(v.iban);
     if(v.accountNo)event.accountNo=v.accountNo.trim();
     if(v.investment&&v.assetCode){
      event.assetCode=v.assetCode;
      if(v.assetUnits){const u=Number(Finance.cleanNumText(v.assetUnits));if(Number.isFinite(u)&&u>0)event.assetUnits=Math.round(u*1000)}
      event.horizon=Number(v.horizon||31);
     }
    }
    if(k==='newPlace'){
     event.type=v.type;
     if(v.usage)event.usage=v.usage;
     if(v.mode)event.mode=v.mode;
     if(v.address)event.address=v.address.trim();
     if(v.excludeWealth||v.mode==='sold')event.excludeWealth=true;
     if(v.area){const a=Number(Finance.cleanNumText(v.area));if(Number.isFinite(a)&&a>0)event.area=a}
     if(v.yearBuilt){const yb=Number(Finance.cleanNumText(v.yearBuilt));if(Number.isInteger(yb)&&yb>=1200&&yb<=1500)event.yearBuilt=yb}
     if(v.purchaseValue){
      if(!v.purchaseDate)throw Error('تاریخ خرید را وارد کنید.');
      event.purchase={at:parseDay(v.purchaseDate),value:parse(v.purchaseValue),fees:v.purchaseFees?parse(v.purchaseFees):0};
     }
     if(v.share||v.partner||v.collector==='partner'){
       const share=parse(v.share,true)/100;
       event.owner={share,total:event.amount,partner:v.partner.trim(),...(v.collector==='partner'?{collector:'partner'}:{})};
       event.amount=Math.round(event.amount*share/100);
     }
    }
   }
   const closeBtn=$('.dialogHead [data-do="close"]');
   f.inert=true;if(closeBtn)closeBtn.disabled=true;
   try{await save([...record.events,...extraEvents,event]);submitted=true}
   catch(saveErr){f.inert=false;if(closeBtn)closeBtn.disabled=false;throw saveErr}
  }catch(err){if($('#problem'))$('#problem').textContent=err.message;return}
  page=sections[k];render();window.scrollTo(0,0);
  inspect(k==='newAccount'?'account':'place',k==='lease'||old?p:id);
 };
}
function formatNumber(el){
 if(!el||!(el.inputMode==='numeric'||el.inputMode==='decimal'&&['amount','fee'].includes(el.name)))return;
 if(['card','expiry','iban','accountNo','phone','tenantPhone','start','end','when','due','fromDate','toDate','purchaseDate','yearBuilt','day','remindDays'].includes(el.name)||/^(vd_|sd_)/.test(el.name||''))return;
 const raw=digits(el.value);
 if(/[+-]/.test(raw)||raw.includes('.'))return;
 const clean=raw.replace(/[,،٬\s]/g,'');
 if(!/^\d+$/.test(clean))return;
 const n=Number(clean);
 if(!Number.isSafeInteger(n))return;
 const formatted=fa(n);
 if(formatted.length>el.maxLength)return;
 const fromEnd=el.value.length-(el.selectionStart??el.value.length);
 el.value=formatted;
 const pos=Math.max(0,formatted.length-fromEnd);
 try{if(document.activeElement===el)el.setSelectionRange(pos,pos)}catch{}
}
function leaseLabel(p){
 const s=all.state,l=s.leases[p];
 if(!l)return Book.propertyTypes[s.propertyTypes[p]]+' · ودیعه '+money((s.held[p]||0)+(s.partnerHeld?.[p]||0));
 const d=Book.period(l);
 return l.monthly===0?'رهن کامل · ودیعه '+money(l.deposit):d.arrears?'اجارهٔ مانده '+money(d.arrears):d.next?'سررسید بعدی '+stamp(d.next):'اجاره تسویه شده';
}
function propertyDetails(p){
 const s=all.state,l=s.leases[p],held=s.held[p]||0,pHeld=s.partnerHeld?.[p]||0,meta=s.placeMeta?.[p]||{};
 const fullVal=s.fullValue?.[p]??(s.owners[p]?.total??s.value[p]??0);
 const pm=Property.pricePerSqm(fullVal,meta.area);
 const metaRows=(meta.usage?row('کاربری',Property.USAGES[meta.usage]||meta.usage):'')+
  (meta.mode?row('وضعیت بهره‌برداری',Property.MODES[meta.mode]||meta.mode):'')+
  (meta.area?row('مساحت',fa(meta.area)+' متر مربع'):'')+
  (pm?row('ارزش هر متر مربع',money(pm)+' تومان'):'')+
  (meta.yearBuilt?row('سال ساخت',fa(meta.yearBuilt).replace(/٬/g,'')):'')+
  (meta.address?row('نشانی',esc(meta.address)):'')+
  (meta.excludeWealth?row('وضعیت در سبد','خارج از ارزش کل دارایی'):'')+
  (pHeld?row('ودیعهٔ نزد شریک',money(pHeld)+' تومان'):'');
 let lease='';
 if(l){
  const due=Book.period(l),pct=due.total>0?Math.floor(l.paid*100/due.total):100;
  const schedule=dueRows(l);
  lease='<div class="leaseCard"><div class="between"><h3>'+(hidden?'قرارداد اجاره':esc(l.tenant))+'</h3><small>'+fa(l.term)+' ماه'+(l.monthly===0?' · رهن کامل':'')+'</small></div>'+
    Property.monthStripHtml(l)+
    row('اجارهٔ ماهانه',l.monthly===0?'رهن کامل (۰)':money(l.monthly))+row('ماندهٔ سررسیدشده',money(due.arrears))+
    (due.next?row('اولین سررسید تسویه‌نشده',stamp(due.next)):row('اجاره','تسویه شده'))+
    (!hidden?'<progress max="100" value="'+pct+'" aria-label="درصد پرداخت قرارداد"></progress>':'')+
    row('کل دریافتی قرارداد',money(l.paid))+row('ماندهٔ کل قرارداد',money(due.left))+
    row('ودیعهٔ توافقی',money(l.deposit))+row('ودیعهٔ دریافتی نزد شما',money(held))+
    (pHeld?row('ودیعهٔ نزد شریک',money(pHeld)):'')+
    (held>l.deposit?row('مازاد ودیعه برای بازگشت',money(held-l.deposit)):'')+
    (due.advance?row('پیش‌دریافت اجاره',money(due.advance)):'')+
    '<details><summary>برنامهٔ اجاره</summary>'+schedule+'</details>'+
    '<details><summary>دوره‌های قرارداد</summary>'+l.periods.map(t=>row('از '+stamp(t.start),fa(t.term)+' ماه')+row('اجارهٔ ماهانه',money(t.amount))+row('ودیعه',money(t.deposit))).join('')+'</details>'+
    '<div class="actions">'+link('leaseEdit:'+p,'ویرایش / پایان زودهنگام','secondary')+link('leaseStmt:'+p,'صورت‌حساب PNG','secondary')+link('leaseSms:'+p,'پیامک یادآور','secondary')+'</div>'+
    link('form:renewal:'+p,'تمدید قرارداد','secondary full mt')+link('closeLease:'+p,'پایان قرارداد','plain full mt')+'</div>';
 }else lease=link('form:lease:'+p,I('add',20)+'قرارداد اجاره','secondary full mt');
 const available=['rent','deposit','refund','repair','mark'].filter(k=>k==='refund'?(held||pHeld):k==='rent'&&l?Book.period(l).left:k==='deposit'&&l?(held+pHeld)<l.deposit:true);
 const btn=k=>link('form:'+k+':'+p,types[k]);
 const initialPlace=all.rows.find(e=>e.kind==='newPlace'&&e.id===p),purchase=meta.purchase!==undefined?meta.purchase:initialPlace?.purchase;
 const prices=meta.appraisals?.length?meta.appraisals:initialPlace?.prices;
 const valuations=prices?'<details><summary>سوابق ارزش کل ملک در املاک</summary>'+prices.slice().reverse().map(v=>row(fd(v.at,{dateStyle:'short'})+(v.source?' · '+(Property.APPRAISAL_SOURCES[v.source]||''):''),money(v.value))).join('')+'</details>':'';
 const bought=purchase?'<details><summary>خرید ملک</summary><div class="preview">'+row('تاریخ خرید',fd(purchase.at,{dateStyle:'short'}))+row('مبلغ خرید ثبت‌شده',money(purchase.value))+row('هزینه‌های خرید',money(purchase.fees))+(meta.area?row('قیمت خرید هر متر',money(Property.pricePerSqm(purchase.value,meta.area))):'')+'</div></details>':'';
 const owner=s.owners[p],owed=s.partnerDue[p]||0;
 const shareRent=all.rows.filter(e=>['rent','priorRent'].includes(e.kind)&&e.property===p).reduce((n,e)=>Book.cashAdd(n,e.diff.income),0);
 const share=owner?'<div class="leaseCard">'+row('ارزش کل ملک',money(owner.total))+row('سهم من',money(owner.share)+'٪')+row('سهم من از اجاره',money(shareRent))+row('دریافت‌کنندهٔ اجاره',owner.collector==='partner'?'شریک':'من')+row((owner.collector==='partner'?'طلب از ':'بدهی اجاره به ')+(hidden?'شریک':esc(owner.partner)),money(Math.abs(owed)))+(s.costDue?.[p]?row('طلب بابت هزینه',money(s.costDue[p]))+link('recover:'+p,'دریافت سهم هزینه از شریک','secondary full mt'):'')+(owed?link('form:payPartner:'+p,owed<0?'دریافت از شریک':'تسویه با شریک','primary full mt'):'')+'</div>':'';
 const past=Object.values(s.closed||{}).filter(x=>x.property===p);
 const archive=past.length?'<details><summary>قراردادهای پایان‌یافته · '+fa(past.length)+'</summary>'+past.reverse().map(x=>
   '<div class="preview">'+row('مستأجر',hidden?'••••':esc(x.tenant))+row('شروع',stamp(x.periods[0].start))+row('تعداد دوره‌ها',fa(x.periods.length))+row('اجارهٔ وصول‌شده',money(x.paid))+row('ودیعهٔ توافق‌شدهٔ آخر',money(x.deposit))+'</div>').join('')+'</details>':'';
 Sections.detail(places[p],'<div class="between"><span class="rt">'+Book.propertyTypes[s.propertyTypes[p]]+' · تومان</span><b>'+(owner?'ارزش سهم من · ':'')+money(s.value[p])+'</b></div>'+
 (metaRows?'<div class="preview mt">'+metaRows+'</div>':'')+
 '<div class="actions">'+link('placeEdit:'+p,'ویرایش مشخصات و خرید','secondary')+link('placeRoi:'+p,'بازده و ارزیابی','secondary')+link('placeDelete:'+p,'حذف ملک','plain')+'</div>'+
 share+bought+valuations+lease+chequePanel(p)+archive+
 '<div class="actions">'+available.map(btn).join('')+'</div>'+
 '<details><summary>عملکرد ملک</summary><div class="preview">'+row('کل اجارهٔ دریافتی',money(s.rent[p]))+row('هزینه‌ها',money(s.repairs[p]))+row('خالص اجارهٔ من',signed(shareRent-s.repairs[p]))+'</div></details>'+
 (!l?row('ودیعهٔ قابل استرداد',money(held)):'')+'<h3 class="mt">گردش ملک</h3>'+items(all.rows.filter(e=>e.property===p||e.partnerParts?.some(t=>t.property===p)||e.kind==='newPlace'&&e.id===p).map(e=>{
  if(!e.partnerParts)return e;
  const amount=e.partnerParts.find(t=>t.property===p).amount;
  return {...e,amount,diff:{...e.diff,flow:e.external?0:e.direction==='in'?amount:-amount}};
 })),'املاک و اجاره');
}
function locationNames(){
 return Object.fromEntries(Object.entries(all.state.locations).map(([id,name])=>[id,esc(name)]));
}
function moveCurrency(currency,edit=null){
 const s=all.state,locations=locationNames(),keys=Object.keys(locations);
 const cur=edit?.currency||currency;
 const from=edit?.from||keys.find(k=>Book.available(s,cur,k)>0)||keys[0];
 show((edit?'ویرایش جابه‌جایی ':'جابه‌جایی ')+names[cur],'<form id="moveCurrency">'+select('from','از',locations,from)+
 '<p class="rt" id="available"></p>'+select('to','به',locations,edit?.to||keys.find(k=>k!==from))+
 number('qty','مقدار به '+names[cur],edit?fa(edit.amount/100):'',true)+
 dateInput('when','تاریخ شمسی',edit?.at)+'<label>یادداشت<input name="note" maxlength="72" value="'+esc(edit?.note||'')+'"></label>'+
 '<p class="neg" role="alert"></p><button class="primary full mt" type="submit">'+(edit?'ذخیرهٔ اصلاح':'ثبت جابه‌جایی')+'</button></form>');
 const f=$('#moveCurrency'),source=f.elements.from,dest=f.elements.to;
 function update(){
   if(source.value===dest.value)dest.value=keys.find(k=>k!==source.value);
   $('#available').textContent='موجودی آزاد '+money(Book.available(s,cur,source.value)/100)+' '+names[cur];
 }
 source.onchange=update;update();
 const id=crypto.randomUUID();
 const base=edit?[...record.events,{kind:'reverse',target:edit.id,id:crypto.randomUUID(),at:atNow()}]:record.events;
 f.onsubmit=async ev=>{
   ev.preventDefault();
   try{
     const at=atNow(),eff=dated(f.elements.when.value,at);
     const amount=parse(f.elements.qty.value,true);
     await save([...base,{kind:'relocate',id,at,...(edit?{replaces:edit.id}:{}),...(eff===at?{}:{effective:eff}),currency:cur,from:source.value,to:dest.value,amount,note:f.elements.note.value.trim()}]);
     render();currencyDetails(cur);
   }catch(e){f.querySelector('[role=alert]').textContent=e.message}
 };
}
function countCurrency(currency,edit=null){
 const s=all.state,locations=locationNames(),multi=Object.keys(locations).length>0;
 const cur=edit?.currency||currency;
 show((edit?'ویرایش شمارش ':'شمارش ')+names[cur],'<form id="countFx">'+(multi?select('loc','محل نگهداری',locations,Object.entries(s.locations).find(([,n])=>n===edit?.location)?.[0]):'')+
  number('units','تعداد واقعی',edit?fa(edit.amount/100):'',true)+
  dateInput('when','تاریخ شمسی',edit?.at)+'<label>یادداشت<input name="note" maxlength="72" value="'+esc(edit?.note||'')+'"></label>'+
  '<div class="preview" id="effect"></div><button class="primary full">'+(edit?'ذخیرهٔ اصلاح':'ثبت شمارش')+'</button></form>');
 const f=$('#countFx'),out=$('#effect'),id=crypto.randomUUID();
 const base=edit?[...record.events,{kind:'reverse',target:edit.id,id:crypto.randomUUID(),at:atNow()}]:record.events;
 let busy=false;
 async function check(submit){
  if(busy)return;
  try{
   const loc=f.elements.loc?.value,expected=multi?s.stock[loc][cur]:s.qty[cur];
   const location=multi?s.locations[loc]:'کل موجودی';
   if(!submit&&!f.elements.units.value){out.innerHTML=row('موجودی دفتر',money(expected/100));return}
   const at=atNow(),eff=dated(f.elements.when.value,at);
   const e={id,at,...(edit?{replaces:edit.id}:{}),...(eff===at?{}:{effective:eff}),kind:'fxCount',currency:cur,location,expected,amount:parse(f.elements.units.value,true),note:f.elements.note.value.trim()};
   out.innerHTML=impact(e);
   if(submit){busy=true;await save([...base,e]);render();currencyDetails(cur)}
  }catch(err){busy=false;out.textContent=err.message}
 }
 f.oninput=()=>check(false);
 f.onsubmit=ev=>{ev.preventDefault();check(true)};
 check(false);
}
function currencyDetails(id){
 const s=all.state,v=Book.fxValue(s,id);
 show(names[id],'<div class="preview">'+row('تعداد واحد',money(s.qty[id]/100))+(Book.available(s,id)<s.qty[id]?row('آزاد برای فروش',money(Book.available(s,id)/100)):'')+row('ارزش‌گذاری',s.rates[id]?'با نرخ دفتر':'به بهای تمام‌شده')+row('ارزش به تومان',money(v))+'</div>'+
 (Object.keys(s.locations).length?'<div class="leaseCard"><h3>محل نگهداری</h3>'+Object.entries(locationNames()).map(([k,label])=>{
   const qty=s.stock[k][id],free=Book.available(s,id,k);
   return row(label,money(qty/100)+(free<qty?' · آزاد '+money(free/100):''));
 }).join('')+(Book.available(s,id)?link('form:relocate:'+id,'جابه‌جایی بین محل‌ها','secondary full mt'):'')+'</div>':'')+
 link('rateHistory:'+id,'مبنای دفتر و تاریخچهٔ نرخ','plain full')+'<div class="actions">'+[...fx,'fxCount'].map(k=>link('form:'+k+':'+id,types[k])).join('')+'</div>'+
 '<div class="leaseCard">'+row('میانگین بهای هر واحد',s.qty[id]?money(Math.round(s.basis[id]*100/s.qty[id])):'—')+row('بهای موجودی',money(s.basis[id]))+
 row('سود یا زیان موجودی',s.rates[id]?signed(v-s.basis[id]):'نامشخص')+row('سود یا زیان فروش‌ها',signed(s.realized[id]))+
 '<p class="rt">به تومان، با میانگین موزون و احتساب کارمزد</p></div>'+items(all.rows.filter(e=>e.kind!=='rate'&&(e.currency===id||e.dest===id))));
}

// Existing fixed-payment plans. Enter only future installments, starting at next due.
function loanStrip(){
 const list=Object.values(all.state.loans);
 if(!list.length)return '<section class="panel loanStrip empty24" id="loans">'+badge('loan','amber')+'<h2>هنوز وامی ثبت نشده است</h2><p class="rt">با ثبت وام، سررسیدها و ماندهٔ اقساط را اینجا می‌بینید.</p>'+link('form:loan',I('add',18)+'وام جدید','primary mt')+'</section>';
 const active=list.filter(l=>Book.period(l).left);
 const closed=list.filter(l=>!Book.period(l).left);
 const totalRemaining=active.reduce((n,l)=>Book.cashAdd(n,Book.period(l).left),0);
 const totalPrincipal=active.reduce((n,l)=>l.principal!==null?Book.cashAdd(n,l.principal):n,0);
 function line(l){
  const meta=all.state.loanMeta?.[l.id]||{};
  const st=Finance.loanStats(l,meta),p=st.p;
  const sub=[esc(meta.lender||''),p.next?'سررسید: '+stamp(p.next):'تسویه‌شده',l.principal===null&&p.left?'اصل نامشخص':''].filter(Boolean).join(' · ');
  const overdueBadge=st.overdueCount?'<span class="duePill late">'+fa(st.overdueCount)+' قسط معوق</span>':'';
  return '<div class="loanRow loanCard" data-lender="'+esc(meta.lender||'')+'" data-state="'+(!p.left?'closed':st.overdueCount?'late':'active')+'">'+
   link('loanDetail:'+l.id,
    '<div class="loanCardTop">'+
     '<div class="right" style="min-width:0">'+badge('loan',st.overdueCount?'rose':p.left?'':'teal')+
      '<div style="min-width:0"><b>'+esc(l.name)+'</b><small class="captionLine">'+sub+'</small></div>'+
     '</div>'+
     (overdueBadge||(p.left?'<span class="duePill future">'+fa(st.pct)+'٪</span>':'<span class="duePill paid">تسویه</span>'))+
    '</div>'+
    (hidden?'':'<div class="loanProgBar" aria-hidden="true"><span style="width:'+Math.max(l.paid?4:0,st.pct)+'%"></span></div>')+
    '<div class="loanKpis">'+
     '<div><small>پیشرفت بازپرداخت</small><b>'+fa(st.doneCount)+' از '+fa(st.totalCount)+' قسط</b></div>'+
     (p.left?'<div><small>جمع اقساط مانده</small><b>'+money(p.left)+' <small>تومان</small></b></div>':'<div><small>وضعیت</small><b class="pos">تسویه شد</b></div>')+
    '</div>',
    'loanCardMain')+
   (p.next?'<div class="loanCardFoot"><small>قسط '+fa(st.numOf(p.index))+': <b>'+money(p.installment)+' تومان</b></small>'+link('form:payment:'+l.id,'ثبت پرداخت','secondary','پرداخت قسط '+esc(l.name))+'</div>':'')+
  '</div>';
 }
 const summaryNow=Book.localDay(),summaryCurM=summaryNow.y*12+summaryNow.m-1;
 let monthDueSum=0,totalOverdue=0,previous=0,thisMonth=0;
 for(const l of active){
  const st=Finance.loanStats(l,all.state.loanMeta?.[l.id]||{},summaryNow);
  totalOverdue+=st.overdueCount;
  for(const d of l.schedule||[]){
   const left=d.amount-d.paid;
   const m=d.date.y*12+d.date.m-1;
   if(left>0&&m<=summaryCurM){
    monthDueSum=Book.cashAdd(monthDueSum,left);
    if(m===summaryCurM)thisMonth=Book.cashAdd(thisMonth,left);
    else previous=Book.cashAdd(previous,left);
   }
  }
 }
 const month=JALALI_MONTHS[summaryNow.m-1];
 const summaryStrip=active.length?'<div class="summary24"><div class="between scope241"><strong>کل وام‌های فعال دفتر</strong>'+(totalOverdue?'<small>'+fa(totalOverdue)+' قسط معوق</small>':'')+'</div><div class="between"><span>پرداخت‌نشده تا پایان '+month+'</span><small>تومان</small></div>'+
  '<b class="dueTotal24">'+money(monthDueSum)+'</b></div><details class="loanExtra243"><summary>جزئیات تعهدات و ماندهٔ اصل</summary><div class="split24"><div>معوقات ماه‌های قبل<b>'+money(previous)+'</b></div><div>ماندهٔ اقساط '+month+'<b>'+money(thisMonth)+'</b></div></div>'+
  '<div class="loanTotals24">'+row('جمع اقساط باقی‌مانده',money(totalRemaining)+' تومان')+
  row('ماندهٔ اصل مشخص',active.every(l=>l.principal===null)?'نامشخص':money(totalPrincipal)+' تومان')+
  (active.some(l=>l.principal===null)?'<p class="rt">اصل بعضی وام‌ها مشخص نیست. فقط اصل‌های مشخص در جمع آمده‌اند.</p>':'')+'</div></details>':'';
 const filters=[['all','همه'],['active','فعال'],['late','معوق'],['closed','تسویه‌شده']];
 return '<section class="panel loanStrip" id="loans">'+summaryStrip+
  '<div class="between"><h2>فهرست وام‌ها</h2>'+link('form:loan',I('add',18)+'وام جدید','plain')+'</div>'+
  (list.length>1&&!hidden?'<label class="find24 loanFind241">'+I('search')+'<input id="loanFind241" type="search" aria-label="جست‌وجوی نام وام یا وام‌دهنده" placeholder="نام وام یا وام‌دهنده" autocomplete="off"></label>':'')+
  '<div class="filters24" role="group" aria-label="وضعیت وام">'+filters.map(([k,t])=>'<button type="button" data-filter24="'+k+'">'+t+' <span></span></button>').join('')+'</div>'+
  '<p id="loanCount241" role="status"></p><p id="emptyLoan24" class="rt" hidden>عبارت جست‌وجو یا فیلتر را تغییر دهید.</p>'+
  active.sort((a,b)=>{const rank=l=>{const d=Book.period(l).next;return d.y*10000+d.m*100+d.d};return rank(a)-rank(b)}).map(line).join('')+
  closed.map(line).join('')+'</section>';
}
function loanDetails(id,activeTab=null){
 const l=all.state.loans[id],meta=all.state.loanMeta?.[id]||{};
 const st=Finance.loanStats(l,meta),p=st.p;
 activeTab=activeTab||(p.left?'unpaid':'paid');
 const loanRows=all.rows.filter(r=>r.loan===id||r.id===id);
 const paidCount=l.schedule.filter(s=>s.paid>=s.amount).length;
 const unpaidCount=l.schedule.length-paidCount;
 const tabs=[['unpaid','پرداخت‌نشده ('+fa(unpaidCount)+')'],['overdue','معوق ('+fa(st.overdueCount)+')'],['paid','پرداخت‌شده ('+fa(paidCount)+')'],['all','همه ('+fa(l.schedule.length)+')']];
 if(st.paidBefore)tabs.push(['prior','سوابق قبلی ('+fa(st.paidBefore)+')']);
 const ringCirc=2*Math.PI*38,ringOffset=ringCirc*(1-st.pct/100);
 const ringHtml=hidden?'':'<div class="loanRingWrap" aria-label="درصد پیشرفت '+fa(st.pct)+' درصد"><svg class="loanRing" viewBox="0 0 92 92" width="92" height="92" aria-hidden="true"><circle cx="46" cy="46" r="38" class="ringBg"/><circle cx="46" cy="46" r="38" class="ringFg" stroke-dasharray="'+ringCirc.toFixed(2)+'" stroke-dashoffset="'+ringOffset.toFixed(2)+'"/></svg><b>'+fa(st.pct)+'٪</b></div>';
 Sections.detail(esc(l.name),'<div class="leaseCard loanHero">'+
  '<div class="loanHeroTop">'+ringHtml+
   '<div class="loanHeroInfo"><h3>'+(p.left?fa(unpaidCount)+' قسط باقی مانده':'تسویه شده')+'</h3>'+
   '<small>'+fa(st.doneCount)+' از '+fa(st.totalCount)+' قسط پرداخت‌شده</small>'+
   (meta.lender?'<small class="captionLine">'+esc(meta.lender)+'</small>':'')+
   (st.overdueCount?'<span class="duePill late mt">'+fa(st.overdueCount)+' قسط سررسیدشده نیازمند رسیدگی</span>':'')+'</div></div>'+
  (meta.contractNo?row('شماره قرارداد',esc(meta.contractNo)):'')+
  (meta.rateBps?row('نرخ سود سالانه',fa(meta.rateBps/100)+'٪'):'')+
  (meta.defaultInterest?row('سود/کارمزد پیش‌فرض هر قسط',money(meta.defaultInterest)+' تومان'):'')+
  (meta.defaultAccount&&accounts[meta.defaultAccount]?row('حساب پیش‌فرض پرداخت',accounts[meta.defaultAccount]):'')+
  (meta.note?'<p class="rt">'+esc(meta.note)+'</p>':'')+
  (l.settledEarly?row('وضعیت تسویه','تسویهٔ یکجا'+(l.forgiven?' · بخشش سود '+money(l.forgiven)+' تومان':'')):'')+
  (p.next?row('نزدیک‌ترین سررسید باز','قسط '+fa(st.numOf(p.index))+' · '+stamp(p.next))+row('ماندهٔ این قسط',money(p.installment)+' تومان'):'')+
  (p.arrears?row('جمع سررسیدشده',money(p.arrears)+' تومان'):'')+
  (p.advance?row('پیش‌پرداخت اقساط',money(p.advance)+' تومان'):'')+
  row('جمع اقساط مانده',money(p.left)+' تومان')+
  row('ماندهٔ اصل وام',l.principal===null?'نامشخص':money(l.principal)+' تومان')+
  (p.left?link('form:balanceCheck:'+id,l.principal===null?'ثبت ماندهٔ اصل طبق اعلام بانک':'تطبیق / اصلاح ماندهٔ اصل با بانک','plain full'):'')+
  '<div class="actions">'+link('loanEdit:'+id,'ویرایش وام و جدول اقساط','secondary')+(p.left?link('settleLoan:'+id,'تسویهٔ یکجا (بخشش سود)','secondary')+link('loanRelink:'+id,'اتصال هزینهٔ بانکی قبلی','secondary'):'')+'</div>'+
 '</div>'+
 (p.left?link('form:payment:'+id,'ثبت پرداخت قسط بعدی','primary full'):'')+
 '<h3 class="mt">جدول اقساط'+(l.variable?' · مبالغ و تاریخ‌های متغیر':'')+'</h3>'+
 '<div class="loanTabs" role="tablist" aria-label="فیلتر جدول اقساط">'+tabs.map(([k,t])=>'<button type="button" role="tab" data-loan-tab="'+k+'" aria-selected="'+(k===activeTab)+'">'+t+'</button>').join('')+'</div>'+
 '<div id="loanSchedList" role="tabpanel" aria-label="جدول اقساط">'+loanScheduleCards(l,meta,activeTab,loanRows)+'</div>'+
 '<div id="loanSelBar" class="loanSelBar preview mt" hidden></div>'+
 '<details class="mt"><summary>سوابق و رویدادهای حسابداری وام ('+fa(loanRows.length)+')</summary>'+items(loanRows)+'</details>','وام و اقساط');
 const bindSchedule=()=>{
  modal.querySelectorAll('[data-pay-due]').forEach(btn=>btn.onclick=()=>payForm(id,null,null,{dueIndex:+btn.dataset.payDue}));
  const bar=$('#loanSelBar');
  if(!bar)return;
  bar.hidden=true;bar.innerHTML='';
  const updateSel=()=>{
   const checks=[...modal.querySelectorAll('[data-loan-due]:checked')];
   if(!checks.length){bar.hidden=true;bar.innerHTML='';return}
   const idxs=checks.map(x=>+x.dataset.loanDue).sort((a,b)=>a-b);
   const sum=checks.reduce((n,x)=>n+Number(x.dataset.rem),0);
   bar.hidden=false;
   bar.innerHTML=row(fa(checks.length)+' قسط انتخاب شده',money(sum)+' تومان')+'<button type="button" id="paySelectedDues" class="primary full mt">پرداخت اقساط انتخابی</button>';
   $('#paySelectedDues').onclick=()=>payForm(id,null,null,{dueIndex:idxs[0],dueIndices:idxs,amount:sum});
  };
  modal.querySelectorAll('[data-loan-due]').forEach(cb=>cb.onchange=updateSel);
 };
 const tabButtons=[...modal.querySelectorAll('[data-loan-tab]')];
 tabButtons.forEach((tb,i)=>{
  tb.tabIndex=tb.getAttribute('aria-selected')==='true'?0:-1;
  tb.setAttribute('aria-controls','loanSchedList');
  tb.onkeydown=e=>{
   const n=tabButtons.length;
   const next={ArrowLeft:(i+1)%n,ArrowRight:(i+n-1)%n,Home:0,End:n-1}[e.key];
   if(next===undefined)return;
   e.preventDefault();tabButtons[next].click();tabButtons[next].focus();
  };
 });
 tabButtons.forEach(tb=>tb.onclick=()=>{
  tabButtons.forEach(x=>x.tabIndex=x===tb?0:-1);
  const nextTab=tb.dataset.loanTab;
  modal.querySelectorAll('[data-loan-tab]').forEach(x=>x.setAttribute('aria-selected',String(x===tb)));
  $('#loanSchedList').innerHTML=loanScheduleCards(l,meta,nextTab,loanRows);
  bindSchedule();
 });
 bindSchedule();
}
function loanForm(ctx=null){
 const date=Book.localDay();
 const startMode=ctx?'new':'existing';
 const activeAccs=Object.fromEntries(Object.entries(accounts).filter(([k])=>!all.state.archivedAccounts?.[k]&&!all.state.mergedAccounts?.[k]));
 const defAccOpts={'':'— انتخاب هنگام پرداخت —',...activeAccs};
 show('وام جدید','<form id="setup"><h3>۱ · وضعیت قرارداد</h3>'+
 '<div class="loanModeToggle" role="radiogroup" aria-label="نوع ثبت وام">'+
  '<button type="button" data-lmode="existing" aria-pressed="'+(startMode==='existing')+'">وام از قبل دارم</button>'+
  '<button type="button" data-lmode="new" aria-pressed="'+(startMode==='new')+'">وام تازه گرفته‌ام</button>'+
 '</div>'+
 '<p class="rt" id="loanModeHint">'+(startMode==='existing'?'دو عدد از سه خانهٔ اقساط را وارد کنید؛ سومی خودکار محاسبه می‌شود.':'اصل وام به حساب انتخابی واریز و جدول اقساط ساخته می‌شود.')+'</p>'+
 '<div class="fieldPair"><label>نام وام<input name="name" required maxlength="48" placeholder="مثلاً وام خرید" autocomplete="off"></label><label>بانک / وام‌دهنده<input name="lender" maxlength="48" placeholder="مثلاً ملی / مهر"></label></div>'+
 '<h3 class="mt">۲ · زمان‌بندی اقساط</h3>'+number('amount','مبلغ هر قسط به تومان')+
 '<div class="triadGrid">'+
  number('totalCount','تعداد کل اقساط')+
  number('paidBeforeCount','قبلاً پرداخت‌شده','0')+
  number('term','اقساط باقی‌مانده')+
 '</div>'+
 '<div class="startModeSwitch" role="radiogroup" aria-label="مبنای تاریخ">'+
  '<button type="button" data-smode="next" aria-pressed="true">اولین سررسید باز</button>'+
  '<button type="button" data-smode="origin" aria-pressed="false">تاریخ شروع قرارداد</button>'+
 '</div>'+
 jDateWrap('start','تاریخ شمسی',[date.y,date.m,date.d].join('/'),'1405/1/1',true)+
 '<div id="loanCountHint" class="rt"></div>'+
 (Object.keys(activeAccs).length?select('defaultAccount','حساب پیش‌فرض پرداخت قسط (اختیاری)',defAccOpts,''):'')+
 '<div class="debtModeBar" role="radiogroup" aria-label="ساختار بدهی">'+
  '<button type="button" data-dmode="track" aria-pressed="true">فقط پیگیری اقساط</button>'+
  '<button type="button" data-dmode="zero" aria-pressed="false">قرض‌الحسنه (۰٪)</button>'+
  '<button type="button" data-dmode="interest" aria-pressed="false">دارای سود بانکی</button>'+
 '</div>'+
 '<h3 class="mt">۳ · اصل بدهی و هزینه‌ها</h3><p class="rt">مبلغ قسط می‌تواند شامل سود باشد. اصل را طبق قرارداد وارد کنید.</p><details id="loanPrincipalBox" '+(ctx?'open':'')+'><summary>ماندهٔ اصل وام، نرخ سود و کارمزد</summary>'+
  number('principal','ماندهٔ اصل طبق اعلام بانک به تومان')+
  '<div class="fieldPair"><label>نرخ سود سالانه (٪)<input name="annualRate" dir="ltr" inputmode="decimal" maxlength="6" placeholder="مثلاً 23"></label>'+number('defaultInterest','سود/کارمزد پیش‌فرض هر قسط','0')+'</div>'+
  '<button type="button" id="calcLoanRateBtn" class="secondary full">محاسبهٔ اصل و سود از نرخ بانکی</button>'+
  '<div id="loanDisburseBox" class="mt" '+(startMode==='new'?'':'hidden')+'>'+
   select('creditAccount','واریز اصل وام به حساب',{'':'قبلاً دریافت شده',...accounts},'')+
   number('disburseFee','کارمزد و کسورات کسرشده در مبدأ (تومان)','0')+
   dateInput('when','تاریخ واریز اصل وام')+
  '</div>'+
 '</details>'+
 '<details><summary>مشخصات قرارداد و یادداشت (اختیاری)</summary><label>شماره قرارداد<input name="contractNo" maxlength="48"></label><label>یادداشت<input name="note" maxlength="200"></label></details>'+
 '<details><summary>جدول اقساط متغیر (اختیاری)</summary><button type="button" id="buildVarSched" class="secondary full">ساخت ردیف‌های قابل ویرایش</button><div id="varSchedRows" class="mt"></div></details>'+
 '<p class="rt" id="loanPrincipalNote">تا وقتی اصل وام مشخص نباشد، بدهی این وام در خالص دارایی محاسبه نمی‌شود.</p>'+
 '<div class="preview" id="plan"></div><div role="alert" class="neg" id="problem"></div><button class="primary full">ثبت وام</button></form>');
 const f=$('#setup'),id=crypto.randomUUID();
 let lockedTotal=false,startDateMode='next',debtMode=ctx?'interest':'track';
 const readInt=(el,fb=0)=>{try{const t=Finance.cleanNumText(el?.value||'');return t?parse(t):fb}catch{return fb}};
 const parseJDate=raw=>{
  let d=digits(String(raw||'')).replace(/[-.]/g,'/').replace(/\s+/g,'');
  if(/^(\d{4})(\d{2})(\d{2})$/.test(d))d=d.replace(/^(\d{4})(\d{2})(\d{2})$/,'$1/$2/$3');
  if(!/^\d{4}\/\d{1,2}\/\d{1,2}$/.test(d))throw Error('تاریخ را به صورت سال/ماه/روز وارد کنید.');
  const [y,m,day]=d.split('/').map(Number);
  return {y,m,d:day};
 };
 const setMode=m=>{
  f.querySelectorAll('[data-lmode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lmode===m)));
  $('#loanDisburseBox').hidden=m!=='new';
  if(m==='new')$('#loanPrincipalBox').open=true;
  $('#loanModeHint').textContent=m==='existing'?'دو عدد از سه خانهٔ اقساط را وارد کنید؛ سومی خودکار محاسبه می‌شود.':'اصل وام به حساب انتخابی واریز و جدول اقساط ساخته می‌شود.';
 };
 const setDebtMode=m=>{
  debtMode=m;
  f.querySelectorAll('[data-dmode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.dmode===m)));
  if(m==='zero'){
   const amt=readInt(f.elements.amount,0),trm=readInt(f.elements.term,0);
   if(amt>0&&trm>0&&!f.elements.principal.readOnly)f.elements.principal.value=fa(amt*trm);
   f.elements.defaultInterest.value='0';
   if(f.elements.annualRate)f.elements.annualRate.value='0';
   $('#loanPrincipalNote').textContent='در وام قرض‌الحسنه بدون سود، ماندهٔ اصل دقیقاً برابر جمع اقساط باقی‌مانده است.';
  }else if(m==='interest'){
   $('#loanPrincipalBox').open=true;
   $('#loanPrincipalNote').textContent='برای ثبت دقیق ترازنامه و کارنامه، ماندهٔ اصل را وارد کنید یا از نرخ سود سالانه محاسبه نمایید.';
  }else{
   $('#loanPrincipalNote').textContent='تا وقتی اصل وام مشخص نباشد، بدهی این وام در خالص دارایی محاسبه نمی‌شود.';
  }
 };
 f.querySelectorAll('[data-lmode]').forEach(b=>b.onclick=()=>setMode(b.dataset.lmode));
 f.querySelectorAll('[data-smode]').forEach(b=>b.onclick=()=>{
  startDateMode=b.dataset.smode;
  f.querySelectorAll('[data-smode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  refreshHints();
 });
 f.querySelectorAll('[data-dmode]').forEach(b=>b.onclick=()=>setDebtMode(b.dataset.dmode));
 if(ctx){
  setMode('new');
  setDebtMode('interest');
  f.elements.principal.value=fa(ctx.amount);f.elements.principal.readOnly=true;
  f.elements.creditAccount.value=ctx.account;f.elements.when.value=ctx.when;f.elements.when.readOnly=true;
  if(ctx.note&&f.elements.note)f.elements.note.value=ctx.note;
 }
 Finance.attachAmountHelper(f.elements.amount,f,()=>f.dispatchEvent(new Event('input',{bubbles:true})));
 Finance.attachAmountHelper(f.elements.principal,f,()=>f.dispatchEvent(new Event('input',{bubbles:true})));
 if($('#calcLoanRateBtn'))$('#calcLoanRateBtn').onclick=()=>{
  try{
   const amt=readInt(f.elements.amount,0),trm=readInt(f.elements.term,0);
   const rawRate=Finance.normInput(f.elements.annualRate.value||'');
   const rateVal=rawRate?Number(rawRate):0;
   if(!amt||!trm)throw Error('ابتدا مبلغ قسط و تعداد اقساط باقی‌مانده را وارد کنید.');
   if(!Number.isFinite(rateVal)||rateVal<0||rateVal>1000)throw Error('نرخ سود سالانه معتبر نیست.');
   const res=Finance.calcLoanAmortization(amt,trm,Math.round(rateVal*100));
   if(!f.elements.principal.readOnly)f.elements.principal.value=fa(res.pv);
   f.elements.defaultInterest.value=fa(res.nextInterest);
   $('#problem').textContent='';
   toast('اصل تقریبی '+money(res.pv)+' و سود قسط بعدی '+money(res.nextInterest)+' محاسبه شد.');
   f.dispatchEvent(new Event('input',{bubbles:true}));
  }catch(err){$('#problem').textContent=err.message}
 };
 function syncVarRows(preserveOnly=false){
  const box=$('#varSchedRows');
  if(!box)return;
  const existing=[...box.querySelectorAll('.varLoanRow')];
  if(preserveOnly&&!existing.length)return;
  const term=readInt(f.elements.term,0);
  if(term<1||term>600){if(!preserveOnly)$('#problem').textContent='تعداد اقساط باید بین ۱ تا ۶۰۰ باشد.';return}
  let baseStart;
  try{
   baseStart=parseJDate(f.elements.start.value);
   const pb=readInt(f.elements.paidBeforeCount,0);
   if(startDateMode==='origin'&&pb>0)baseStart=Book.dueAt({start:baseStart},pb);
  }catch(err){if(!preserveOnly)$('#problem').textContent=err.message;return}
  const amt=readInt(f.elements.amount,0),pb=readInt(f.elements.paidBeforeCount,0);
  if(!amt&&!preserveOnly){$('#problem').textContent='ابتدا مبلغ هر قسط را وارد کنید.';return}
  const saved=new Map();
  existing.forEach(el=>{const i=+el.dataset.i;saved.set(i,{d:f.elements['vd_'+i]?.value,a:f.elements['va_'+i]?.value})});
  box.innerHTML=Array.from({length:term},(_,idx)=>{
   const dt=Book.dueAt({start:baseStart},idx);
   const prev=saved.get(idx);
   return '<div class="fieldPair varLoanRow" data-i="'+idx+'">'+jDateWrap('vd_'+idx,'قسط '+fa(pb+idx+1)+' تاریخ',prev?.d||[dt.y,dt.m,dt.d].join('/'),'1405/1/1',true)+'<label>مبلغ (تومان)<input inputmode="numeric" name="va_'+idx+'" value="'+esc(prev?.a||fa(amt))+'"></label></div>';
  }).join('');
 }
 if($('#buildVarSched'))$('#buildVarSched').onclick=()=>syncVarRows(false);
 function build(){
  const v=Object.fromEntries(new FormData(f));
  let startDate=parseJDate(v.start);
  const amt=parse(v.amount),term=parse(v.term);
  const pb=v.paidBeforeCount?parse(v.paidBeforeCount):0;
  if(startDateMode==='origin'&&pb>0)startDate=Book.dueAt({start:startDate},pb);
  let installments,finalStart=startDate,finalAmt=amt;
  const varRows=[...f.querySelectorAll('.varLoanRow')];
  if(varRows.length===term&&term>=1){
   installments=[];
   for(const rEl of varRows){
    const idx=+rEl.dataset.i;
    const dt=parseJDate(f.elements['vd_'+idx].value);
    installments.push({date:dt,amount:parse(f.elements['va_'+idx].value)});
   }
   finalStart=installments[0].date;
   finalAmt=installments[0].amount;
  }
  const di=v.defaultInterest?parse(v.defaultInterest):0;
  const rawRate=Finance.normInput(v.annualRate||'');
  const rateVal=rawRate?Number(rawRate):0;
  if(!Number.isFinite(rateVal)||rateVal<0||rateVal>1000)throw Error('نرخ سود سالانه معتبر نیست.');
  const rateBps=Math.round(rateVal*100);
  const isNew=f.querySelector('[data-lmode="new"]')?.getAttribute('aria-pressed')==='true';
  const disburseFee=isNew&&v.creditAccount&&v.disburseFee?parse(v.disburseFee):0;
  const at=atNow();
  const defAcc=v.defaultAccount||'';
  const principalVal=v.principal?parse(v.principal):(debtMode==='zero'?amt*term:null);
  return {id,kind:'loan',...(isNew&&v.creditAccount?{credit:true,account:v.creditAccount,effective:dated(v.when,at),...(disburseFee?{fee:disburseFee}:{})}:{}),at,name:v.name.trim(),amount:finalAmt,term,start:finalStart,principal:principalVal,...(installments?{installments}:{}),...(v.lender?{lender:v.lender.trim()}:{}),...(v.contractNo?{contractNo:v.contractNo.trim()}:{}),...(v.note?{note:v.note.trim()}:{}),...(defAcc?{defaultAccount:defAcc}:{}),...(pb?{paidBeforeCount:pb}:{}),...(di?{defaultInterest:di}:{}),...(rateBps?{rateBps}:{})};
 }
 function refreshHints(){
  try{
   const pb=readInt(f.elements.paidBeforeCount,0);
   const trm=readInt(f.elements.term,0);
   let extra='';
   if(startDateMode==='origin'&&pb>0){
    try{const origD=parseJDate(f.elements.start.value);extra=' · اولین سررسید باز: '+Object.values(Book.dueAt({start:origD},pb)).map(v=>String(v).replace(/[0-9]/g,x=>fa(+x))).join('/')}catch{}
   }
   $('#loanCountHint').textContent=(pb>0&&trm>0?'کل دوره: '+fa(pb+trm)+' قسط · شماره‌گذاری از قسط '+fa(pb+1)+' آغاز می‌شود.':'')+extra;
  }catch{$('#loanCountHint').textContent=''}
  try{
   const e=build(),l=readBook([...record.events,e]).state.loans[id];
   const total=l.schedule.reduce((n,x)=>n+x.amount,0);
   $('#plan').innerHTML='<h3>مرور قرارداد · تومان</h3>'+row('اقساط قبلی',fa(readInt(f.elements.paidBeforeCount,0)))+row('جمع اقساط باز',money(total))+
    row('ماندهٔ اصل',e.principal==null?'نامشخص':money(e.principal))+row('کارمزد اولیه',money(e.fee||0))+
    row('آخرین سررسید',stamp(Book.dueAt(l,l.term-1)))+(e.credit?row('خالص واریزی به حساب',money(e.principal-(e.fee||0))):'');
  }catch{$('#plan').innerHTML=''}
 }
 f.oninput=ev=>{
  formatNumber(ev.target);$('#problem').textContent='';
  const nm=ev.target.name;
  if(nm==='totalCount'){
   const tot=readInt(f.elements.totalCount,0),pb=readInt(f.elements.paidBeforeCount,0);
   lockedTotal=!!Finance.cleanNumText(f.elements.totalCount.value);
   if(tot>0&&tot>pb)f.elements.term.value=fa(tot-pb);
  }else if(nm==='paidBeforeCount'){
   const pb=readInt(f.elements.paidBeforeCount,0);
   if(lockedTotal){
    const tot=readInt(f.elements.totalCount,0);
    if(tot>pb)f.elements.term.value=fa(tot-pb);
   }else{
    const trm=readInt(f.elements.term,0);
    if(trm>0)f.elements.totalCount.value=fa(pb+trm);
   }
  }else if(nm==='term'){
   lockedTotal=false;
   const trm=readInt(f.elements.term,0),pb=readInt(f.elements.paidBeforeCount,0);
   if(trm>0)f.elements.totalCount.value=fa(pb+trm);
  }
  if(debtMode==='zero'&&!f.elements.principal.readOnly&&['amount','term','totalCount','paidBeforeCount'].includes(nm)){
   const amt=readInt(f.elements.amount,0),trm=readInt(f.elements.term,0);
   if(amt>0&&trm>0)f.elements.principal.value=fa(amt*trm);
  }
  if(['term','totalCount','paidBeforeCount'].includes(nm))syncVarRows(true);
  refreshHints();
 };
 f.onsubmit=async ev=>{
  ev.preventDefault();
  const closeBtn=$('.dialogHead [data-do="close"]');
  f.inert=true;if(closeBtn)closeBtn.disabled=true;
  try{await save(bankBatch(build(),ctx));bankDone(ctx)}catch(e){f.inert=false;if(closeBtn)closeBtn.disabled=false;if($('#problem'))$('#problem').textContent=e.message;return}
  page='loans';render();loanDetails(id);
 };
}
function payForm(id,message=null,edit=null,preselect=null){
 if(!Object.keys(accounts).length)return needs('newAccount','ابتدا یک حساب بسازید.');
 const base=edit?.events||record.events,book=edit?.book||all;
 const l=book.state.loans[id],p=Book.period(l),meta=book.state.loanMeta?.[id]||{};
 const paidBefore=meta.paidBeforeCount||0;
 if(!p.left)return loanDetails(id);
 const multiSel=preselect?.dueIndices?.length>1?preselect.dueIndices:(edit?.e.dueIndices?.length>1?edit.e.dueIndices:null);
 const needPart=l.principal!==null&&p.left!==l.principal;
 const lockBank=!!(edit?.e.receipt);
 const initSettle=!!(preselect?.settleEarly||edit?.e.settleEarly);
 const defaultAmt=multiSel?multiSel.reduce((n,i)=>n+(l.schedule[i].amount-l.schedule[i].paid),0):initSettle&&l.principal!==null?l.principal:p.installment;
 const amount=message?message.amount:lockBank?edit.e.amount:preselect?.amount??edit?.e.amount??defaultAmt;
 const startIdx=multiSel?multiSel[0]:(preselect?.dueIndex??edit?.e.dueIndex??p.index);
 const initAcc=edit?.e.account||(meta.defaultAccount&&accounts[meta.defaultAccount]?meta.defaultAccount:undefined);
 const initPart=edit?.e.part!=null?edit.e.part:(needPart&&meta.defaultInterest>0?Math.max(0,Math.min(l.principal,amount-meta.defaultInterest)):null);
 const initInt=initPart!=null?Math.max(0,amount-initPart):(needPart&&meta.defaultInterest>0?Math.min(amount,meta.defaultInterest):null);
 const matchedDebits=!message&&!edit?all.rows.filter(r=>r.kind==='expense'&&canConvert(r)&&r.amount===amount).slice(-3).reverse():[];
 const existingBox=matchedDebits.length?'<div id="existingDebitOffer" class="smsWarn"><b>برداشت بانکی هم‌مبلغ پیدا شد</b><p class="rt">اگر این قسط قبلاً به عنوان هزینه ثبت شده، آن را متصل کنید تا موجودی دوبار کم نشود:</p>'+
  matchedDebits.map(r=>'<button type="button" class="secondary full mt" data-use-debit="'+r.id+'">اتصال: '+describe(r)+' · '+fd(r.at)+' · '+accounts[r.account]+'</button>').join('')+'</div>':'';
 const initMode=edit?.e.excessMode||(edit?.e.coverNext?'next':'next');
 const multiBanner=multiSel?'<div class="preview"><b>اقساط انتخابی:</b> '+multiSel.map(i=>'قسط '+fa(paidBefore+i+1)).join('، ')+'</div>':'';
 show((edit?'ویرایش پرداخت':initSettle?'تسویهٔ یکجا':'پرداخت قسط')+' · '+esc(l.name),'<form id="pay">'+
 (edit?'<p class="rt">'+(lockBank?'این پرداخت به پیامک بانک متصل است؛ مبلغ، حساب و تاریخ بانکی قفل شده‌اند اما تخصیص قسط، تفکیک اصل/سود و توضیحات قابل ویرایش‌اند.':'تاریخ پرداخت قبلی حفظ می‌شود، مگر اینکه آن را تغییر دهید.')+(edit.laterPays?.length?' '+fa(edit.laterPays.length)+' پرداخت بعدی نیز به صورت خودکار بازمحاسبه می‌شود.':'')+'</p>':'')+
 '<h3 class="step241">۱. مشخصات پرداخت</h3>'+existingBox+multiBanner+
 (multiSel?'<input type="hidden" name="dueIndex" value="'+startIdx+'">':dueChoices(l,startIdx,'انتخاب قسط',paidBefore))+
 (message||lockBank?'':dateInput('when','تاریخ پرداخت',edit?.e.at))+
 (message?'<div class="preview">'+row(accounts[message.account],money(amount)+' تومان')+row('تاریخ پرداخت',esc(message.when))+'</div>':
  lockBank?'<div class="preview">'+row(accounts[edit.e.account],money(amount)+' تومان')+row('تاریخ بانکی',fd(edit.e.at))+'</div><input type="hidden" name="amount" value="'+fa(amount)+'"><input type="hidden" name="account" value="'+esc(edit.e.account)+'"><input type="hidden" name="when" value="'+Object.values(Book.localDay(edit.e.at)).join('/')+'">':
  number('amount','مبلغ پرداخت به تومان',fa(amount))+select('account','حساب پرداخت',accounts,initAcc))+
 '<h3 class="step241">۲. جزئیات پرداخت</h3>'+
 (!edit?.laterPays?.length?'<label class="checkLine"><input type="checkbox" name="settleEarly" '+(initSettle?'checked':'')+'>تسویهٔ کامل و بستن پروندهٔ وام (با بخشش سود آینده بانک)</label>':'')+
 '<div id="settleQuickBox" class="forgivenBanner" hidden></div>'+
 (l.principal!==null?'<div id="part" '+(needPart&&!initSettle?'':'hidden')+'>'+
  '<div class="fieldPair">'+
   number('part','سهم اصل (کاهش بدهی)',initPart!=null?fa(initPart):'')+
   number('interestPart','سهم سود و کارمزد',initInt!=null?fa(initInt):'')+
  '</div>'+
  '<div class="splitQuickRow"><button type="button" id="suggestSplitBtn" class="plain">نسبت مانده</button>'+(meta.rateBps?'<button type="button" id="applyRateSplitBtn" class="plain">نرخ سالانه ('+fa(meta.rateBps/100)+'٪)</button>':'')+(meta.defaultInterest?'<button type="button" id="applyDefIntBtn" class="plain">سود پیش‌فرض ('+money(meta.defaultInterest)+')</button>':'')+'</div>'+
 '</div>':'')+
 (l.principal===null?'<p class="rt">برای این وام اصل و سود تفکیک نشده‌اند. مبلغ از حساب کسر و در پرداخت اقساط گزارش می‌شود.</p>':'')+
 '<label class="checkLine" hidden id="duplicatePayment"><input name="separate" type="checkbox">در این تاریخ همین مبلغ از این حساب ثبت شده است. این پرداخت جداست.</label>'+
 '<div id="excessBox" class="excessBox" hidden>'+
  '<div class="between"><b>تخصیص مازاد پرداخت</b><small>مازاد: <b id="excessAmt"></b> تومان</small></div>'+
  '<input type="hidden" name="excessMode" value="'+initMode+'">'+
  '<div class="excessModes" role="radiogroup" aria-label="روش تخصیص مازاد">'+
   '<button type="button" data-emode="next" aria-pressed="'+(initMode==='next')+'"><b>کسر از اقساط بعدی</b><small>پیش‌پرداخت ماه‌های پیش‌رو</small></button>'+
   '<button type="button" data-emode="end" aria-pressed="'+(initMode==='end')+'"><b>کسر از انتهای وام</b><small>کوتاه شدن مدت · حفظ قسط ماه بعد</small></button>'+
   '<button type="button" data-emode="single" aria-pressed="'+(initMode==='single')+'"><b>فقط همین قسط</b><small>تعدیل مبلغ قسط / جریمه و کارمزد</small></button>'+
  '</div>'+
 '</div>'+
 '<label>توضیحات (اختیاری)<input type="text" name="note" maxlength="72" autocomplete="off" placeholder="توضیح پرداخت قسط" value="'+esc(message?.note||edit?.e.note||'')+'"></label>'+
 '<div class="preview" id="effect" aria-live="polite"></div><button class="primary full">'+(edit?'ذخیرهٔ اصلاح':initSettle?'تسویهٔ نهایی وام':'ثبت پرداخت')+'</button></form>');
 const f=$('#pay'),eid=crypto.randomUUID(),out=$('#effect');
 const context=document.createElement('small');
 context.id='paymentContext241';context.setAttribute('role','status');
 $('#dialogTitle').append(context);
 function showSelection(){
  const index=Number(f.elements.dueIndex.value);
  const title=f.elements.settleEarly?.checked?'تسویهٔ کامل وام':multiSel?fa(multiSel.length)+' قسط انتخابی':
   'قسط '+fa(paidBefore+index+1)+' از '+fa(paidBefore+l.schedule.length)+' · '+stamp(l.schedule[index].date);
  if(context.innerHTML!==title)context.innerHTML=title;
 }
 if(!message&&!lockBank&&f.elements.amount)Finance.attachAmountHelper(f.elements.amount,f,()=>preview(false));
 f.querySelectorAll('[data-emode]').forEach(btn=>btn.onclick=()=>{
  if(btn.disabled)return;
  f.elements.excessMode.value=btn.dataset.emode;
  preview(false);
 });
 f.querySelectorAll('[data-use-debit]').forEach(btn=>btn.onclick=()=>{
  const r=all.rows.find(x=>x.id===btn.dataset.useDebit);if(!r)return;
  const t=Book.localDay(r.at);
  payForm(id,{account:r.account,amount:r.amount,flow:r.diff.flow,receipt:r.receipt,old:r,when:[t.y,t.m,t.d].join('/')});
 });
 const setSplit=(partVal,amtVal)=>{
  const cl=Math.max(0,Math.min(l.principal,amtVal,partVal));
  f.elements.part.value=fa(cl);
  if(f.elements.interestPart)f.elements.interestPart.value=fa(Math.max(0,amtVal-cl));
 };
 if($('#suggestSplitBtn'))$('#suggestSplitBtn').onclick=()=>{
  try{
   const n=message||lockBank?amount:parse(f.elements.amount.value);
   setSplit(Math.round(n*(l.principal/p.left)),n);preview(false);
  }catch{}
 };
 if($('#applyRateSplitBtn'))$('#applyRateSplitBtn').onclick=()=>{
  try{
   const n=message||lockBank?amount:parse(f.elements.amount.value);
   const estInt=Math.min(n,Math.max(0,Math.round(l.principal*(meta.rateBps/100)/1200)));
   setSplit(n-estInt,n);preview(false);
  }catch{}
 };
 if($('#applyDefIntBtn'))$('#applyDefIntBtn').onclick=()=>{
  try{
   const n=message||lockBank?amount:parse(f.elements.amount.value);
   setSplit(n-meta.defaultInterest,n);preview(false);
  }catch{}
 };
 let done=false;
 async function preview(commit){
  if(done)return;
  clearFieldError(f);
  let invalid='amount';
  let accVal=message?message.account:lockBank?edit.e.account:f.elements.account.value;
  try{
   const n=message||lockBank?amount:parse(f.elements.amount.value);
   const settleEarly=!!f.elements.settleEarly?.checked;
   const dueIndex=Number(f.elements.dueIndex.value),d=l.schedule[dueIndex];
   const curRem=multiSel?multiSel.reduce((s,i)=>s+(l.schedule[i].amount-l.schedule[i].paid),0):(d.amount-d.paid);
   const hasExcess=!settleEarly&&n>curRem;
   $('#excessBox').hidden=!hasExcess;
   const sq=$('#settleQuickBox');
   if(sq){
    sq.hidden=!settleEarly;
    if(settleEarly){
     const forg=Math.max(0,p.left-n);
     sq.innerHTML='<div class="between"><b>بخشش سود و اقساط آینده:</b><b class="pos">'+money(forg)+' تومان</b></div>'+
      (l.principal!==null&&!message&&!lockBank&&n!==l.principal?'<button type="button" id="fillPrincipalBtn" class="plain mt">تنظیم مبلغ برابر ماندهٔ اصل ('+money(l.principal)+')</button>':'');
     if($('#fillPrincipalBtn'))$('#fillPrincipalBtn').onclick=()=>{f.elements.amount.value=fa(l.principal);preview(false)};
    }
   }
   let emode=f.elements.excessMode.value||'next';
   if(hasExcess){
    $('#excessAmt').textContent=money(n-curRem);
    const overTotal=n>p.left;
    f.querySelectorAll('[data-emode]').forEach(b=>{
     const dis=overTotal&&b.dataset.emode!=='single';
     b.disabled=dis;
     if(overTotal)emode='single';
    });
    f.elements.excessMode.value=emode;
    f.querySelectorAll('[data-emode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.emode===emode)));
   }
   const remAfter=settleEarly?0:(hasExcess&&emode==='single'?(p.left-curRem):(p.left-n));
   const showPart=l.principal!==null&&!settleEarly&&remAfter>0&&(needPart||(hasExcess&&emode==='single'&&p.left===l.principal));
   if($('#part'))$('#part').hidden=!showPart;
   const noteVal=(f.elements.note?.value||'').trim();
   const event={id:eid,kind:'payment',dueIndex,...(multiSel&&!settleEarly?{dueIndices:multiSel}:{}),...(settleEarly?{settleEarly:true}:{}),at:atNow(),amount:n,loan:id,paidBefore:l.paid,account:accVal,coverNext:hasExcess&&emode==='next',...(hasExcess?{excessMode:emode}:{}),...(noteVal?{note:noteVal}:{})};
   const whenStr=message?message.when:lockBank?Object.values(Book.localDay(edit.e.at)).join('/'):f.elements.when.value;
   invalid='when';event.effective=dated(whenStr,event.at);invalid=null;
   if(edit)event.replaces=edit.e.id;
   const repeated=!lockBank&&(Book.repeatedPayment(book.rows,event)||book.rows.some(r=>r.kind==='expense'&&r.id!==message?.old?.id&&r.account===event.account&&r.amount===n&&Book.dayNumber(r.at)===Book.dayNumber(event.effective)));
   $('#duplicatePayment').hidden=!repeated;
   if(!repeated)f.elements.separate.checked=false;
   if(repeated&&!f.elements.separate.checked)throw Error('برای جلوگیری از تکرار، ثبت قبلی را بررسی کنید.');
   const rcpt=message?.receipt||edit?.e.receipt;
   if(rcpt)event.receipt=rcpt;
   if(showPart&&f.elements.part.value){invalid='part';event.part=parse(f.elements.part.value);invalid=null}
   const events=bankBatch(event,message,base);
   if(edit?.laterPays?.length){
    let runBook=readBook(events);
    for(const orig of edit.laterPays){
     const curLoan=runBook.state.loans[id];
     const keepMulti=Array.isArray(orig.dueIndices)&&orig.dueIndices.length>1&&orig.dueIndices.every(i=>curLoan.schedule[i]?.paid<curLoan.schedule[i]?.amount);
     const replay={id:crypto.randomUUID(),kind:'payment',at:event.at,effective:orig.at,replaces:orig.id,loan:id,account:orig.account,amount:orig.amount,paidBefore:curLoan.paid,dueIndex:keepMulti?orig.dueIndices[0]:orig.dueIndex,...(keepMulti?{dueIndices:orig.dueIndices}:{}),...(orig.settleEarly?{settleEarly:true}:{}),coverNext:orig.coverNext,...(orig.excessMode?{excessMode:orig.excessMode}:{}),...(orig.receipt?{receipt:orig.receipt}:{}),...(orig.note?{note:orig.note}:{}),...(orig.part!=null&&curLoan.principal!==null?{part:Math.min(orig.part,curLoan.principal)}:{})};
     events.push(replay);
     runBook=readBook(events);
    }
   }
   const next=readBook(events),after=next.state.loans[id],status=Book.period(after),posted=next.rows.find(r=>r.id===eid);
   const alloc=posted.diff?.allocation;
   const splitCard=alloc&&alloc.part!=null?'<div class="loanSplitBox"><div class="splitPrincipal"><small>بازپرداخت اصل (کاهش بدهی)</small><b>'+money(alloc.part)+' تومان</b></div><div class="splitInterest"><small>سود و کارمزد (هزینهٔ مالی)</small><b>'+money(alloc.interest)+' تومان</b></div></div>':'';
   const consequences=impact(posted);
   const remaining=(settleEarly&&alloc?.forgiven?row('بخشش سود/اقساط آینده',money(alloc.forgiven)+' تومان'):'')+row('جمع اقساط مانده',money(status.left)+' تومان')+(status.next?row('سررسید باز بعد از ثبت','قسط '+fa(paidBefore+status.index+1)+' · '+stamp(status.next))+row('مبلغ باقیماندهٔ آن',money(status.installment)+' تومان'):row('وضعیت','تسویه شد'));
   out.innerHTML=splitCard+consequences+remaining;
   if(!commit)return;
   const dueDates=(event.dueIndices||[dueIndex]).map(i=>stamp(l.schedule[i].date)).join('، ');
   const dueSummary=settleEarly?'':row(multiSel?'سررسیدهای انتخابی':'سررسید قسط '+fa(paidBefore+dueIndex+1),dueDates);
   const detail='<details class="postingDetails241"><summary>جزئیات محاسبه و اثر بر دفتر</summary>'+consequences+'</details>';
   const earlier=!settleEarly&&status.next&&(event.dueIndices||[dueIndex]).some(i=>status.index<i);
   const warning=earlier?'<p role="status" class="earlier243">پس از ثبت، قسط '+fa(paidBefore+status.index+1)+' همچنان باز می‌ماند. مبلغ باقی‌ماندهٔ آن '+money(status.installment)+' تومان است.</p>':'';
   const review=dueSummary+postingReview(event,next)+splitCard+remaining+detail+warning;
   return reviewPosting(f,settleEarly?'بررسی تسویهٔ کامل':'بررسی پرداخت قسط',review,async()=>{
   const closeBtn=$('.dialogHead [data-do="close"]');
   f.inert=true;if(closeBtn)closeBtn.disabled=true;
   try{await save(events)}catch(err){f.inert=false;if(closeBtn)closeBtn.disabled=false;throw err}
   done=true;
   if(message?.rule)SmsBox.learned(message,message.account);
   page='loans';render();loanDetails(id);
   });
  }catch(err){
   const isLowCash=/موجودی حساب کافی نیست/.test(err.message)&&accVal&&accounts[accVal];
   out.innerHTML='<div class="payErrBox"><span class="neg">'+esc(err.message)+'</span>'+(isLowCash?link('balAdj:'+accVal,'اصلاح موجودی حساب «'+accounts[accVal]+'»','secondary full mt'):'')+'</div>';
   if(commit){
    const field=invalid||(/سهم اصل/.test(err.message)?'part':isLowCash?'account':/تکرار/.test(err.message)?'separate':null);
    if(field&&pointToError(f,err.message,field)){
     if(!isLowCash)out.replaceChildren();
     return;
    }
    toast(err.message);
    out.classList.remove('shakeAlert');
    void out.offsetWidth;
    out.classList.add('shakeAlert');
    out.scrollIntoView({block:'center'});
   }
   return;
  }
 }
 const handleField=ev=>{
  const nm=ev.target.name;
  if(nm==='dueIndex'||nm==='settleEarly')showSelection();
  if(ev.type==='input')formatNumber(ev.target);
  if(nm==='dueIndex'){
   const d=l.schedule[Number(ev.target.value)];
   if(!message&&!lockBank)f.elements.amount.value=fa(d.amount-d.paid);
   if(l.principal!==null&&!lockBank&&f.elements.part){
    const val=d.amount-d.paid;
    const pEst=meta.defaultInterest>0?Math.max(0,Math.min(l.principal,val-meta.defaultInterest)):null;
    f.elements.part.value=pEst!=null?fa(pEst):'';
    if(f.elements.interestPart)f.elements.interestPart.value=pEst!=null?fa(Math.max(0,val-pEst)):'';
   }
  }
  if(nm==='part'&&f.elements.interestPart){
   try{
    const n=message||lockBank?amount:parse(f.elements.amount.value);
    const pt=f.elements.part.value?parse(f.elements.part.value):null;
    if(pt!=null)f.elements.interestPart.value=fa(Math.max(0,n-pt));
   }catch{}
  }
  if(nm==='interestPart'&&f.elements.part){
   try{
    const n=message||lockBank?amount:parse(f.elements.amount.value);
    const it=f.elements.interestPart.value?parse(f.elements.interestPart.value):null;
    if(it!=null)f.elements.part.value=fa(Math.max(0,Math.min(l.principal,n-it)));
   }catch{}
  }
  if(['amount','account','dueIndex','when','settleEarly'].includes(nm))f.elements.separate.checked=false;
  preview(false);
 };
 f.oninput=handleField;
 f.onchange=handleField;
 f.onsubmit=async ev=>{ev.preventDefault();preview(true)};
 if(!edit&&!initSettle)f.querySelector('button.primary:last-child').textContent='بررسی پرداخت';
 preview(false);
 showSelection();
}

function smsReview(item,rules,queue,count,pos=1){
 const {parsed,receipt,hint,clock,rule}=item,incoming=parsed.direction>0;
 const suggested=Messages.accountFor(item,{...accounts},rules,all.state.accountMeta);
 const rawBody=SmsBox.rawText?.(receipt)||'';
 const autoNote=rawBody?Messages.extractParty(rawBody):'';
 const catRule=rawBody?Finance.matchSmsRule(all.state,rawBody,incoming?'income':'expense'):null;

 const choices=Object.keys(accounts).length>1||(!suggested&&hint)?{'':'انتخاب کنید',...accounts}:accounts;
 show('بررسی '+(incoming?'واریز':'برداشت'),'<form id="messageForm" class="smsReview">'+
 '<div class="smsHero '+(incoming?'credit':'debit')+'"><strong id="smsAmount"></strong>'+
 '<small>'+[count>1?'پیامک '+fa(pos)+' از '+fa(count):'',parsed.unit?fa(parsed.value)+' '+parsed.unit:'',esc(item.label?.replaceAll('*','')),esc(hint),esc(clock)].filter(Boolean).join(' · ')+'</small>'+
 (parsed.unit?'':'<div class="smsUnitBar" role="group" aria-label="واحد عدد پیامک"><span>عدد پیامک (<bdi>'+fa(parsed.value)+'</bdi>):</span><button type="button" data-sms-unit="ریال" aria-pressed="true">ریال بانک</button><button type="button" data-sms-unit="تومان" aria-pressed="false">تومان</button></div>')+
 '</div>'+
 '<div id="smsOriginal"></div>'+
 '<input type="hidden" name="unit" value="'+esc(parsed.unit||'ریال')+'">'+
 '<div class="smsFields">'+select('account',accounts[suggested]?'حساب پیشنهادی':'حساب',choices,suggested)+dateInput('when','تاریخ تراکنش')+'</div>'+
 (parsed.inferred||parsed.received||!parsed.day?'<p class="smsWarn">'+(parsed.inferred?'سال تخمینی است':parsed.received?'تاریخ دریافت پیامک است':'تاریخ پیدا نشد')+'، تاریخ را بررسی کنید.</p>':'')+
 (rule&&blank&&!migrationSession&&!record.transfer?.sample?'<label class="checkLine" id="rememberAccount" hidden><input name="remember" type="checkbox"><span></span></label>':'')+
 '<div id="smsEffect" aria-live="polite"></div><div id="smsMatches"></div>'+
 '<div role="alert" class="neg" id="problem"></div></form>'+
 '<div class="between smsBottomBar">'+link('sms','بازگشت به صندوق','plain')+(count>1?'<button type="button" id="skipSmsNow" class="plain">بعدی (فعلاً بماند)</button>':'')+'<button type="button" id="ignoreSms" class="plain">نادیده گرفتن</button></div>');
 if($('#skipSmsNow'))$('#skipSmsNow').onclick=()=>SmsBox.next(receipt);
 const f=$('#messageForm'),matches=$('#smsMatches'),out=$('#smsEffect');
 SmsBox.preview($('#smsOriginal'),item);
 if(parsed.day)f.elements.when.value=[parsed.day.y,parsed.day.m,parsed.day.d].join('/');
 const remember=()=>f.elements.remember?.checked&&!$('#rememberAccount').hidden;
 f.onsubmit=e=>e.preventDefault();
 let draft={},busy=false,initialized=false,userPickedPurpose=false;
 f.querySelectorAll('[data-sms-unit]').forEach(ub=>ub.onclick=()=>{
  f.elements.unit.value=ub.dataset.smsUnit;
  f.querySelectorAll('[data-sms-unit]').forEach(x=>x.setAttribute('aria-pressed',String(x===ub)));
  draw();
 });
 function draw(event){
  if(f.elements.purpose){
   draft={};
   for(const name of ['purpose','category','smsNote','smsExpenseUse','other','bankFee','loan'])if(f.elements[name])draft[name]=f.elements[name].value;
  }
  if(event?.target===f.elements.account&&f.elements.remember)f.elements.remember.checked=false;
  const account=f.elements.account.value;
  if(f.elements.remember){
   const el=$('#rememberAccount');
   el.hidden=!account||rules[rule]===account;
   el.querySelector('span').textContent='دفعهٔ بعد «'+(all.state.accounts[account]||'')+'» را پیشنهاد بده';
  }
  $('#smsAmount').textContent='';out.textContent='';
  matches.innerHTML='';$('#problem').textContent='';
  const unitVal=f.elements.unit.value||'ریال';
  let amount=0,unitErr='';
  try{amount=Messages.convert(parsed,unitVal)}catch(e){unitErr=e.message}
  const flow=parsed.direction*amount;
  if(!unitErr)$('#smsAmount').innerHTML=signed(flow)+' تومان';
  const smsBal=rawBody?Messages.extractBalance(rawBody,unitVal):null;
  const when=f.elements.when.value;
  let date=null,dateErr='';
  try{date=dated(when,atNow())}catch(e){dateErr=e.message}
  const validHeader=!unitErr&&!!account&&!!date;
  const same=t=>!!date&&Book.dayNumber(t)===Book.dayNumber(date);
  const others=validHeader?Messages.candidates(all.rows,account,flow).sort((a,b)=>Number(same(b.at))-Number(same(a.at))):[];
  const namesById=Object.fromEntries(Object.entries(all.state.loans).filter(([,l])=>Book.period(l).left).map(([id,l])=>[id,esc(l.name)]));
  const otherAccounts=Object.fromEntries(Object.entries(accounts).filter(([id])=>id!==account));
  const peer=validHeader?Messages.transferPeer(item,queue,{...accounts},rules,account,amount,Book.localDay(date)):null;
  const matchedLoan=!unitErr?Object.keys(namesById).filter(id=>Book.period(all.state.loans[id]).installment===amount):[];
  const loanHint=!incoming&&item.installment&&matchedLoan.length===1?matchedLoan[0]:'';
  const pair=validHeader&&!parsed.inferred&&!parsed.received&&!peer?.peer?.parsed.inferred&&!peer?.peer?.parsed.received&&peer?.other&&!others.some(r=>same(r.at))&&
    !Messages.candidates(all.rows,peer.other,-flow).some(r=>same(r.at))?peer:null;
  const headerWarn=unitErr?'<p class="smsWarn">'+esc(unitErr)+'</p>':!account?'<p class="smsWarn">حساب را انتخاب کنید تا ثبت فعال شود.</p>':dateErr?'<p class="smsWarn">'+esc(dateErr)+'</p>':'';
  let balLine='';
  if(smsBal){
   if(account&&!unitErr){
    const afterThis=Book.cashAdd(all.state.cash[account]||0,flow);
    const prior=SmsBox.olderPendingFor?SmsBox.olderPendingFor(item,account):{count:0,flowSum:0};
    const afterWithPrior=prior.count?Book.cashAdd(afterThis,prior.flowSum):afterThis;
    let badgeHtml='';
    if(Book.cashAdd(afterThis,-smsBal.tomans)===0)badgeHtml=' <span class="pos">(هم‌خوان با بانک)</span>';
    else if(prior.count>0&&Book.cashAdd(afterWithPrior,-smsBal.tomans)===0)badgeHtml=' <span class="pos">(هم‌خوان پس از ثبت '+fa(prior.count)+' پیامک قدیمی‌ترِ این حساب در صف)</span>';
    else if(prior.count>0)badgeHtml=' <span class="attention">('+fa(prior.count)+' پیامک قدیمی‌ترِ این حساب هنوز در صف است)</span>';
    else badgeHtml=' <span class="neg">(دارای اختلاف با دفتر)</span>';
    balLine='<p class="rt">ماندهٔ اعلامی پیامک: <b>'+money(smsBal.tomans)+' تومان</b> · دفتر پس از ثبت: <b>'+money(afterThis)+' تومان</b>'+badgeHtml+'</p>';
   }else{
    balLine='<p class="rt">ماندهٔ اعلامی پیامک: <b>'+money(smsBal.tomans)+' تومان</b></p>';
   }
  }
  out.innerHTML=headerWarn+balLine+
   (catRule?'<p class="rt">دستهٔ پیشنهادی'+(catRule.builtin?' هوشمند':' بر اساس قاعده')+': <b>'+esc(catRule.category)+'</b></p>':'')+
   (pair?'':
   peer?'<p>پیامک معکوس هم‌مبلغ دارید. برای انتقال، یک‌بار ثبت کنید و پیامک دیگر را به همان ثبت وصل کنید.</p>':'')+
   (parsed.fee?'<p>کارمزد در پیام ذکر شده است. مبلغ بالا را بررسی کنید. در انتقال، سهم کارمزد را مشخص کنید.</p>':'')+
   (loanHint?'<p>مبلغ با قسط باز «'+namesById[loanHint]+'» برابر است.</p>':item.installment?'<p>اگر قسط است، وام را انتخاب کنید.</p>':'');
  const options={'':'موضوع را انتخاب کنید',[incoming?'income':'expense']:incoming?'درآمد':'هزینه'};
  if(!incoming&&Object.keys(namesById).length)options.payment='پرداخت قسط';
  if(Object.keys(otherAccounts).length)options.transfer='انتقال بین حساب‌های خودم';
  Object.assign(options,bankChoices(incoming));
  const ctx={account,amount,flow,when,receipt,rule:remember()?rule:''};
  const offers=validHeader&&incoming&&!parsed.inferred&&!parsed.fee&&!peer&&!others.some(r=>same(r.at))?rentOffer(ctx,date):[];
  const offer=offers.length===1?offers[0]:null;
  const ordinary=incoming?'income':'expense';
  const autoPurpose=!others.length&&!pair&&!offers.length?(loanHint?'payment':ordinary):'';
  if(!userPickedPurpose)draft.purpose=autoPurpose;
  const hintRent=offer?'<p class="rt">مبلغ با این سررسید برابر است. فقط در صورت اطمینان ثبت کنید.</p><button type="button" id="quickRent" class="secondary full mt">ثبت اجاره · '+offer.label+'</button>':
    offers.length>1?'<p class="rt">چند اجارهٔ هم‌مبلغ دارید. برای ثبت، دریافت اجاره و سپس ملک را انتخاب کنید.</p>':'';
  const catList=Finance.mergedCategories(all.state,ordinary);
  const cats=[...new Set([...catList.map(c=>c.name),...all.rows.filter(r=>(r.kind===ordinary||!incoming&&r.kind==='budget')&&r.category).reverse().map(r=>Finance.resolveCategory(all.state,ordinary,r.category))])].slice(0,80);
  const knownTags=Finance.allTags(all.rows,10);
  const chipLabels={expense:'هزینه',income:'درآمد',transfer:'انتقال',payment:'قسط',loan:'وام جدید',rent:'اجاره',deposit:'ودیعه',refund:'بازگشت ودیعه',repair:'هزینهٔ ملک',payPartner:'سهم شریک',recoverCost:'طلب شریک',buy:'خرید ارز',sell:'فروش ارز',settle:'تسویه ارز'};
  const chipOrder=['expense','income','transfer','payment','loan','rent','deposit','refund','repair','payPartner','recoverCost','buy','sell','settle'].filter(k=>options[k]);
  const extraKeys=Object.keys(options).filter(k=>k&&!chipOrder.includes(k));
  const shortcuts=[...chipOrder,...extraKeys].map(k=>'<button type="button" data-purpose="'+k+'">'+I(art(k),18)+esc(chipLabels[k]||options[k])+'</button>').join('');
  const create=hintRent+'<h3 class="smsNew">انتخاب موضوع ثبت</h3><div class="smsKindGrid" role="group" aria-label="انتخاب موضوع ثبت">'+shortcuts+'</div>'+
   select('purpose','همهٔ موضوع‌ها',{'':'انتخاب از فهرست…',...Object.fromEntries(Object.entries(options).filter(([k])=>k))})+
   '<div id="smsCategory" hidden>'+
    '<div class="catGroup"><span class="fieldLabel">دسته‌بندی</span>'+
    (catList.length?'<div class="catChipBar">'+catList.map(c=>'<button type="button" class="catChip" data-sms-cat="'+esc(c.name)+'" aria-pressed="false" style="--cc:'+esc(c.color)+'">'+I(icons[c.icon]?c.icon:'more',15)+'<span>'+esc(c.name)+'</span></button>').join('')+'<button type="button" class="plain" data-do="categories:'+ordinary+'">+ مدیریت دسته‌ها</button></div>':'')+
    '<label>نام دسته (انتخاب از بالا یا نوشتن)<input name="category" list="smsCats" maxlength="40" autocomplete="off" placeholder="مثلاً سوپرمارکت و میوه"><datalist id="smsCats">'+cats.map(x=>'<option>'+esc(x)+'</option>').join('')+'</datalist></label></div>'+
    (autoNote?'<label class="checkLine" id="rememberCatBox" hidden><input type="checkbox" name="rememberCat"><span></span></label>':'')+
    (!incoming?'<div class="expenseUseToggle" role="radiogroup" aria-label="نوع هزینه"><input type="hidden" name="smsExpenseUse" value="current"><button type="button" data-sms-use="current" aria-pressed="true">هزینهٔ جاری</button><button type="button" data-sms-use="durable" aria-pressed="false">خرید بادوام</button></div>':'')+
   '</div>'+
   (options.transfer?'<div id="smsTransfer" hidden>'+select('other',incoming?'از حساب':'به حساب',{'':'انتخاب کنید',...otherAccounts},pair?.other)+
    (pair?'<div id="pairCheck"><div id="smsSecond"></div><label class="checkLine"><input type="checkbox" name="pair">پیامک دوم ساعت '+esc(pair.peer.clock)+' هم مربوط به همین انتقال است.</label></div>':'')+number('bankFee',incoming?'کارمزد اضافی از حساب مبدأ (تومان)':'کارمزد داخل مبلغ برداشت (تومان)')+'</div>':'')+
   (options.payment?'<div id="smsLoan" hidden>'+select('loan',loanHint?'وام پیشنهادی':'وام',{'':'انتخاب کنید',...namesById},loanHint||'')+'</div>':'')+
   '<div id="smsNoteBox" class="mt"><label>توضیحات یا #برچسب (اختیاری)<input type="text" name="smsNote" maxlength="72" autocomplete="off" placeholder="مثلاً خرید میوه، شارژ ساختمان یا #سفر"></label>'+
    (knownTags.length?'<div class="tagChips">'+knownTags.map(t=>'<button type="button" class="tagChip" data-sms-tag="'+esc(t)+'">#'+esc(t)+'</button>').join('')+'</div>':'')+'</div>'+
   '<div class="smsFoot" hidden><div id="transferEffect" aria-live="polite"></div><div class="smsActions">'+
   (count>1?'<button type="button" class="primary full" id="smsNext" hidden>ثبت و پیامک بعدی</button><button type="button" class="secondary full" id="smsSave" disabled>ثبت و نمایش رسید</button>':
   '<button type="button" class="primary full" id="smsSave" disabled>ادامه</button>')+'</div></div>';
  const linked=r=>r.account===account?r.receipt:r.inReceipt;
  const list=rows=>rows.map(r=>{
   const ch=all.state.cheques?.[r.cheque||r.linkedCheque];
   const text=describe(r)+(ch?' · چک '+esc(ch.note||''):'')+(r.diff.rentParts?' · ماه '+r.diff.rentParts.map(x=>fa(x.index+1)).join('، '):'')+' · '+fd(r.at,{year:'numeric',month:'short',day:'numeric'});
   return linked(r)?'<div class="matched rt">'+text+' · دارای پیامک</div>':'<button class="choice" type="button" data-match="'+r.id+'">'+text+'<span>اتصال به ثبت</span></button>';
  }).join('');
  const current=others.filter(r=>same(r.at)),past=others.filter(r=>!same(r.at));
  const offerPair=pair?'<section class="smsPair"><b>انتقال احتمالی بین حساب‌های شما</b>'+
   row('از',accounts[incoming?pair.other:account])+row('به',accounts[incoming?account:pair.other])+
   '<small>دو پیامک · '+esc(pair.peer.clock)+' و '+esc(clock)+' · بدون کارمزد</small>'+
   '<button type="button" class="primary full" id="quickPair">تأیید انتقال و اتصال هر دو پیامک</button>'+
   '<button type="button" class="plain full" id="checkPair">بررسی جزئیات انتقال</button></section>':'';
  matches.innerHTML=(current.length?'<section class="smsPrior"><b>ثبت هم‌مبلغ در همین روز</b><p class="rt">اگر قبلاً ثبت کرده‌اید، اتصال پیامک مانده را تغییر نمی‌دهد.</p>'+list(current)+'</section>':'')+
   (past.length?'<details id="smsHistory"><summary>قبلاً ثبت کرده‌ام · سایر تاریخ‌ها</summary><p class="rt">اتصال به ثبت قبلی مانده را تغییر نمی‌دهد.</p>'+list(past)+'</details>':'')+
   '<div id="smsConfirm"></div>'+offerPair+create;
  f.elements.purpose.setAttribute('aria-label','موضوع ثبت جدید');
  for(const [name,value] of Object.entries(draft)){
   const el=f.elements[name];
   if(!el)continue;
   if(el.options){
    if(value&&[...el.options].some(o=>o.value===value))el.value=value;
    else if(!value&&!el.value)el.value='';
   }else el.value=value;
  }
  if(catRule&&f.elements.category&&!f.elements.category.value)f.elements.category.value=catRule.category;
  if(!initialized){
   initialized=true;
   if(autoNote&&f.elements.smsNote&&!f.elements.smsNote.value)f.elements.smsNote.value=autoNote;
  }
  if(pair&&$('#smsSecond'))SmsBox.preview($('#smsSecond'),pair.peer,true);
  const saveBtn=$('#smsSave'),nextBtn=$('#smsNext');
  async function commit(events,target,next=false){
   if(busy)return;
   busy=true;
   const learn=remember();
   f.inert=true;$('#ignoreSms').disabled=true;const bar=$('.smsBottomBar'),closeBtn=$('.dialogHead [data-do="close"]');if(bar)bar.inert=true;if(closeBtn)closeBtn.disabled=true;
   try{await save(events)}
   catch(e){
    busy=false;f.inert=false;
    if(f.isConnected){$('#ignoreSms').disabled=false;if(bar)bar.inert=false;if(closeBtn)closeBtn.disabled=false;$('#problem').textContent=e.message;$('#problem').scrollIntoView({block:'center'})}
    return;
   }
   if(studioLocked)return;
   if(smsBal&&SmsBox.recordBalance){
    let balDay=parsed.day;
    if(!balDay){try{balDay=Book.localDay(dated(when,atNow()))}catch{balDay=Book.localDay()}}
    await SmsBox.recordBalance(account,smsBal,balDay);
   }
   if(studioLocked)return;
   if(learn)await SmsBox.learned(item,account);
   if(studioLocked)return;
   render();
   if(!f.isConnected||!modal.open)return;
   if(next){toast('ثبت شد · پیامک بعدی');SmsBox.next()}else detail(target);
  }
  if(offer)$('#quickRent').onclick=()=>{
   try{const e={...offer.event,at:atNow()};return commit(bankBatch(e,ctx),e.id)}
   catch(err){$('#problem').textContent=err.message}
  };
  function update(){
    const purpose=f.elements.purpose.value;
    $('#smsCategory').hidden=purpose!==ordinary;
    if($('#smsNoteBox'))$('#smsNoteBox').hidden=!purpose;
    matches.querySelector('.smsFoot').hidden=!purpose;
    if(f.elements.category){
     const cv=f.elements.category.value.trim();
     matches.querySelectorAll('[data-sms-cat]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.smsCat===cv)));
     const rc=$('#rememberCatBox');
     if(rc&&autoNote){
      const existing=Object.values(all.state.smsRules||{}).some(r=>r&&r.active!==false&&(r.direction==='any'||r.direction===ordinary)&&r.keyword===autoNote.slice(0,60)&&r.category===cv);
      rc.hidden=!cv||existing||purpose!==ordinary;
      if(!rc.hidden)rc.querySelector('span').textContent='همیشه برای «'+autoNote.slice(0,28)+'» دستهٔ «'+cv+'» پیشنهاد شود';
      else f.elements.rememberCat.checked=false;
     }
    }
    if(f.elements.smsExpenseUse){
     const useVal=f.elements.smsExpenseUse.value||'current';
     matches.querySelectorAll('[data-sms-use]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.smsUse===useVal)));
    }
    if(purpose!=='transfer')$('#transferEffect').replaceChildren();
    for(const b of matches.querySelectorAll('[data-purpose]'))b.setAttribute('aria-pressed',String(b.dataset.purpose===purpose));
    if(pair)matches.querySelector('.smsPair').hidden=!!purpose;
    if(offer){$('#quickRent').hidden=!!purpose;$('#quickRent').previousElementSibling.hidden=!!purpose}
    if($('#smsLoan'))$('#smsLoan').hidden=purpose!=='payment';
    if($('#smsTransfer'))$('#smsTransfer').hidden=purpose!=='transfer';
    if($('#pairCheck')){
     $('#pairCheck').hidden=purpose!=='transfer'||f.elements.other.value!==pair.other||!!f.elements.bankFee.value;
     if($('#pairCheck').hidden){
      f.elements.pair.checked=false;
      $('#smsSecond [aria-expanded="true"]')?.click();
     }
    }
    saveBtn.disabled=!validHeader||!purpose||purpose==='transfer'&&!f.elements.other.value||purpose==='payment'&&!f.elements.loan.value;
    if(purpose==='transfer'){
     const effect=$('#transferEffect');
     effect.innerHTML='';
     if(f.elements.other.value)try{
      const {from,to,fee,net,debit}=transfer();
      effect.innerHTML=row('از '+accounts[from],signed(-debit))+row('به '+accounts[to],signed(net))+row('کارمزد (تومان)',money(fee));
     }catch(e){saveBtn.disabled=true;effect.textContent=e.message}
    }
    const direct=[ordinary,'transfer'].includes(purpose);
    const label=!purpose?'ادامه':purpose==='transfer'?(f.elements.pair?.checked?'ثبت انتقال و اتصال دو پیامک':'ثبت انتقال'):(direct?(count>1?'ثبت و نمایش رسید':'ثبت '+options[purpose]):'بررسی '+options[purpose]);
    if(saveBtn.textContent!==label)saveBtn.textContent=label;
    if(nextBtn){
     nextBtn.hidden=!direct;nextBtn.disabled=saveBtn.disabled;
     nextBtn.className=direct?'primary full':'secondary full';
     saveBtn.className=direct?'secondary full':'primary full';
    }
  }
  function transfer(){
   const other=f.elements.other.value;
   if(!other||other===account)throw Error('حساب دیگر را انتخاب کنید.');
   const fee=f.elements.bankFee.value?parse(f.elements.bankFee.value):0;
   const net=incoming?amount:Book.cashAdd(amount,-fee);
   if(net<=0)throw Error('کارمزد باید کمتر از مبلغ برداشت باشد.');
   return {from:incoming?other:account,to:incoming?account:other,net,fee,debit:Book.cashAdd(net,fee)};
  }
  matches.onchange=ev=>{if(ev.target===f.elements.purpose)userPickedPurpose=true;update()};
  matches.oninput=ev=>{formatNumber(ev.target);update()};update();
  if(pair){
   $('#checkPair').onclick=()=>{userPickedPurpose=true;f.elements.purpose.value='transfer';update();$('#smsTransfer').scrollIntoView({block:'center'})};
   $('#quickPair').onclick=()=>{
    userPickedPurpose=true;f.elements.purpose.value='transfer';f.elements.other.value=pair.other;f.elements.bankFee.value='';
    f.elements.pair.checked=true;update();submitSms(false);
   };
  }
  matches.onclick=event=>{
   const catBtn=event.target.closest('[data-sms-cat]');
   if(catBtn){f.elements.category.value=catBtn.dataset.smsCat;update();return}
   const tagBtn=event.target.closest('[data-sms-tag]');
   if(tagBtn){
    const n=f.elements.smsNote,tag='#'+tagBtn.dataset.smsTag;
    if(n&&!n.value.includes(tag))n.value=(n.value.trim()+' '+tag).trim().slice(0,72);
    return;
   }
   const useBtn=event.target.closest('[data-sms-use]');
   if(useBtn&&f.elements.smsExpenseUse){
    f.elements.smsExpenseUse.value=useBtn.dataset.smsUse;
    update();return;
   }
   const btn=event.target.closest('[data-purpose]');
   if(btn){
    userPickedPurpose=true;
    f.elements.purpose.value=btn.dataset.purpose;
    update();return;
   }
   const b=event.target.closest('[data-match]');if(!b)return;
   const target=b.dataset.match,r=others.find(x=>x.id===target);
   if(!r||linked(r))return;
   const attach=()=>commit([...record.events,{kind:'smsLink',id:crypto.randomUUID(),at:atNow(),account,flow,target,receipt}],target);
   if(same(r.at)&&parsed.day&&!parsed.inferred&&!parsed.received&&dayKey(parsed.day)===dayKey(Book.localDay(date)))return attach();
   const box=$('#smsConfirm');
   box.innerHTML='<div class="smsWarn"><b>'+(same(r.at)?'تاریخ پیامک را بررسی کنید':'تاریخ‌ها متفاوت‌اند')+'</b>'+
     (parsed.day&&dayKey(parsed.day)!==dayKey(Book.localDay(date))?row('پیامک',stamp(parsed.day)):'')+row('تاریخ انتخابی',esc(when))+row('ثبت قبلی',fd(r.at,{year:'numeric',month:'short',day:'numeric'}))+
     '<p>'+describe(r)+' · '+accounts[account]+'</p><p>پیامک از صف خارج می‌شود و موجودی تغییر نمی‌کند.</p>'+
     '<button type="button" class="secondary full">تأیید اتصال به ثبت قبلی</button><button type="button" class="plain full">لغو</button></div>';
   box.querySelector('.secondary').onclick=attach;
   box.querySelector('.plain').onclick=()=>box.replaceChildren();
   box.scrollIntoView({block:'center'});
  };
  function dayKey(d){return d.y*10000+d.m*100+d.d}
  saveBtn.onclick=()=>submitSms(false);
  if(nextBtn)nextBtn.onclick=()=>submitSms(true);
  function submitSms(next){
   if(saveBtn.disabled||busy)return;
   const kind=f.elements.purpose.value;
   const customNote=(f.elements.smsNote?.value||'').trim();
   ctx.rule=remember()?rule:'';
   if(customNote)ctx.note=customNote;
   if(kind==='payment')return payForm(f.elements.loan.value,ctx);
   if(!['expense','income','transfer'].includes(kind))return bankOpen(kind,ctx,kind==='rent'?offer?.event.property:'');
   try{
    const at=atNow(),entry={id:crypto.randomUUID(),at,effective:dated(when,at),account,kind,amount,receipt,note:customNote||(incoming?'واریز بانکی':'برداشت بانکی')};
    const batch=[entry];
    const catVal=f.elements.category?.value.trim()||'';
    if(kind===ordinary&&catVal)entry.category=catVal;
    if(kind===ordinary&&catVal&&autoNote&&f.elements.rememberCat?.checked&&!$('#rememberCatBox')?.hidden){
     batch.push({id:crypto.randomUUID(),kind:'smsRule',at,amount:0,ruleId:'sr_'+crypto.randomUUID().slice(0,8),keyword:autoNote.slice(0,60),direction:ordinary,category:catVal,account:'',active:true});
    }
    if(kind==='expense'&&f.elements.smsExpenseUse?.value==='durable')entry.expenseUse='durable';
    if(kind==='transfer'){
     const other=f.elements.other.value,{from,to,net,fee}=transfer();
     Object.assign(entry,{note:customNote||'انتقال بانکی',to,account:from,amount:net,fee});
     const together=!entry.fee&&pair&&other===pair.other&&f.elements.pair.checked;
     // Link both sides to the same transfer in one journal commit.
     if(incoming)delete entry.receipt;
     if(incoming&&together)entry.receipt=pair.peer.receipt;
     if(incoming||together)batch.push({id:crypto.randomUUID(),kind:'smsLink',at,target:entry.id,
       receipt:incoming?receipt:pair.peer.receipt,account:entry.to,flow:amount});
    }
    return commit([...record.events,...batch],entry.id,next);
   }catch(e){if($('#problem'))$('#problem').textContent=e.message}
  };
 }
 f.elements.account.onchange=draw;f.elements.unit.onchange=draw;f.elements.when.oninput=draw;draw();
}
function balanceForm(id){
 const l=all.state.loans[id],meta=all.state.loanMeta?.[id]||{},p=Book.period(l);
 const isEdit=l.principal!==null;
 show(isEdit?'تطبیق / اصلاح ماندهٔ اصل وام':'ثبت ماندهٔ اصل وام',
  '<form id="checkBalance"><p class="rt entryTip">'+esc(l.name)+' · جمع اقساط مانده '+money(p.left)+' تومان'+(isEdit?' · اصل فعلی '+money(l.principal)+' تومان':'')+'</p>'+
  number('value','ماندهٔ اصل فعلی طبق اعلام بانک (تومان)',isEdit?fa(l.principal):'')+
  '<details class="mt"><summary>تخمین از روی نرخ سود سالانه بانک</summary>'+
   '<div class="fieldPair mt"><label>نرخ سود سالانه (٪)<input name="estRate" dir="ltr" inputmode="decimal" maxlength="6" placeholder="مثلاً 23" value="'+(meta.rateBps?String(meta.rateBps/100):'')+'"></label><button type="button" id="estPrincipalBtn" class="secondary">محاسبهٔ تخمینی</button></div>'+
  '</details>'+
  '<p class="rt mt">تغییر ماندهٔ اصل به‌عنوان تطبیق ترازنامه ثبت می‌شود تا موجودی حساب‌ها و هزینهٔ ماه تغییر نکنند.</p>'+
  '<div role="alert" id="problem" class="neg"></div><button class="primary full mt">'+(isEdit?'ثبت تطبیق مانده':'ثبت مانده')+'</button></form>');
 const f=$('#checkBalance');
 Finance.attachAmountHelper(f.elements.value,f);
 if($('#estPrincipalBtn'))$('#estPrincipalBtn').onclick=()=>{
  try{
   const openN=l.schedule.filter(d=>d.paid<d.amount).length;
   const rRaw=Finance.normInput(f.elements.estRate.value||'');
   const rateVal=rRaw?Number(rRaw):0;
   if(!Number.isFinite(rateVal)||rateVal<0||rateVal>1000)throw Error('نرخ سود معتبر نیست.');
   const res=Finance.calcLoanAmortization(l.monthly,openN,Math.round(rateVal*100));
   f.elements.value.value=fa(Math.min(p.left,res.pv));
   f.elements.value.dispatchEvent(new Event('input',{bubbles:true}));
  }catch(e){$('#problem').textContent=e.message}
 };
 f.oninput=ev=>{formatNumber(ev.target);$('#problem').textContent=''};
 f.onsubmit=async ev=>{
  ev.preventDefault();
  try{
   const amount=parse(f.elements.namedItem('value').value);
   await save([...record.events,{kind:'balanceCheck',at:atNow(),id:crypto.randomUUID(),loan:id,amount,paidAtCheck:l.paid}]);
  }catch(e){if($('#problem'))$('#problem').textContent=e.message;return}
  render();loanDetails(id);toast('ماندهٔ اصل وام تطبیق داده شد.');
 };
}
