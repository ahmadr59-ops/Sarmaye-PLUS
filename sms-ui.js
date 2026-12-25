'use strict';
const SmsBox=(()=>{
 let active=null;
 const personal=()=>blank&&!migrationSession&&!record.transfer?.sample&&vault.secured();
 const name=()=>personal()?'plus.sms.1.'+key:'';
 const live=s=>s===active&&!studioLocked&&!s.stop.signal.aborted&&s.id===key&&s.trial===migrationSession;
 function clear(){
  forgetUndo();active?.stop.abort();active=null;
 }
 function remaining(s){
  return s.data.queue.filter(x=>!all.receipts.has(x.receipt));
 }
 // Only pending entries may retain a body. Never put it on an item passed to a form.
 function prune(data){
  if(!data.texts)return false;
  const ids=new Set(data.queue.filter(x=>!all.receipts.has(x.receipt)).map(x=>x.receipt));
  let changed=false;
  for(const id of Object.keys(data.texts))if(!ids.has(id)){delete data.texts[id];changed=true}
  return changed;
 }
 async function settled(){
  const s=active;
  if(!s||!live(s)||s.invalid)return;
  if(s.busy){s.cleanup=true;return}
  if(!s.dirty&&!prune(s.data))return;
  s.dirty=true;
  if(!await change(s,()=>true)&&live(s)){
   s.error='پاک‌سازی متن‌های بررسی‌شده کامل نشد. صندوق را دوباره باز کنید.';
   notify(s);
  }
 }
 function notify(s){
  if(!live(s))return;
  const items=remaining(s),count=items.length;
  const banner=$('#smsBanner');
  if(banner)banner.innerHTML=(!hidden&&(count||s.error)&&['home','finance'].includes(page))?
   link('sms',count?fa(count)+' پیامک در انتظار بررسی':'بررسی مشکل دریافت پیامک','secondary full'):'';
  if(!$('#smsList'))return;
  $('#smsState').textContent=s.busy?'در حال بررسی…':s.error||s.info||s.data.last||'';
  $('#smsCount').textContent=count?fa(count)+' پیامک در انتظار بررسی':'صندوق خالی است';
  drawList(s);
  for(const el of modal.querySelectorAll('[data-inbox]'))el.disabled=s.busy;
  if($('#smsPull'))$('#smsPull').hidden=!s.data.config;
  if($('#smsSetup'))$('#smsSetup').textContent=s.data.config?'مدیریت دریافت خودکار':'راه‌اندازی دریافت خودکار';
 }
 function normalized(v){return digits(String(v)).replace(/[,،٬\s*]/g,'').replaceAll('ي','ی').replaceAll('ك','ک').toLowerCase()}
 function visible(s){
  const q=normalized(s.search||'');
  return remaining(s).filter(x=>{
   if(s.direction&&x.parsed.direction!==s.direction)return false;
   if(!q)return true;
   const a=Messages.accountFor(x,accounts,s.data.rules,all.state.accountMeta);
   return [x.label,x.hint,all.state.accounts[a],x.parsed.value,Messages.tomans(x.parsed)].some(v=>v!=null&&normalized(v).includes(q));
  }).sort((a,b)=>order(b)-order(a)||(b.clock||'').localeCompare(a.clock||''));
 }
 function healItem(x,data){
  const body=data?.texts?.[x.receipt];
  if(!body)return x;
  try{
   const fresh=Messages.extract(body);
   if(fresh.day){x.parsed.day=fresh.day;delete x.parsed.inferred;delete x.parsed.received}
   if(fresh.unit&&!x.parsed.unit)x.parsed.unit=fresh.unit;
   if(/قسط|اقساط|تسهیلات/.test(body))x.installment=true;
   if(!x.hint){
    const m=body.match(/(?:^|\n|(?:برداشت|کسر|خرید)\s+از\s+|از\s+(?=(?:شماره *)?(?:حساب|سپرده))|واریز(?:\s+(?:پایا|ساتنا|پل))?\s+به\s+)\s*(?:شماره *)?(?:حساب|سپرده|کارت)[ \t]*[:#]?[ \t]*([\d*xX.-]*\d)(?![\d.-])/);
    if(m){const d=m[1].replace(/\D/g,'');if(d.length>=4)x.hint=d.slice(-4)}
   }
  }catch{}
  return x;
 }
 function healQueue(data){
  for(const x of data?.queue||[])if(!all.receipts.has(x.receipt))healItem(x,data);
 }
 function drawList(s){
  const items=visible(s),count=remaining(s).length;
  $('#smsFilters').hidden=!count;
  const grouped=new Map();
  for(const x of remaining(s)){
   const n=Messages.tomans(x.parsed);
   if(n==null||!x.parsed.day||x.parsed.fee||x.installment)continue;
   const id=order(x)+'/'+n;
   if(!grouped.has(id))grouped.set(id,[]);
   grouped.get(id).push(x);
  }
  $('#smsList').innerHTML=items.map(x=>{
   const p=x.parsed,n=Messages.tomans(p),credit=p.direction>0;
   const same=grouped.get(order(x)+'/'+n);
   const id=Messages.accountFor(x,accounts,s.data.rules,all.state.accountMeta);
   const pair=id&&same?.length===2&&!same.some(y=>y.parsed.inferred||y.parsed.received)&&same.includes(x)&&Messages.transferPeer(x,same,accounts,s.data.rules,id,n,p.day)?.other;
   const label=[x.label?.replaceAll('*',''),x.hint].filter(Boolean).join(' · ');
   const status=!p.day||p.inferred?'تاریخ را بررسی کنید':n==null?'ریال بانکی':p.fee?'کارمزد':x.installment?'قسط':pair?'انتقال احتمالی':'';
   const shown=n??(p.value/10);
   return '<button class="smsItem '+(credit?'credit':'debit')+'" type="button" data-sms="'+x.receipt+'">'+
    '<span class="smsArrow" aria-hidden="true">'+(credit?'↙':'↗')+'</span><span class="smsInfo"><b>'+(credit?'واریز':'برداشت')+'</b>'+
    '<small>'+esc(label||all.state.accounts[id]||'انتخاب حساب')+'</small></span>'+
    '<span class="smsValue"><b><bdi dir="ltr">'+(credit?'+':'−')+fa(shown)+'</bdi> تومان</b><small>'+(p.day?stamp(p.day):'بدون تاریخ')+' · '+esc(x.clock)+'</small></span>'+
    (status?'<small class="smsTag '+(pair?'blueTag':'')+'">'+status+'</small>':'')+'</button>';
  }).join('')||(count?'<p class="rt">موردی پیدا نشد.</p>':'');
 }
 function next(after=''){
  const s=active;
  if(!s||!live(s))return;
  const list=visible(s);
  const idx=after?list.findIndex(x=>x.receipt===after):-1;
  const item=idx>=0&&list.length>1?list[(idx+1)%list.length]:list[0];
  if(item&&item.receipt!==after)review(s,item.receipt);
  else start();
 }
 function forgetUndo(){
  if(!active?.undo)return;
  clearTimeout(active.undo.timer);delete active.undo;
  $('#smsUndo')?.remove();
 }
 function undoBar(s){
  if(!s.undo)return;
  const bar=$('#smsUndo');
  bar.innerHTML='پیامک نادیده گرفته شد.<button type="button" class="plain">بازگردانی</button>';
  bar.querySelector('button').onclick=async()=>{
   if(!s.undo||s.busy||!live(s))return;
   const {item,body,until}=s.undo;
   if(Date.now()>until)return forgetUndo();
   const ok=await change(s,d=>{
    const id=item.receipt;
    if(all.receipts.has(id)||d.queue.some(x=>x.receipt===id))return false;
    if(remaining(s).length>=500)throw Error('صندوق پر است.');
    d.ignored=d.ignored.filter(r=>r!==id);d.queue.push(item);
    if(body)(d.texts??={})[id]=body;
   });
   if(ok&&live(s))forgetUndo();
  };
 }
 function order(x){const d=x.parsed.day;return d?d.y*10000+d.m*100+d.d:0}
 function renderBox(){
  if(!active||active.id!==key||active.trial!==migrationSession||active.store!==name()){
   clear();
   const s=active={id:key,trial:migrationSession,store:name(),stop:new AbortController(),busy:false,
     data:{queue:[],files:{},rules:{},ignored:[]}};
   if(s.store)initialize(s);
  }
  notify(active);
 }
 async function initialize(s){
  s.busy=true;
  try{
   s.raw=localStorage.getItem(s.store);
   if(s.raw)s.data=await vault.inbox(s.id,JSON.parse(s.raw),false);
   healQueue(s.data);
  }catch{s.error='صندوق رمزدار باز نشد. دفتر مالی تغییری نکرد. دریافت را دوباره تنظیم کنید.';s.invalid=true}
  if(!live(s))return;
  s.busy=false;s.cleanup=false;await settled();
  if(!live(s))return;
  notify(s);if(s.data.config)pull();
 }
 async function change(s,fn){
  if(!live(s)||s.busy)return false;
  s.busy=true;s.error=s.info='';notify(s);
  try{
   if(s.invalid)throw Error('ابتدا از تنظیمات پیامک، صندوقِ بازنشدنی را کنار بگذارید.');
   const data=JSON.parse(JSON.stringify(s.data));
   // Keep recent sanitized matches so undoing a link restores the inbox item.
   data.queue=[...data.queue.filter(x=>all.receipts.has(x.receipt)).slice(-500),...remaining(s)];
   const modified=await fn(data);
   if(!live(s))return false;
   if(!prune(data)&&modified===false&&!s.dirty)return true;
   if(s.store){
    const raw=JSON.stringify(await vault.inbox(s.id,data,true));
    if(!live(s))return false;
    if(localStorage.getItem(s.store)!==s.raw)throw Error('صندوق در صفحهٔ دیگری تغییر کرد. برنامه را دوباره باز کنید.');
    localStorage.setItem(s.store,raw);s.raw=raw;
   }
   s.data=data;s.dirty=false;return true;
  }catch(e){s.error=e.name==='Error'?e.message:'ذخیرهٔ صندوق انجام نشد. فضای دستگاه را بررسی و دوباره تلاش کنید.';return false}
  finally{s.busy=false;notify(s);if(s.cleanup&&live(s)){s.cleanup=false;await settled()}}
 }
 async function ingest(s,local,config){
  let added=0,recovered=0,skip=0,dup=0,total=0,first,reason,prior;
  const ok=await change(s,async d=>{
   d.texts??={};
   const missing=new Map(d.queue.filter(x=>!all.receipts.has(x.receipt)&&!d.texts[x.receipt]).map(x=>[x.receipt,x.bodyId||x.receipt]));
   const seen=new Set([...d.ignored,...all.receipts.keys(),...d.queue.map(x=>x.receipt)]);
   let pending=d.queue.filter(x=>!all.receipts.has(x.receipt)).length;
   const bodies=new Map(d.queue.map(x=>[x.bodyId||x.receipt,x.receipt]));
   const accept=async({text,id})=>{
    const records=Messages.split(text),ids=[];
    if(!records.length)skip++;
    if(total+records.length>2000)throw Error('هر بار حداکثر ۲۰۰۰ پیامک را انتخاب کنید.');
    for(const item of records){
     if(!live(s))throw Error();
     total++;
     let entry;
     try{entry=await Messages.analyze(item,Book.localDay)}
     catch(e){skip++;reason=e.message;continue}
     const body=entry.receipt;
     const r=seen.has(body)?body:item.received?entry.delivery:bodies.get(body)||body;
     entry.bodyId=body;entry.receipt=r;delete entry.delivery;
     bodies.set(body,r);
     ids.push(r);
     if(seen.has(r)){
      if(missing.get(r)===body&&!all.receipts.has(r)){
       d.texts[r]=item.body;missing.delete(r);recovered++;
      }else dup++;
      prior=all.receipts.get(r);first=r;continue;
     }
     if(pending++>=500)throw Error('صندوق بیش از ۵۰۰ مورد می‌شود. ابتدا موارد قبلی را بررسی کنید.');
     seen.add(r);d.texts[r]=item.body;d.queue.push(entry);added++;first=r;
    }
    if(id)d.files[id]=ids;
   };
   let warning='',result;
   if(local){
    for(const f of await local())await accept(f);
   }else{
    if(config){d.config=config;d.files={};d.retry=[]}
    result=await SmsRelay.read(d.config,id=>d.files[id]?.every(r=>seen.has(r)&&!missing.has(r)),s.stop.signal,accept,d.retry);
    d.retry=result.retry||[];
    for(const id of Object.keys(d.files))if(!result.live.has(id))delete d.files[id];
    if(result.absent)warning='اتصال برقرار است. پوشهٔ sms هنوز پیدا نشد. مسیر میان‌بر را بررسی کنید.';
    if(result.failed)warning+=fa(result.failed)+' فایل خوانده نشد. ';
    if(result.more)warning+=fa(result.more)+' فایل مانده. دوباره دریافت کنید.';
    if(config&&!total&&result.failed)throw Error('فایل‌ها خوانده نشدند. اندازه و مجوز خواندن را بررسی کنید.');
   }
   const summary=[added?fa(added)+' تازه':'',recovered?fa(recovered)+' متن بازیابی شد':'',dup?fa(dup)+' مشابه':'',skip?fa(skip)+' نامعتبر یا حساس':''].filter(Boolean).join(' · ')||'پیامک تازه‌ای نیست';
   s.info=(local?'':'دریافت خودکار · ')+summary+(skip?' · فایل اصلی را نگه دارید.':'');
   if(warning)s.error=warning;
   // A quick app switch often finds an unchanged inbox. Avoid another encryption and
   // localStorage write (and a resulting storage event in every open tab).
   if(!local){
    d.last=fd(Date.now(),{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})+' · '+(s.error||s.info);
    if(!config&&!total&&!result.failed&&Object.keys(d.files).length===Object.keys(s.data.files).length){
     s.data.last=d.last;return false;
    }
   }
  });
  if(!ok||!live(s))return;
  if(config&&$('#smsConfig'))return start();
  if(local&&$('#smsList')&&total===1){
   if(prior)return show('پیامک تکراری','<p>قبلاً با یک ثبت تطبیق داده شده است.</p>'+link('detail:'+prior,'مشاهدهٔ ثبت','secondary full mt'));
   if(first&&remaining(s).some(x=>x.receipt===first)){s.direction=0;s.search='';return review(s,first)}
   if(first){s.info='این پیامک قبلاً کنار گذاشته شده است. در تنظیمات دریافت امکان بررسی دوباره وجود دارد.';return notify(s)}
   if(reason){s.info=reason;notify(s)}
  }
 }
 function pull(){
  const s=active;
  if(!s||!live(s)||s.busy||!s.data.config||document.hidden||!Object.keys(accounts).length)return;
  if(!navigator.onLine){s.error='آفلاین هستید. با اتصال دوباره بررسی می‌شود.';return notify(s)}
  return ingest(s);
 }
 window.addEventListener('online',pull);
 window.addEventListener('storage',e=>{if(active?.store&&e.key===active.store){if($('#smsList')||$('#smsConfig')||$('#ignoreSms'))modal.close();clear();if(!studioLocked)renderBox()}});
 function preview(host,item,second=false){
  const s=active,id=item.receipt;
  const body=()=>live(s)&&!all.receipts.has(id)&&s.data.texts?.[id];
  if(!body()){
   host.className='rt smsMissing';
   host.textContent=(second?'متن پیامک دوم':'متن این پیامک')+' در دسترس نیست. اگر فایل اصلی را دارید، دوباره وارد کنید.';
   return;
  }
  host.className='smsOriginal';
  const button=document.createElement('button'),content=document.createElement('div');
  button.type='button';content.hidden=true;content.id=host.id+'Body';content.dir='rtl';
  button.setAttribute('aria-controls',content.id);
  const title=second?'متن پیامک دوم':'متن کامل پیامک';
  function expand(open){
   content.replaceChildren();
   const text=open&&body();
   content.hidden=!text;
   button.setAttribute('aria-expanded',String(!!text));
   button.innerHTML=I('list',18)+(text?'بستن ':'مشاهده ')+title+I('next',17);
   if(!text)return;
   const span=Messages.amountSpan(text,item.parsed);
   if(!span){content.textContent=text;return}
   const mark=document.createElement('mark');
   mark.textContent=text.slice(span.start,span.end);
   content.append(text.slice(0,span.start),mark,text.slice(span.end));
  }
  button.onclick=()=>expand(content.hidden);
  expand(false);host.replaceChildren(button,content);
 }
 function review(s,r){
  const x=remaining(s).find(x=>x.receipt===r);
  if(!x)return;
  healItem(x,s.data);
  forgetUndo();
  const list=visible(s),pos=list.findIndex(i=>i.receipt===r)+1;
  smsReview(x,s.data.rules,remaining(s),list.length,pos>0?pos:1);
  $('#ignoreSms').onclick=async ev=>{
   if(s.busy||writing)return;
   const b=ev.currentTarget,body=s.data.texts?.[r];
   b.disabled=true;
   const ok=await change(s,d=>{
    d.ignored=[...d.ignored,r].slice(-2000);
    d.queue=d.queue.filter(x=>x.receipt!==r);
   });
   if(!live(s)||!b.isConnected||!modal.open)return;
   if(!ok){b.disabled=false;$('#problem').textContent=s.error;return}
   if(!document.hidden)s.undo={item:x,body,until:Date.now()+6000,timer:setTimeout(forgetUndo,6000)};
   start();
  };
 }
 async function learned(x,account){
  const s=active;
  if(!s||!live(s)||!x.rule||!s.store)return;
  if(!await change(s,d=>{d.rules[x.rule]=account})&&live(s))toast('ثبت شد. پیشنهاد حساب ذخیره نشد.');
 }
 function start(){
  if(!Object.keys(accounts).length)return needs('newAccount','ابتدا حساب مربوط به پیامک را بسازید.');
  const s=active;
  if(s.dirty)settled();
  if(!remaining(s).length){s.direction=0;s.search=''}
  show('پیامک بانکی','<div id="smsUndo"></div><small>'+(s.store?'تا تأیید شما مانده تغییر نمی‌کند.':'فقط برای تمرین با دادهٔ ساختگی.')+'</small>'+
   '<h3 id="smsCount" class="mt"></h3><div role="status" id="smsState" class="rt"></div><div id="smsFilters"><div class="smsTabs">'+
    ['همه','برداشت','واریز'].map((t,i)=>'<button type="button" data-dir="'+[0,-1,1][i]+'">'+t+'</button>').join('')+
   '</div><input id="smsFind" type="search" autocomplete="off" placeholder="مبلغ، بانک یا حساب" aria-label="جست‌وجوی پیامک با مبلغ، بانک یا حساب"></div><div id="smsList" class="smsQueue"></div>'+
   (s.store?'<button id="smsPull" data-inbox class="primary full mt">دریافت دوباره</button>':'')+
   '<details '+(remaining(s).length?'':'open')+'><summary>ورود دستی یا فایل میان‌بر</summary><form id="messageForm"><textarea id="pasteText" class="mt" aria-label="متن پیامک" maxlength="131072" autocomplete="off" spellcheck="false" placeholder="یک یا چند پیامک را اینجا بچسبانید"></textarea>'+
   '<div class="between"><button type="button" id="tryMessage" class="plain">نمونه</button><button data-inbox class="primary">بررسی متن</button></div></form>'+
   '<button type="button" id="chooseSms" data-inbox class="secondary full mt">دریافت از فایل متنی</button><input hidden type="file" accept=".txt,text/plain" multiple id="smsFiles"></details>'+
   (s.store?'<button id="smsSetup" class="secondary full mt" data-inbox></button>':'')+
   link('smsRules','قواعد دسته‌بندی پیامک','secondary full mt')+
   '<details class="mt"><summary>میان‌بر محلی آیفون</summary><p class="rt">در Shortcuts از Automation، گزینهٔ Message را با فرستندهٔ بانک و Run Immediately بسازید. پیام‌های رمز را ابتدا کنار بگذارید. در Text چهار خط زیر را با متغیرهای تاریخ، فرستنده و محتوا بسازید.</p>'+
   '<p dir="ltr">###SMS<br>Current Date (ISO 8601)<br>Shortcut Input → Sender<br>Shortcut Input → Content</p>'+
   '<p class="rt">با Append to Text File و خط جدید در sarmaye-sms.txt روی آیفون ذخیره کنید. سپس فایل را از همین‌جا انتخاب کنید. فایل خام را خصوصی نگه دارید. از ارسال رمز و متن به مخزن عمومی بپرهیزید.</p></details>');
  const tabs=modal.querySelectorAll('[data-dir]');
  const filter=()=>{
   for(const t of tabs)t.setAttribute('aria-pressed',String(+t.dataset.dir===(s.direction||0)));
   drawList(s);$('#smsList').scrollTop=0;
  };
  $('#smsFind').value=s.search||'';
  $('#smsFind').oninput=e=>{s.search=e.target.value;filter()};
  for(const t of tabs)t.onclick=()=>{s.direction=+t.dataset.dir;filter()};
  filter();notify(s);undoBar(s);
  const input=$('#pasteText'),files=$('#smsFiles');
  $('#tryMessage').onclick=()=>{input.value='برداشت ۲۵۰٬۰۰۰ تومان\nمانده ۹۰۰٬۰۰۰ تومان'};
  $('#messageForm').onsubmit=ev=>{
   ev.preventDefault();if(!input.value.trim()||s.busy)return;
   const text=input.value;input.value='';ingest(s,()=>[{text}]);
  };
  $('#chooseSms').onclick=()=>files.click();
  files.onchange=()=>{
   const selected=Array.from(files.files);files.value='';if(!selected.length)return;
   ingest(s,async()=>{
    if(selected.length>100||selected.reduce((n,file)=>n+file.size,0)>2097152)throw Error('تا ۱۰۰ فایل و مجموع ۲ مگابایت انتخاب کنید.');
    return Promise.all(selected.map(async file=>{
     try{return {text:new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())}}
     catch{throw Error('فایل متنی UTF-8 خوانده نشد.')}
    }));
   });
  };
  $('#smsList').onclick=e=>{const b=e.target.closest('[data-sms]');if(b&&!s.busy)review(s,b.dataset.sms)};
  if(s.store){
   $('#smsPull').onclick=pull;
   $('#smsSetup').onclick=()=>setup(s);
  }
 }
 function setup(s){
  const connected=!!s.data.config;
  show('دریافت خودکار',(connected?'<div class="preview">'+row('مخزن متصل','<bdi>'+esc(s.data.config.repo)+'</bdi>')+
   '<p class="rt">'+esc(s.error||s.data.last||'برای بررسی، دریافت دوباره را بزنید.')+'</p></div>':
   '<p class="rt">برای میان‌بر آیفون که در پوشهٔ sms مخزن خصوصی فایل می‌سازد. هنگام بازگشت به دفتر و اتصال مجدد، پیامک‌ها خوانده می‌شوند.</p>')+
   '<p class="rt mt">پیامک ارسالی در تاریخچهٔ Git می‌ماند. رمزها را در میان‌بر فیلتر کنید و دریافت سرمایهٔ قدیمی را خاموش کنید.</p>'+
   (connected?'<details><summary>تغییر مخزن یا تمدید توکن</summary>':'')+
   '<form id="smsConfig"><label>مخزن خصوصی مجزا<input id="smsRepo" dir="ltr" placeholder="owner/repository" autocomplete="off" required value="'+esc(s.data.config?.repo||'')+'"></label>'+
   '<a class="plain full mt" href="https://github.com/settings/personal-access-tokens/new?name=Sarmaye-PLUS-SMS&amp;expires_in=90&amp;contents=read" target="_blank" rel="noopener noreferrer">ساخت توکن خواندن در GitHub ↗</a>'+
   '<label>توکن اختصاصی GitHub با دسترسی خواندن<input id="smsToken" type="password" autocomplete="off" maxlength="252" dir="ltr" required></label>'+
   '<p class="rt">در Only select repositories فقط همین مخزن را انتخاب کنید. Contents را روی Read-only بگذارید. توکن نوشتن میان‌بر را وارد نکنید. توکن خواندن روی این دستگاه رمزگذاری و از پشتیبان جدا می‌شود.</p>'+
   '<button class="primary full mt">آزمایش و فعال‌سازی</button></form>'+(connected?'</details>':'')+
   '<p id="smsProblem" role="alert" class="neg"></p>'+
   (s.data.config?actionBtn('smsOff','قطع اتصال و حذف توکن'):'')+
   (s.data.ignored.length?actionBtn('resetIgnored','بررسی دوبارهٔ کنارگذاشته‌ها'):'')+
   (s.invalid?actionBtn('discardBox','پاک کردن صندوق بازنشدنی این دستگاه'):'')+link('sms','بازگشت','plain full mt'));
  const form=$('#smsConfig');
  const run=async fn=>{
   if(!live(s)||s.busy)return;
   const msg=$('#smsProblem');msg.textContent='در حال بررسی…';
   for(const b of modal.querySelectorAll('button'))b.disabled=true;
   await fn();
   if(!live(s)||!form.isConnected)return;
   for(const b of modal.querySelectorAll('button'))b.disabled=false;
   if(s.error)msg.textContent=s.error;else start();
  };
  form.onsubmit=e=>{
   e.preventDefault();
   const cfg={repo:$('#smsRepo').value.trim().replace(/^https:\/\/github\.com\//i,'').replace(/\/$/,''),token:$('#smsToken').value.trim()};
   $('#smsToken').value='';
   run(()=>ingest(s,null,cfg));
  };
  if($('#smsOff'))$('#smsOff').onclick=()=>run(()=>change(s,d=>{delete d.config;d.files={};d.last='';s.info='اتصال قطع شد.'}));
  if($('#resetIgnored'))$('#resetIgnored').onclick=()=>run(()=>change(s,d=>{d.ignored=[];s.info='دوباره فایل یا دریافت را انتخاب کنید.'}));
  if($('#discardBox'))$('#discardBox').onclick=()=>{
   confirm('کنار گذاشتن صندوق بازنشدنی','تنظیمات و صف پیامک از این دستگاه پاک می‌شود. ثبت‌های مالی باقی می‌مانند.',async()=>{
    if(!live(s)||localStorage.getItem(s.store)!==s.raw)throw Error('صندوق تغییر کرد. دوباره وارد شوید.');
    localStorage.removeItem(s.store);clear();
   });
  };
 }
 function rawText(receipt){
  const s=active;
  return s&&live(s)&&!all.receipts.has(receipt)?(s.data.texts?.[receipt]||''):'';
 }
 return {clear,forgetUndo,next,renderBox,start,learned,pull,settled,preview,rawText};
})();
