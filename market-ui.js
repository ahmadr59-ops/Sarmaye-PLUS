'use strict';
// One public board per device. Applying quotes is a separate, per-book opt-in.
const MarketBoard=(()=>{
 const root='plus.market.1.',period=30*60000;
 const read=(id,otherwise)=>{try{return JSON.parse(localStorage.getItem(root+id))??otherwise}catch{return otherwise}};
 const write=(id,x)=>{try{localStorage.setItem(root+id,JSON.stringify(x));return true}catch{return false}};
 const defaults=['USD','EUR','GOLD18','SEKE'];
 const watch=()=>{
  const saved=read('watch',defaults),list=Market.codes.filter(c=>Array.isArray(saved)&&saved.includes(c));
  return list.length?list:defaults;
 };
 const enabled=()=>read('refresh',true)===true;
 const pref=()=> 'apply.'+key+'.'+(record?.transfer?.id||'local');
 const canSave=()=>!studioLocked&&!temp&&!blocked&&!migrationSession&&blank&&!record?.transfer?.sample&&vault.secured();
 const automatic=()=>enabled()&&canSave()&&read(pref(),false)===true;
 const held=()=>Object.values(all.state.qty).some(x=>x>0);
 const visible=()=>!studioLocked&&!document.hidden&&!hidden&&!migrationSession;
 const interested=()=>visible()&&enabled()&&(page==='exchange'||automatic()&&held());
 let board=Market.merge(read('prices',{}),{}),flight,attempt=0,retry=period,alarm,owner,status='',detail='',dirty=false;
 let live={},received=0;
 const stamp=at=>fd(at,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
 const display=(c,n)=>'<bdi>'+fa(n)+'</bdi> <span class="quoteUnit">'+(Market.dollar(c)?'دلار':'تومان')+'</span>';
 function tile(code){
  const q=board[code],current=q&&Market.today(q.at,Date.now());
  const time=q?(q.conflict?'اختلاف منابع · ':current?'':'قدیمی · ')+stamp(q.at):'بدون نرخ';
  const label=Market.labels[code]+(code==='GOLD18'?' · گرم':'');
  return '<div class="marketTile"><span>'+label+'</span><b>'+(q?display(code,q.amount):'—')+'</b><small class="'+(current&&!q.conflict?'':'neg')+'">'+time+'</small></div>';
 }
 function summary(){
  if(hidden||migrationSession)return '';
  const text=!enabled()?'دریافت دستی':automatic()?'به‌روزرسانی خودکار دفتر':'به‌روزرسانی خودکار تابلو';
  return '<section class="panel quotePanel"><div class="between"><h2>تابلوی بازار</h2>'+
    link('market','همه و تنظیمات '+I('next',16),'plain')+'</div><div class="quoteGrid">'+watch().map(tile).join('')+'</div>'+
    '<small class="marketNote">'+text+' · وقت تهران</small><div class="rt" role="status">'+(detail||status)+'</div></section>';
 }
 function paint(){
  if(!visible())return;
  const node=$('#marketBoard');
  if(node)node.innerHTML=summary();
  const full=$('#marketTable');
  if(full)full.innerHTML=table();
 }
 function table(){
  return Market.codes.map(c=>{
   const q=board[c];
   const desc=!q?'بدون نرخ':(Market.today(q.at,Date.now())?'':'قدیمی · ')+stamp(q.at)+' · '+q.source+(q.backup?' · پشتیبان':'');
   const extra=q?.conflict?'اختلاف با منبع پشتیبان'+(q.other?' · '+display(c,q.other):''):
    c==='BTC'&&q&&board.USD&&[q,board.USD].every(x=>!x.conflict&&Market.today(x.at,Date.now()))?'حدود '+fa(Math.round(q.amount*board.USD.amount))+' تومان':'';
   return '<div class="marketLine"><div class="between"><b>'+Market.labels[c]+(c==='GOLD18'?' · هر گرم':'')+'</b><b>'+(q?display(c,q.amount):'—')+'</b></div>'+
    '<small>'+desc+'</small>'+(extra?'<small class="'+(q.conflict?'neg':'')+'">'+extra+'</small>':'')+'</div>';
  }).join('');
 }
 // Only public data and the throttle survive a short app switch.
 function pause(){
  clearTimeout(alarm);flight?.controller.abort();flight=null;detail='';
 }
 function clear(){
  pause();
  owner=null;live={};attempt=received=0;detail=status='';dirty=false;
 }
 function schedule(delay=600){
  clearTimeout(alarm);
  if(studioLocked)return;
  const next=pref();
  if(owner!==next){clear();owner=next}
  if(!interested())return;
  alarm=setTimeout(tick,delay);
 }
 function entries(rows,auto){
  const at=atNow(),now=Date.now();
  if(!rows.length||rows.some(({q})=>!Market.today(q.at,now)))throw Error('نرخ معتبر امروز را دریافت کنید.');
  return rows.map(({code,q})=>({id:crypto.randomUUID(),kind:'rate',at,observed:q.at,currency:code,amount:q.amount,
   note:(auto?'نرخ خودکار':'نرخ تأییدشده')+' · '+q.source+(q.backup?' · پشتیبان':'')}));
 }
 function delayUntilCheck(){
  const now=Date.now();
  return !attempt||attempt>now||Book.dayNumber(now)!==Book.dayNumber(attempt)?0:Math.max(0,attempt+retry-now);
 }
 async function tick(){
  if(!interested()||modal.open)return;
  if(writing||flight)return schedule(1500);
  if(!navigator.onLine){status='آفلاین · آخرین قیمت‌های ذخیره‌شده';detail='';paint();return schedule(60000)}
  if(!dirty&&delayUntilCheck())return schedule(Math.min(delayUntilCheck(),60000));
  const snapshot=record,slot=owner;
  if(!dirty||!Market.today(received,Date.now())||!delayUntilCheck())await refresh();
  if(slot!==owner||!interested())return;
  if(snapshot!==record||modal.open||writing)return schedule(1500);
  dirty=false;
  if(automatic()&&held()&&Market.today(received,Date.now())&&navigator.onLine){
   const plans=Market.plan(all,live,Date.now(),record.events);
   const allowed=plans.filter(r=>r.auto);
   const review=plans.filter(r=>r.selectable&&!r.auto&&all.state.qty[r.code]);
   if(review.length)detail='نیازمند تأیید در «همه و تنظیمات» · '+review.map(r=>Market.labels[r.code]).join('، ');
   if(allowed.length){
    try{
     await save([...snapshot.events,...entries(allowed,true)]);
     if(slot!==owner||studioLocked)return;
     if(!detail)detail='نرخ دفتر به‌روز شد · '+allowed.map(r=>Market.labels[r.code]).join('، ');
     if(!modal.open){render();if(page!=='exchange'&&!hidden)toast('ارزش روز ارزها به‌روز شد.')}
    }catch{if(slot===owner)detail='ثبت خودکار تأیید نشد. دفتر را بررسی کنید.'}
   }
  }
  paint();schedule(60000);
 }
 async function refresh(){
  if(flight)return flight.promise;
  const job={controller:new AbortController()};
  flight=job;status='در حال دریافت…';detail='';paint();
  job.promise=(async()=>{
   let result;
   try{result=await Market.load(job.controller.signal)}catch{result={prices:{},status:'unavailable'}}
   if(flight!==job||!visible())return;
   const now=Date.now();
   attempt=now;received=0;live={};
   if(result.status==='fresh'){
    board=Market.merge(board,result.prices,now);
    // Never use the local cache as a source for a journal entry or regress a quotation.
    for(const [c,q] of Object.entries(result.prices))if(board[c]?.at===q.at)live[c]=q;
    received=now;dirty=true;
    const complete=watch().every(c=>live[c])&&(!automatic()||Object.keys(names).every(c=>!all.state.qty[c]||live[c]));
    retry=complete?period:10*60000;
    status=complete?'':'بعضی نرخ‌های امروز در دسترس نیستند.';
    if(!write('prices',board))status='ذخیرهٔ قیمت برای حالت آفلاین ممکن نشد.';
   }else{
    retry=5*60000;
    status=(result.status==='older'?'آخرین نرخ معتبر منبع اصلی مربوط به '+stamp(result.at)+' است.':
     result.status==='unavailable'?'دریافت از هر دو منبع ناموفق بود.':'نرخ معتبر امروز در دسترس نیست.')+' نرخ‌های دفتر تغییر نکردند.';
   }
   paint();return result;
  })().finally(()=>{if(flight===job)flight=null});
  return job.promise;
 }
 function open(){
  if(hidden)return toast('ابتدا نمایش ارقام را فعال کنید.');
  if(migrationSession)return toast('در پیش‌نمایش انتقال، دریافت نرخ غیرفعال است.');
  const snapshot=record,can=canSave(),manual=can||!blank||record?.transfer?.sample,selected=watch();
  show('تابلوی بازار',
   '<label class="checkLine"><input type="checkbox" id="autoBoard" '+(enabled()?'checked':'')+'>دریافت خودکار قیمت‌ها</label>'+
   (can?'<label class="checkLine mt"><input type="checkbox" id="autoLedger" '+(read(pref(),false)?'checked':'')+'>اعمال خودکار روی ارزهای موجود در این دفتر</label>':'')+
   '<p class="rt mt">تابلو هنگام باز شدن صرافی و هر ۳۰ دقیقه در زمان استفاده تازه می‌شود. زمان‌ها به وقت تهران است.</p>'+
   (can?'<p class="rt">با فعال کردن گزینهٔ دوم، ارزش دارایی ارزی بعد از بستن این پنجره به‌روز می‌شود. نرخ دستی امروز حفظ می‌شود.</p>':'')+
   actionBtn('readPrices','به‌روزرسانی اکنون')+'<div id="marketResult" role="status"></div>'+
   '<details class="mt"><summary>انتخاب قیمت‌های روی تابلو</summary><div class="quoteGrid" id="watchList">'+
   Market.codes.map(c=>'<label class="checkLine"><input type="checkbox" value="'+c+'" '+(selected.includes(c)?'checked':'')+'>'+Market.labels[c]+'</label>').join('')+'</div></details>'+
   '<div id="marketTable">'+table()+'</div>'+
   '<details id="manualQuotes" class="mt"><summary>نرخ دستی سکه و دارایی‌های واحددار</summary><p class="rt">برای ارزش‌گذاری حساب‌های سکه بهار، نیم، ربع یا سایر دارایی‌های سرمایه‌گذاری به کار می‌رود.</p>'+
   Finance.MANUAL_ASSET_CODES.map(c=>{const q=all.state.wealthConfig?.manualQuotes?.[c];return '<div class="marketManualLine between"><span>'+esc(Finance.ASSET_LABELS[c]||c)+'</span><span>'+(q?.price?money(q.price)+' <small>'+esc(q.day)+'</small>':'—')+'</span></div>'}).join('')+
   '<form id="manualQuoteForm" class="mt">'+select('mqCode','دارایی',Object.fromEntries(Finance.MANUAL_ASSET_CODES.map(c=>[c,Finance.ASSET_LABELS[c]||c])),'BAHAR')+number('mqPrice','نرخ هر واحد (خالی یا ۰ برای حذف)')+'<button class="secondary full" type="submit">ذخیرهٔ نرخ دستی</button></form></details>'+
   '<p class="rt mt">قیمت‌های عمومی از فایل صرافی و ایران‌مارکت در GitHub خوانده می‌شوند. زمان فایل صرافی، زمان دریافت از منبع است. اطلاعات دفتر ارسال نمی‌شود.</p>');
  const mqForm=$('#manualQuoteForm');
  if(mqForm)mqForm.onsubmit=async ev=>{
   ev.preventDefault();
   try{
    const code=mqForm.elements.mqCode.value,raw=Finance.cleanNumText(mqForm.elements.mqPrice.value);
    const price=raw?Number(raw):0;
    const d=Book.localDay(),day=[d.y+621,String(d.m).padStart(2,'0'),String(d.d).padStart(2,'0')].join('-');
    const isoDay=new Date().toISOString().slice(0,10);
    await save([...record.events,{id:crypto.randomUUID(),kind:'wealthPlan',at:atNow(),amount:0,manualQuote:{code,price:price>0?price:null,day:isoDay}}]);
    toast('نرخ دستی ذخیره شد.');open();
   }catch(e){toast(e.message)}
  };
  const box=$('#marketResult'),readButton=$('#readPrices'),auto=$('#autoBoard'),post=$('#autoLedger');
  if(post)post.disabled=!enabled();
  auto.onchange=()=>{
   if(!write('refresh',auto.checked)){auto.checked=!auto.checked;return toast('تنظیم ذخیره نشد.')}
   if(post)post.disabled=!auto.checked;
   if(!auto.checked){clear();owner=pref();readButton.disabled=false;box.textContent='دریافت خودکار متوقف شد.'}
   else query();
   paint();
  };
  if(post)post.onchange=()=>{
   if(!write(pref(),post.checked)){post.checked=!post.checked;return toast('تنظیم ذخیره نشد.')}
   if(post.checked){if(received&&delayUntilCheck()&&!flight)dirty=true;else query()}
   paint();
  };
  $('#watchList').onchange=e=>{
   const list=Array.from($('#watchList').querySelectorAll('input:checked'),x=>x.value);
   if(!list.length||!write('watch',list)){
    e.target.checked=!e.target.checked;toast(list.length?'تنظیم ذخیره نشد.':'حداقل یک قیمت انتخاب کنید.');
   }
   paint();
  };
  function review(){
   box.textContent=status;
   if(!manual||record!==snapshot||!Market.today(received,Date.now()))return;
   const rows=Market.plan(all,live,Date.now(),snapshot.events);
   if(!rows.length)return;
   const choices=rows.filter(x=>x.selectable);
   box.innerHTML+='<details class="mt" '+(choices.length?'open':'')+'><summary>ثبت نرخ ارز در دفتر</summary>'+
    rows.map(({code,q,reason,auto,selectable,rate})=>'<label class="checkLine mt"><input type="checkbox" value="'+code+'" '+(!selectable?'disabled':auto?'checked':'')+'><span>'+
    names[code]+' · '+display(code,q.amount)+' · '+stamp(q.at)+(reason?'<small class="captionLine">'+reason+(selectable&&rate?' · مبنا '+money(rate):'')+'</small>':'')+
    (q.conflict?'<small class="captionLine">پشتیبان '+display(code,q.other)+'</small>':'')+'</span></label>').join('')+
    (choices.length?actionBtn('applyPrices','ثبت نرخ‌های انتخاب‌شده','primary')+issueBox:'')+'</details>';
   if(!choices.length)return;
   $('#applyPrices').onclick=async()=>{
    try{
     if(record!==snapshot||studioLocked||can&&!canSave())throw Error('دفتر تغییر کرد. دوباره بررسی کنید.');
     const chosen=choices.filter(({code})=>box.querySelector('input[value="'+code+'"]').checked);
     await save([...snapshot.events,...entries(chosen,false)]);
     dirty=false;detail='';modal.close();render();toast('نرخ‌ها به‌روز شدند.');
    }catch(e){if($('#accessIssue'))$('#accessIssue').textContent=e.message}
   };
  }
  async function query(){
   readButton.disabled=true;box.textContent='در حال دریافت…';
   const result=await refresh();
   if(!box.isConnected)return;
   readButton.disabled=false;
   if(result)review();else box.textContent='دوباره تلاش کنید.';
  }
  readButton.onclick=query;
  if(enabled()&&(!delayUntilCheck()||flight))query();else review();
 }
 modal.addEventListener('close',()=>{if(!modal.open)schedule(300)});
 window.addEventListener('online',()=>{attempt=0;schedule()});
 window.addEventListener('offline',()=>{pause();status='آفلاین · آخرین قیمت‌های ذخیره‌شده';paint();schedule()});
 window.addEventListener('pageshow',()=>schedule());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else{paint();schedule()}});
 window.addEventListener('storage',e=>{if(e.key?.startsWith(root)&&e.key!==root+'prices'){clear();schedule();paint()}});
 return {open,summary,schedule,pause};
})();
