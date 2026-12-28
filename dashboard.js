'use strict';
// Presentation only. Every balance and due amount comes from the active book.
Object.assign(icons,{
 more243:'M12 5h.01M12 12h.01M12 19h.01M13 5a1 1 0 1 1-2 0 1 1 0 1 1 2 0M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0M13 19a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 bell243:'M5 10a7 7 0 0 1 14 0v5l2 3H3l2-3zM10 21h4',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
 faceid:'M4 8V6q0-2 2-2h2M16 4h2q2 0 2 2v2M20 16v2q0 2-2 2h-2M8 20H6q-2 0-2-2v-2M9 9v2M15 9v2M12 9v4h-1M9 15q3 3 6 0',
 restore:'M3 16v4h18v-4M12 3v12m-5-5 5 5 5-5',
 import:'M14 3H4v18h10M21 12H9m5-5-5 5 5 5',
 device:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2M11 18h2',
 spark:'M10 3c1 6 2 8 8 9-6 1-7 3-8 9-1-6-2-8-8-9 6-1 7-3 8-9ZM19 2v6m-3-3h6',
 calendar:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 15h2m4 0h2',
 transfer:'M2 8h19l-4-4M22 16H3l4 4',
 loan:'M2 9l10-6 10 6H2ZM5 12v6m7-6v6m7-6v6M3 21h18',
 rent:'M3 12l9-8 9 8M6 10v10h12V10m-8 10v-6h4v6',
 buy:'M5 6h14v14H5zM9 10V5a3 3 0 0 1 6 0v5M9 15h6m-3-3v6',
 sell:'M5 6h14v14H5zM9 10V5a3 3 0 0 1 6 0v5M9 15h6',
 rate:'M3 4v16h18M6 15l5-6 4 3 6-8m-5 0h5v5',
 sms:'M3 4h18v13H9l-6 4ZM7 9h10M7 13h5',
 budget:'M10 3a9 9 0 1 0 11 11H10ZM14 2v8h8a9 9 0 0 0-8-8Z',
 backup:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5m0-9v.5'
});
function walletArt(){
 return `<svg class="walletArt" viewBox="0 0 380 234" aria-hidden="true">
 <defs>
 <linearGradient id="purse" x2=".95" y2=".85"><stop stop-color="#96b9ff"/><stop offset=".37" stop-color="#587eff"/><stop offset="1" stop-color="#2841c4"/></linearGradient>
 <linearGradient id="aqua" x2=".15" y2="1"><stop stop-color="#afffee"/><stop offset="1" stop-color="#19bdaf"/></linearGradient>
 <linearGradient id="gold" x2=".9" y2=".8"><stop stop-color="#fff5c3"/><stop offset=".5" stop-color="#ffc958"/><stop offset="1" stop-color="#fca328"/></linearGradient>
 <g id="token"><circle cx="3" cy="3" r="25" fill="#d77a20"/><circle r="25" fill="url(#gold)" stroke="#ffe597" stroke-width="2"/><circle r="19" fill="none" stroke="#dc8821" stroke-width="2"/><path d="M-10 5v6h5V1zm8-6v12h5V-5zm8-6v18h5v-22z" fill="#915214"/></g>
 </defs>
 <g fill="none" stroke="#9faafa" opacity=".22" transform="rotate(-14 190 117)"><ellipse cx="190" cy="117" rx="177" ry="76"/><ellipse cx="190" cy="117" rx="153" ry="101"/></g>
 <ellipse cx="196" cy="206" rx="110" ry="12" fill="#071642" opacity=".48"/>
 <g transform="rotate(-6 187 119)">
 <rect x="95" y="58" width="188" height="135" rx="21" fill="#132582" stroke="#96adff" stroke-width="3"/>
 <g transform="rotate(-16 170 100)"><rect x="119" y="34" width="134" height="96" rx="11" fill="url(#aqua)" stroke="#c3fff4" stroke-width="2"/><path d="M131 55h40m-40 8h20" stroke="#098781" stroke-width="4" stroke-linecap="round"/><circle cx="230" cy="55" r="10" fill="#fff" opacity=".68"/></g>
 <g transform="rotate(13 208 101)"><rect x="132" y="48" width="145" height="88" rx="11" fill="#edf1ff"/><path d="M132 64h145v13H132z" fill="#8294dc"/><rect x="245" y="82" width="19" height="12" rx="3" fill="url(#gold)"/></g>
 <path d="M95 77q0 16 21 16h157q19 0 19 20v72q0 20-20 20H115q-20 0-20-20Z" fill="url(#purse)" stroke="#a2bcff" stroke-width="2"/>
 <path d="M106 100v82q0 11 12 11h150q12 0 12-10v-67q0-11-12-11H119q-8 0-13-5Z" fill="none" stroke="#dbe3ff" stroke-dasharray="4 5" opacity=".65"/>
 <path d="M125 164v9h9v-16zm14-14v23h9v-30zm14-14v37h9v-44z" fill="white"/><path d="M126 145l16-12" stroke="#85ffed" stroke-width="5" stroke-linecap="round"/>
 <rect x="232" y="129" width="67" height="41" rx="14" fill="#1e328e"/><rect x="232" y="125" width="67" height="41" rx="14" fill="#263eae" stroke="#8cafff" stroke-width="2"/><circle cx="252" cy="145" r="8" fill="url(#gold)"/>
 </g>
 <use href="#token" transform="translate(82 163) rotate(-17) scale(1.13)"/><use href="#token" transform="translate(295 55) rotate(17) scale(.77)"/>
 <path d="M64 54v22M53 65h22m233 101v14m-7-7h14" stroke="#8ef8ee" stroke-width="4" stroke-linecap="round"/><circle cx="330" cy="109" r="4" fill="#ffd288"/><circle cx="97" cy="35" r="4" fill="#b9c9ff"/>
 </svg>`;
}
function startScreen(){
 const secure=vault.secured();
 const entry=(id,i,label)=>link(id,'<span class="right">'+badge(i)+label+'</span>'+I('next',18),'block between');
 return '<section class="welcome panel"><div class="artBoard">'+walletArt()+'<span dir="ltr">Sarmaye PLUS · 24.3</span></div>'+
 '<div class="welcomeText"><h2>'+(secure?'اولین ثبت را انتخاب کنید':'به سرمایه پلاس خوش آمدید')+'</h2>'+
 (secure?'<p class="rt">با هر کدام که می‌خواهید شروع کنید.</p>'+entry('form:newAccount','finance','حساب جدید')+entry('form:newPlace','property','ملک جدید')+entry('form:fxStart','exchange','موجودی ارز'):
 '<p class="rt">حساب‌ها، ارز و املاک را یک‌جا مدیریت کنید. اطلاعات دفتر با رمز روی همین دستگاه می‌ماند.</p>'+link('security',I('lock',20)+'ساخت دفتر رمزدار','primary full')+link('switch',I('eye',20)+'مشاهدهٔ دفتر نمونه','secondary full'))+
 '<div class="welcomeLinks">'+entry('backups','restore','بازیابی پشتیبان')+entry('intake','import','ورود از برنامه‌های قبلی')+(secure?entry('switch','eye','مشاهدهٔ دفتر نمونه'):'')+'</div></div></section>';
}
// Device preferences contain only allow-listed action IDs, never book data.
const shortcutLabels={loans:'وام و اقساط',payment:'ثبت قسط',finance:'حساب‌ها',cheques:'چک‌های اجاره',report:'کارنامه مالی',liquidity:'نقدینگی',deals:'معاملات باز',expense:'هزینه',income:'درآمد',transfer:'ثبت انتقال',sms:'پیامک',budget:'بودجه',buy:'خرید ارز',sell:'فروش ارز',rate:'نرخ ارز',rent:'اجاره',repair:'هزینهٔ ملک',add:'سایر',newAccount:'حساب جدید',newPlace:'ملک جدید',fxStart:'موجودی ارز'};
const homeOptions=['expense','income','transfer','sms','budget','buy','sell','rent','repair','add','loans','payment','finance','cheques','report','liquidity','deals'];
const shortcutKey='plus.home.shortcuts.1';
function chosenShortcuts(){
 try{
  const keys=JSON.parse(localStorage.getItem(shortcutKey));
  if(Array.isArray(keys)&&keys.length===4&&new Set(keys).size===4&&keys.every(k=>homeOptions.includes(k)))return keys;
 }catch{}
 return null;
}
function shortcutSettings(){
 const defaults=homeOptions.slice(0,4),selected=chosenShortcuts()||defaults;
 const options=Object.fromEntries(homeOptions.map(k=>[k,shortcutLabels[k]]));
 show('میان‌برهای خانه','<p class="rt">چهار میان‌بر را به ترتیب از راست انتخاب کنید. تنظیم برای این دستگاه است. بدون حساب دوم، «حساب جدید» جای ثبت انتقال را می‌گیرد.</p>'+
  '<form id="homeChoices">'+selected.map((k,i)=>select('slot'+i,'جایگاه '+fa(i+1),options,k)).join('')+
  '<p class="neg" role="alert"></p><div class="actions"><button type="submit" class="primary">ذخیرهٔ ترتیب</button><button type="button" class="secondary" id="defaultChoices">بازگشت به پیش‌فرض</button></div></form>');
 const f=$('#homeChoices');
 function saveChoices(keys){
  try{if(keys)localStorage.setItem(shortcutKey,JSON.stringify(keys));else localStorage.removeItem(shortcutKey)}
  catch{f.querySelector('[role=alert]').textContent='ذخیرهٔ تنظیم روی این دستگاه ممکن نیست.';return}
  modal.close();render();$('#view [data-do=shortcutSettings]')?.focus();toast('میان‌برها به‌روز شدند.');
 }
 $('#defaultChoices').onclick=()=>saveChoices(null);
 f.onsubmit=e=>{
  e.preventDefault();
  const keys=[...f.querySelectorAll('select')].map(el=>el.value);
  if(new Set(keys).size!==4){f.querySelector('[role=alert]').textContent='برای هر جایگاه یک گزینهٔ متفاوت انتخاب کنید.';return}
  saveChoices(keys);
 };
}
function quickButtons(keys){
 const custom={loans:['page:loans','loan'],payment:['pickLoan','calendar'],finance:['page:finance','finance'],cheques:['chequesView','list'],report:['report','chart'],liquidity:['liquidity','rate'],deals:['openDeals','exchange']};
 const tones={loans:'amber',payment:'amber',expense:'rose',income:'teal',buy:'purple',sell:'purple',rent:'amber',repair:'amber',budget:'teal',sms:'neutral',add:'neutral'};
 return '<div class="shortcuts" style="--shorts:'+keys.length+'">'+keys.map(k=>link(custom[k]?.[0]||(['budget','sms','add'].includes(k)?k:'form:'+k),badge(custom[k]?.[1]||art(k),tones[k]||'')+'<span>'+(shortcutLabels[k]||types[k])+'</span>','shortcut')).join('')+'</div>';
}
function attentionItems(){
 if(hidden)return [];
 const items=[],fx=fxCoverage();
 const deals=Object.values(all.state.orders).filter(o=>!o.delivered||o.paid!==o.total).length;
 if(!migrationSession&&device?.status()&&!device.active())
  items.push(['backups','backup','بررسی پشتیبان پوشه']);
 if(fx.missing||fx.old)items.push(['page:exchange','rate',[
  fx.missing?fa(fx.missing)+' ارز بدون نرخ دفتر':'',fx.old?fa(fx.old)+' ارز با نرخ قبلی':''
 ].filter(Boolean).join(' · ')]);
 if(deals)items.push(['openDeals','exchange',fa(deals)+' معامله در انتظار تحویل یا تسویه']);
 return items;
}
function upcoming(){
 const now=Book.localDay(),curM=now.y*12+now.m-1,dateKey=d=>d.y*10000+d.m*100+d.d,lines=[];
 for(const rent of [false,true]){
  const source=rent?all.state.leases:all.state.loans;
  for(const [id,contract] of Object.entries(source)){
   const p=Book.period(contract,now);
   if(!p.next)continue;
   const d=dateKey(p.next),over=d<dateKey(now);
   const name=hidden?'••••':rent?places[id]:esc(contract.name);
   lines.push({d,html:link('form:'+(rent?'rent:':'payment:')+id,
    badge(rent?'rent':'loan',rent?'teal':'')+'<span class="dueName">'+(rent?'اجارهٔ ':'قسط ')+name+
    '<small class="captionLine '+(over?'neg':'')+'">'+(over?'معوق · ':d===dateKey(now)?'امروز · ':'')+stamp(p.next)+'</small></span>'+
    '<span class="dueAmount">'+money(p.installment)+' تومان<small class="captionLine">'+(rent?'ثبت دریافت':'ثبت قسط')+'</small></span>'+I('next',16),'dueRow')});
  }
 }
 for(const r of Object.values(all.state.recurring||{})){
  if(r.active===false||all.state.recurringDone?.[r.id]?.[curM])continue;
  const due={y:now.y,m:now.m,d:Math.min(r.day,Book.days(now.y,now.m))};
  const d=dateKey(due),over=d<dateKey(now);
  if(d>dateKey(now)+10)continue;
  lines.push({d,html:link('recurring:'+r.id,
   badge(r.direction==='income'?'income':'expense',r.direction==='income'?'teal':'rose')+'<span class="dueName">'+(hidden?'تراکنش تکراری':esc(r.name))+
   '<small class="captionLine '+(over?'neg':'')+'">'+(over?'معوق · ':d===dateKey(now)?'امروز · ':'')+stamp(due)+'</small></span>'+
   '<span class="dueAmount">'+money(r.amount)+' تومان<small class="captionLine">تکراری</small></span>'+I('next',16),'dueRow')});
 }
 for(const ch of Object.values(all.state.cheques||{})){
  if(ch.purpose!=='rent'||!['pending','bounced'].includes(ch.status))continue;
  const cd=Book.localDay(ch.due),d=dateKey(cd),over=ch.status==='bounced'||d<dateKey(now);
  if(ch.status!=='bounced'&&Book.dayNumber(ch.due)>Book.dayNumber(Date.now())+7)continue;
  lines.push({d,cheque:true,bounced:ch.status==='bounced',html:link('clearCheque:'+ch.id,
   badge('rent',over?'rose':'amber')+'<span class="dueName">'+(ch.status==='bounced'?'چک برگشتی · ':'چک اجاره · ')+(hidden?'••••':places[ch.property]||'ملک')+
   '<small class="captionLine '+(over?'neg':'')+'">'+(ch.status==='bounced'?'برگشتی · ':d<dateKey(now)?'معوق · ':d===dateKey(now)?'امروز · ':'')+stamp(cd)+'</small></span>'+
   '<span class="dueAmount">'+money(ch.amount)+' تومان<small class="captionLine">ثبت وصول</small></span>'+I('next',16),'dueRow')});
 }
 lines.sort((a,b)=>a.d-b.d);
 const priority=lines.filter(x=>x.bounced||x.d<=dateKey(now)||x.cheque).slice(0,3);
 for(const x of priority)lines.splice(lines.indexOf(x),1);
 const extras=attentionItems().slice(0,3-priority.length);
 const more=priority.length>0&&extras.length>0;
 const first=!priority.length&&!extras.length?'':'<section class="panel dues dueFocus" aria-label="نیازمند توجه">'+
  '<div class="attentionHead243"><h2>نیازمند توجه</h2>'+
   (more?'<button type="button" class="plain" data-do="expandAttention" aria-controls="followUp243" aria-expanded="false">'+fa(extras.length)+' مورد دیگر '+I('next',16)+'</button>':'')+
   link('notifications',I('bell243',20),'plain','همهٔ اعلان‌ها')+'</div>'+
  priority.map(x=>x.html).join('')+(more?'<div id="followUp243" hidden>'+menuLinks(extras)+'</div>':menuLinks(extras))+'</section>';
 const rest=!lines.length?'':'<section class="panel dues"><div class="between"><h2>'+(first?'سایر سررسیدها':'سررسیدها')+'</h2></div>'+lines.slice(0,2).map(x=>x.html).join('')+
 (lines.length>2?'<details><summary>'+fa(lines.length-2)+' سررسید دیگر</summary>'+lines.slice(2).map(x=>x.html).join('')+'</details>':'')+'</section>';
 return {first,rest};
}
function overview(){
 if(blank&&!all.rows.length)return startScreen();
 const s=all.state;
 const bank=Object.keys(accounts).filter(a=>!s.archivedAccounts?.[a]&&!s.mergedAccounts?.[a]&&!s.investments?.[a]);
 const quick=Object.keys(accounts).length?(chosenShortcuts()||homeOptions.slice(0,4)).map(k=>k==='transfer'&&bank.length<2?'newAccount':k):['newAccount','newPlace','fxStart','add'];
 const due=upcoming(),performance=homePerformance();
 return '<div class="dailyHome"><div class="column">'+hero(bank,performance)+quickButtons(quick)+'<div id="smsBanner"></div>'+due.first+Transactions.recent()+
   '</div><div class="column">'+due.rest+monthPulseCard()+allocation()+periodReview(performance)+'</div></div>';
}
function menuGroup(title,entries){return panel(title,menuLinks(entries))}
function menuLinks(entries){
 return entries.map(([a,i,t])=>link(a,'<span class="right">'+badge(i)+t+'</span>'+I('next',18),'between block')).join('');
}
function reportPage(){
 const trial=!!migrationSession,saved=!!record.transfer;
 const reports=[['report','chart','کارنامه مالی'],['tagsReport','list','برچسب‌ها و رویدادها'],['liquidity','rate','برنامهٔ نقدینگی'],['ai','spark','Sarmaye AI · تحلیل هوشمند'],['csvExport:unified','import','خروجی اکسل (CSV)']];
 if(trial||saved)reports.push([trial?'migrationReport':'plusReport','import','گزارش انتقال']);
 return menuGroup('گزارش‌ها و خروجی',reports)+menuGroup('تاریخچهٔ تغییرات دفتر',[['list:home','search','سوابق و جست‌وجو'],['rateHistory','rate','تاریخچهٔ نرخ ارز در تابلوی بازار'],['undoList','history','سوابق برگشت']])+menuGroup('گزارش‌های تخصصی',[['fxReport','exchange','تحلیل صرافی'],['propReport','property','بازده و ودیعهٔ املاک']]);
}
function budgetsPage(){
 const manage=[['budget','budget','بودجه'],['categories','list','مدیریت دسته‌بندی‌ها'],['recurring','history','تراکنش‌های تکراری'],['notifications','calendar','مرکز اعلان‌ها']];
 return monthPulseCard()+menuGroup('بودجه و برنامه‌ریزی',manage);
}
// Device-only display preference. Never write a nickname to the financial journal.
function aliasKey(slot=key,transfer=record.transfer){return 'plus.bookAlias.1.'+slot+'.'+(transfer?.id||'local')}
function savedAlias(slot,transfer){
 if(hidden||migrationSession||transfer?.sample||Sections.covered)return '';
 try{return (localStorage.getItem(aliasKey(slot,transfer))||'').trim().slice(0,24)}catch{return ''}
}
function bookAlias(){
 if(hidden||migrationSession||!blank||record.transfer?.sample||Sections.covered)return '';
 return savedAlias(key,record.transfer)
}
function nameBook(){
 if(migrationSession||!blank||record.transfer?.sample)return;
 if(hidden)return toast('ابتدا نمایش اطلاعات را فعال کنید.');
 const slot=aliasKey();
 show('نام نمایشی دفتر','<form id="nameBook242"><label>نام روی این دستگاه<input name="alias" maxlength="24" autocomplete="off" placeholder="'+bookLabel()+'" value="'+esc(bookAlias())+'"></label>'+
  '<p class="rt">این نام فقط در تنظیمات محلی مرورگر، خارج از دفتر رمزدار، می‌ماند. از اطلاعات حساس استفاده نکنید. برای بازگشت به نام پیش‌فرض، کادر را خالی بگذارید.</p>'+
  '<p role="alert" class="neg"></p><button class="primary full" type="submit">ذخیرهٔ نام</button></form>');
 $('#nameBook242').onsubmit=e=>{
  e.preventDefault();
  if(studioLocked||slot!==aliasKey())return;
  const value=e.target.elements.alias.value.trim().slice(0,24);
  try{if(value)localStorage.setItem(slot,value);else localStorage.removeItem(slot)}
  catch{e.target.querySelector('[role=alert]').textContent='مرورگر اجازهٔ ذخیرهٔ نام را نداد.';return}
  modal.close();render();$('#view [data-do=nameBook]')?.focus({preventScroll:true});toast('نام نمایشی دفتر به‌روز شد.');
 };
}
function morePage(){
 const trial=!!migrationSession,saved=!!record.transfer;
 const files=[['balAudit','check','تطبیق مانده با بانک'],['stmtImport','import','ورود گروهی صورت‌حساب (JSON)']];
 const tools=[['offline','device','نصب و کار آفلاین'],['news','spark','تازه‌های نسخهٔ ۲۴٫۳']];
 const previousName=saved&&!trial&&usePersonal()?savedAlias('studio.practice.2',null):'';
 const books=trial?[['leaveMigration','reset','بازگشت به دفتر قبلی']]:saved?[['leavePlus','reset','بازگشت به دفتر قبلی'+(previousName?' · '+esc(previousName):'')]]:
 [['switch','exchange',blank?'مشاهدهٔ دفتر نمونه':'بازگشت به دفتر شخصی'],...(!blank?[['reset','reset','بازنشانی دفتر نمونه']]:[])];
 if(!trial&&blank&&!record.transfer?.sample)books.unshift(['nameBook','settings','نام نمایشی دفتر']);
 const storage=[['backups','backup','پشتیبان و بازیابی'],['cloudBackup','restore','پشتیبان ابری (GitHub / Firebase)'],['security','lock','قفل و ورود سریع']];
 if(!saved)files.push(['intake','import','بررسی فایل‌های قبلی']);
 if(!saved&&!trial)tools.push(['about','info','دربارهٔ سرمایه پلاس']);
 const curTheme=typeof getTheme==='function'?getTheme():'auto';
 const themeCard='<section class="panel"><h2>پوسته و نمایش</h2><div class="themeRow" role="group" aria-label="انتخاب پوسته">'+
  [['auto','خودکار'],['light','روشن'],['dark','تیره']].map(([m,t])=>'<button type="button" data-do="theme:'+m+'" aria-pressed="'+(curTheme===m)+'">'+t+'</button>').join('')+'</div>'+(!trial?menuLinks([['privacy','hidden','حریم خصوصی'],['shortcutSettings','home','میان‌برهای خانه'],['editAppName','info','نام نمایشی برنامه']]):'')+'</section>';
 return '<div class="menuGroups">'+(!trial&&!saved?savedLinks():'')+
 (!trial?menuGroup('امنیت و پشتیبان',storage):'')+((trial||saved)?menuGroup('انتقال دفتر',[[trial?'migrationReport':'plusReport','import','گزارش انتقال']]):'')+
 menuGroup(trial?'دفتر موقت':bookLabel()+(bookAlias()?' · '+esc(bookAlias()):''),books)+(!trial?menuGroup('مدیریت اطلاعات',files):'')+
 themeCard+(!trial?menuGroup('دربارهٔ برنامه',tools):'')+'</div>'+
 '<p class="rt menuNote">'+(trial?'با خروج یا رفتن به پس‌زمینه، پیش‌نمایش ذخیره‌نشده پاک می‌شود.':saved?'این دفتر با بازگشت حفظ می‌شود. برای ورود دوباره به «تنظیمات» بروید.':blank?'سرمایه پلاس ۲۴٫۳ · داده‌ها روی همین دستگاه‌اند. پشتیبان را جداگانه نگه دارید.':'دفتر نمونه ۲۴٫۳ · همهٔ ارقام این دفتر آزمایشی‌اند.')+'</p>';
}
function whatsNew(){
 show('تازه‌های نسخهٔ ۲۴٫۳',[
 ['list','تراکنش‌ها','با لمس تاریخ، بازه را انتخاب کنید. جزئیات گردش باز می‌شود و با بازگشت مرورگر، جست‌وجو و فیلترهای همان دفتر برمی‌گردند.'],
 ['loan','وام و اقساط','جزئیات تعهدات را باز کنید. اگر قسط قبلی باز بماند، پیش از تأیید به شما یادآوری می‌شود.'],
 ['rate','ارزش ارزها','وضعیت نرخ‌ها کنار ارزش دفتر مشخص است. نرخ‌ها و تاریخچه را در تابلو ببینید.'],
 ['bell243','نیازمند توجه','خانه تا سه یادآوری را نشان می‌دهد. در بخش‌ها نام حساب، ملک، وام یا ارز را جست‌وجو کنید.'],
 ['backup','ابزارهای دفتر','پشتیبان در خانه و تنظیمات در دسترس است. در صفحات داخلی از منوی سه‌نقطه استفاده کنید.']
 ].map(([i,t,s])=>'<div class="newsRow">'+badge(i)+'<div><h3>'+t+'</h3><p class="rt">'+s+'</p></div></div>').join(''));
}
