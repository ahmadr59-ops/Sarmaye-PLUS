'use strict';
// A read-only view over the active rows resolved by Book.read. Never replay raw events here.
const Transactions=(()=>{
 const B=typeof module==='object'?require('./book.js'):Book;
 const internal=e=>e.kind==='transfer'||e.kind==='mergeAccount';
 const primary=e=>e.kind==='newAccount'?e.id:e.account;
 const adjustment=e=>e.kind==='balanceAdjust'||e.kind==='bankRecord'&&['opening','adjustment'].includes(e.entry);
 function movement(e,account=''){
  if(account&&internal(e)&&e.to===account)return B.toRials(e.amount);
  if(account&&primary(e)!==account||adjustment(e))return 0n;
  const debit=B.toRials(e.diff.flow||0);
  return internal(e)&&!account?debit+B.toRials(e.amount):debit;
 }
 // Compute balances before filtering, including adjustments and moves in both directions.
 function balances(rows,account,initial){
  let value=B.toRials(initial);
  const map=new Map();
  for(const e of rows){
   if(internal(e)&&e.to===account)value+=B.toRials(e.amount);
   else if(primary(e)!==account)continue;
   else if(e.kind==='newAccount'||e.kind==='investMark')value=B.toRials(e.amount);
   else if(e.kind==='propertyMirror')value=0n;
   else if(e.kind==='investDelta')value+=B.toRials(e.amount)*(e.direction==='income'?1n:-1n);
   else value+=B.toRials(e.diff.flow||0);
   map.set(e.id,value);
  }
  return map;
 }
 function aggregate(rows,account){
  let incoming=0n,outgoing=0n;
  for(const e of rows){const n=movement(e,account);if(n>0n)incoming+=n;else outgoing-=n}
  return {incoming,outgoing,net:incoming-outgoing};
 }
 const civil=day=>B.localDay(day*86400000+43200000);
 function bucket(at,mode){
  const day=B.dayNumber(at);
  if(mode==='week')return day-((day+5)%7+7)%7;
  if(mode==='month'){const d=B.localDay(at);return d.y*12+d.m-1}
  return day;
 }
 const assets=['finance','exchange','property'];
 function nav(current){
  const tab=(id,ic,title)=>link('page:'+id,I(ic,23)+title,(current===id||id==='hub'&&[...assets,'loans','budgets','reports'].includes(current))?'on':'');
  return tab('home','home','خانه')+tab('transactions','list','تراکنش‌ها')+
   link('add','<span>'+I('add',23)+'</span>ثبت','txAdd','ثبت جدید')+
   tab('hub','more','بخش‌ها')+tab('more','settings','تنظیمات');
 }
 function sections(current){
  if(![...assets,'loans','budgets','reports'].includes(current))return '';
  return '<div class="sectionPath">'+link('page:hub',I('next',18)+'بخش‌ها','plain','بازگشت به بخش‌ها')+'<span>'+pages[current]+'</span></div>';
 }
 function recent(){
  const rows=[];
  for(let i=all.rows.length-1;i>=0&&rows.length<3;i--){
   const e=all.rows[i];if(include(e))rows.push(e);
  }
  return '<section class="panel activities txRecent"><div class="between"><h2>آخرین تراکنش‌ها</h2>'+link('page:transactions','مشاهدهٔ همه '+I('next',16),'plain')+'</div>'+
   (rows.length?rows.map(e=>rowView(e,'',null,true)).join(''):'<p class="rt">پس از اولین تراکنش، جزئیات آن را اینجا می‌بینید.</p>')+'</section>';
 }
 const include=e=>!configKinds.has(e.kind)&&!['budget','smsLink','rate'].includes(e.kind);
 function origin(e){
  const sources=[];
  if(e.statementId)sources.push('صورت‌حساب');
  if(e.receipt||e.inReceipt)sources.push('پیامک تطبیق‌شده');
  if(sourceIds(e.id)?.length||e.kind==='bankRecord')sources.push('انتقال از دفتر');
  return sources.join(' · ')||'دفتر';
 }
 function amount(n,sign=true){
  if(hidden)return '••••••';
  const abs=n<0n?-n:n;
  return '<bdi dir="ltr">'+(n<0n?'−':sign&&n>0n?'+':'')+fa(abs/10n)+(abs%10n?'٫'+fa(abs%10n):'')+'</bdi>';
 }
 function rowView(e,account,map,compact=false){
  if(hidden&&compact)return link('detail:'+e.id,'<span class="txMark">'+I(art(e.kind),20)+'</span><span class="txLabel"><b>'+types[e.kind]+'</b><small>'+fd(e.at)+'</small></span><span class="txAmount">••••••</span>','txRow');
  const transfer=internal(e),dest=transfer&&e.to===account;
  const n=dest?B.toRials(e.amount):B.toRials(e.diff.flow||0);
  const balance=map?.get(e.id);
  const balanceText=balance!=null&&!hidden?'<small class="txBalance">ماندهٔ پس از ثبت '+amount(balance,false)+' تومان</small>':'';
  if(!n&&!transfer){
   const info=compact?'':'<small class="txMeta">بدون گردش بانکی · '+origin(e)+'</small>';
   return item(e,account,null,info+balanceText);
  }
  const tone=transfer?'move':n>0n?'credit':'debit';
  const title=transfer?(e.kind==='mergeAccount'?'ادغام حساب':dest?'انتقال از '+accounts[e.account]:'انتقال به '+accounts[e.to]):describe(e);
  const bank=accounts[dest?e.to:e.account]||'';
  const label=transfer?'انتقال داخلی':adjustment(e)?'اصلاح مانده':n>0n?'واریز':'برداشت';
  const note=transfer&&e.fee?'کارمزد '+money(e.fee)+' تومان':'';
  const meta=[compact?fd(e.at):label,bank,compact||origin(e)==='دفتر'?'':origin(e)].filter(Boolean).join(' · ');
  const actual=transfer&&!account?B.toRials(e.amount):n;
  const displayAmount=amount(actual,!transfer||!!account);
  return link('detail:'+e.id,'<span class="txMark '+tone+'">'+I(transfer?'transfer':n>0n?'income':'expense',20)+'</span>'+
   '<span class="txLabel"><b>'+title+'</b><small>'+meta+'</small>'+(note?'<small>'+note+'</small>':'')+balanceText+'</span>'+
   '<span class="txAmount '+tone+'">'+displayAmount+'<small>تومان</small></span>',displayAmount.replace(/<[^>]+>/g,'').length>11?'txRow wideRow241':'txRow');
 }
 const normalize=s=>digits(String(s)).replace(/[,٬،]/g,'').replace(/٫/g,'.').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\s\u200c]+/g,' ').toLowerCase().trim();
 function view(){
  const typesInUse=new Set(),categories=new Set();
  for(const e of all.rows)if(include(e)){
   typesInUse.add(e.kind);if(e.category)categories.add(category(e));
  }
  return '<div id="txPage"><section class="panel txPanel" aria-label="جست‌وجو و گردش">'+
   '<div class="txSearch">'+I('search',21)+'<input type="search" id="txQuery" aria-label="جست‌وجوی تراکنش‌ها" placeholder="شرح، حساب یا مبلغ به تومان" autocomplete="off"></div>'+
   '<div class="txTypes" role="group" aria-label="نوع گردش">'+Object.entries({all:'همه',in:'واریز',out:'برداشت',move:'انتقال'}).map(([v,n])=>'<button type="button" data-flow="'+v+'" aria-pressed="'+(v==='all')+'">'+n+'</button>').join('')+'</div>'+
   '<div class="txControls"><details id="txPeriod"><summary><span>'+I('calendar',18)+'<span id="txRange">همهٔ تاریخ‌ها</span></span></summary><div class="txDates"><button type="button" id="txPrev" aria-label="رفتن به ماه پیشین">'+I('next',20)+'</button><button type="button" id="txMonth"></button><button type="button" id="txNext" aria-label="ماه بعد">'+I('next',20)+'</button></div>'+
   '<div class="txPresets" role="group" aria-label="بازهٔ سریع">'+['امروز','۷ روز اخیر','این ماه','ماه قبل'].map((label,i)=>'<button type="button" data-span="'+i+'" aria-pressed="false">'+label+'</button>').join('')+'</div>'+
   '<div class="fieldPair">'+jDateWrap('fromDate','از تاریخ')+jDateWrap('toDate','تا تاریخ')+'</div></details>'+
   '<details id="txOptions"><summary>فیلترها</summary><div class="fieldPair">'+
   select('txBank','حساب',{'':'همهٔ حساب‌ها',...Object.fromEntries(Object.entries(accounts).map(([k,v])=>[esc(k),v]))})+select('txKind','نوع ثبت',{'':'همه',...Object.fromEntries([...typesInUse].map(k=>[k,types[k]]))})+'</div><div class="fieldPair">'+
   select('txCategory','دسته‌بندی',{'':'همه',...Object.fromEntries([...categories].map(c=>[esc(c),esc(c)]))})+
   select('txSource','منبع یا تطبیق',{'':'همه',sms:'پیامک',file:'صورت‌حساب',migrated:'انتقال از دفتر'})+'</div><div class="fieldPair">'+
   select('txOrder','مرتب‌سازی',{newest:'جدیدترین',oldest:'قدیمی‌ترین',high:'بیشترین گردش',low:'کمترین گردش'})+
   select('txGroup','گروه‌بندی',{day:'روزانه',week:'هفتگی',month:'ماهانه'})+'</div></details>'+
   '</div><div id="txActive" hidden></div><details id="txTotals"><summary><span class="txNet"></span></summary><div id="txBreakdown"></div><small id="txExplain"></small></details></section><section class="panel txResults" aria-label="نتایج تراکنش‌ها"><div class="between"><b role="status" id="txCount"></b><button type="button" class="plain" id="txCsv">خروجی CSV</button></div>'+
   '<div id="txRows"></div></section></div>';
 }
 const category=e=>['income','expense'].includes(e.kind)?Finance.resolveCategory(all.state,e.kind,e.category):e.category;

 const monthName=n=>JALALI_MONTHS[n%12]+' '+fa(Math.floor(n/12));
 function groupTitle(e,mode){
  const k=bucket(e.at,mode);
  if(mode==='month')return monthName(k);
  if(mode==='week')return 'هفتهٔ '+stamp(civil(k))+' تا '+stamp(civil(k+6));
  const diff=B.dayNumber(Date.now())-k;
  return (diff===0?'امروز، ':diff===1?'دیروز، ':'')+fd(e.at,{weekday:'long',year:'numeric',month:'long',day:'numeric'});
 }
 function summary(rows,account){
  const t=aggregate(rows,account);
  return {net:'<span>خالص گردش</span><strong>'+amount(t.net)+' <small>تومان</small></strong>',
   breakdown:'<div class="txPair"><span>ورودی<b>'+amount(t.incoming,false)+'</b></span><span>خروجی<b>'+amount(t.outgoing,false)+'</b></span></div>'};
 }
 function exportResults(rows,account,map){
  if(hidden||!rows.length)return;
  const book=all;
  ownerAction('تأیید خروجی CSV',()=>{
   if(studioLocked||hidden||book!==all)return;
   const data=[['تاریخ شمسی','نوع','حساب','مقصد','دسته','ورودی (ریال)','خروجی (ریال)','مبلغ انتقال داخلی (ریال)','کارمزد انتقال (ریال)','مانده حساب انتخابی (ریال)','منبع یا تطبیق','یادداشت']];
   for(const e of rows){
    const n=movement(e,account);
    const date=B.localDay(e.at);
    data.push([[date.y,String(date.m).padStart(2,'0'),String(date.d).padStart(2,'0')].join('/'),types[e.kind],all.state.accounts[primary(e)]||'',internal(e)?all.state.accounts[e.to]:'',e.category?category(e):'',
     n>0n?n:0n,n<0n?-n:0n,internal(e)?B.toRials(e.amount):'',internal(e)?B.toRials(e.fee||0):'',map?.get(e.id)??'',origin(e),e.note||'']);
   }
   show('گردش تراکنش‌های انتخاب‌شده','<p class="rt">'+fa(rows.length)+' ردیف · مبالغ به ریال · '+(account?accounts[account]:'همهٔ حساب‌ها')+'</p>'+
    '<p class="rt">فایل شامل یادداشت‌هاست و رمز ندارد. آن را در محل امن نگه دارید.</p><div id="txFile"></div>');
   releaseFile();
   downloadUrl=URL.createObjectURL(new Blob([Shared.joinCsv(data.map(row=>row.map(v=>typeof v==='string'&&/^\s+[=+@-]/.test(v)?'\u200e'+v:v)))],{type:'text/csv;charset=utf-8'}));
   $('#txFile').innerHTML='<a class="secondary full fileButton" href="'+downloadUrl+'" download="Sarmaye-Transactions.csv">دانلود CSV</a>';
  });
 }
 function mount(){
  const root=$('#txPage'),find=s=>root.querySelector(s),field=n=>find('[name="'+n+'"]');
  const q=find('#txQuery'),box=find('#txRows'),count=find('#txCount'),options=find('#txOptions');
  const bank=field('txBank'),kind=field('txKind'),cat=field('txCategory'),source=field('txSource'),sort=field('txOrder'),group=field('txGroup');
  const from=field('fromDate'),to=field('toDate'),csv=find('#txCsv'),active=find('#txActive');
  const rows=all.rows.filter(include),cache=new Map();
  // Numeric category names and legacy account ids may sort ahead of the empty key.
  const defaults=new Map([[bank,''],[kind,''],[cat,''],[source,''],[sort,'newest'],[group,'day']]);
  const resetFields=()=>{for(const [el,value] of defaults)el.value=value};
  resetFields();
  const current=bucket(Date.now(),'month'),last=rows.length?Math.min(current,bucket(rows.at(-1).at,'month')):current;
  let month=null,dir='all',limit=50,timer;
  const dates=find('#txPeriod'),totals=find('#txTotals');
  for(const [a,b] of [[dates,options],[options,dates]])a.ontoggle=()=>{if(a.open)b.open=false};
  const presets=[...root.querySelectorAll('[data-span]')];
  const jalali=day=>{const d=civil(day);return [d.y,d.m,d.d].join('/')};
  const dayNow=()=>B.dayNumber(Date.now());
  for(const btn of presets)btn.onclick=()=>{
   dates.open=false;dates.querySelector('summary').focus({preventScroll:true});
   if(btn.getAttribute('aria-pressed')==='true')return setMonth(null);
   const i=Number(btn.dataset.span);
   if(i>=2)return setMonth(i===2?current:current-1);
   const day=dayNow();
   month=null;from.value=jalali(day-(i===1?6:0));to.value=jalali(day);refresh();
  };
  const setDirection=value=>{
   dir=value;
   for(const el of root.querySelectorAll('[data-flow]'))el.setAttribute('aria-pressed',String(el.dataset.flow===value));
  };
  function update(){
   if(studioLocked||!root.isConnected)return;
   clearTimeout(timer);
   const id=bank.value,query=normalize(q.value),custom=!!(from.value||to.value),mode=group.value;
   const day=dayNow();
   const selected=month===current?2:month===current-1?3:to.value===jalali(day)?(from.value===to.value?0:from.value===jalali(day-6)?1:-1):-1;
   presets.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===selected)));
   const filterLabels=[bank,kind,cat,source,sort,group].filter(el=>el.value!==defaults.get(el)&&!(el===group&&['high','low'].includes(sort.value))).map(el=>el.selectedOptions[0].textContent);
   find('#txMonth').textContent=custom?(presets[selected]?.textContent||'بازهٔ دلخواه')+' ×':month===null?'همهٔ تاریخ‌ها':monthName(month)+' ×';
   find('#txRange').textContent=find('#txMonth').textContent.replace(' ×','');
   find('#txMonth').setAttribute('aria-label',find('#txMonth').textContent.replace(' ×','')+'، '+(month===null&&!custom?'انتخاب ماه جاری':'نمایش همهٔ تاریخ‌ها'));
   find('#txNext').disabled=month!==null&&month>=current;
   find('#txPrev').disabled=month!==null&&month<=12000;
   active.hidden=!(filterLabels.length||custom||month!==null||dir!=='all'||query);
   active.innerHTML=active.hidden?'':'<span>'+esc(filterLabels.concat(custom?[from.value+' تا '+to.value]:[]).join(' · '))+'</span><button type="button" class="plain" id="txReset">پاک کردن فیلترها</button>';
   if(!active.hidden)find('#txReset').onclick=()=>{
    resetFields();
    q.value=from.value=to.value='';month=null;setDirection('all');refresh();q.focus();
   };
   csv.disabled=true;csv.onclick=null;totals.hidden=true;find('#txExplain').textContent='';
   box.innerHTML='';
   try{
    const lo=month!==null?B.dayNumber(Trial.dateOf({y:Math.floor(month/12),m:month%12,d:1})):from.value?B.dayNumber(parseDay(from.value)):-Infinity;
    const hi=month!==null?lo+B.days(Math.floor(month/12),month%12+1)-1:to.value?B.dayNumber(parseDay(to.value)):Infinity;
    if(lo>hi)throw Error('تاریخ شروع باید پیش از پایان یا برابر با آن باشد.');
    const matches=rows.filter(e=>{
     if(id&&primary(e)!==id&&!(internal(e)&&e.to===id))return false;
     if(kind.value&&e.kind!==kind.value||cat.value&&(!e.category||category(e)!==cat.value))return false;
     if((custom||month!==null)&&(B.dayNumber(e.at)<lo||B.dayNumber(e.at)>hi))return false;
     if(dir==='move'&&!internal(e)||dir==='in'&&(internal(e)||movement(e,id)<=0n)||dir==='out'&&(internal(e)||movement(e,id)>=0n))return false;
     if(source.value==='sms'&&!(e.receipt||e.inReceipt)||source.value==='file'&&!e.statementId||source.value==='migrated'&&!(e.kind==='bankRecord'||sourceIds(e.id)?.length))return false;
     if(!query)return true;
     if(!cache.has(e.id))cache.set(e.id,normalize([types[e.kind],describe(e),e.currency,names[e.currency],all.state.accounts[primary(e)],all.state.accounts[e.to],all.state.places[e.property],origin(e),
      ...(hidden?[]:[e.note,e.category,e.category?category(e):'',e.statementId,e.amount,e.fee,Math.abs(e.diff.flow),e.quantity?e.quantity/100:''])].join(' ')));
     return cache.get(e.id).includes(query);
    });
    if(sort.value!=='oldest')matches.reverse();
    const byValue=['high','low'].includes(sort.value);
    group.disabled=byValue;
    if(byValue){
     const magnitude=e=>{const n=movement(e,id);return n<0n?-n:n};
     matches.sort((a,b)=>{const d=magnitude(a)-magnitude(b);return (sort.value==='high'?-1:1)*(d<0n?-1:d>0n?1:0)});
    }
    const map=id?balances(all.rows,id,B.initial(blank).cash[id]??0):null;
    count.textContent=fa(matches.length)+' تراکنش';
    const parts=summary(matches,id);
    find('.txNet').innerHTML=parts.net;find('#txBreakdown').innerHTML=parts.breakdown;
    totals.hidden=false;
    find('#txExplain').textContent=(id?'گردش همین حساب با انتقال‌ها.':'از انتقال داخلی فقط کارمزد در گردش می‌آید.')+' ماندهٔ اولیه و اصلاح مانده محاسبه نمی‌شوند.';
    csv.hidden=hidden;csv.disabled=hidden||!matches.length;
    csv.onclick=()=>exportResults(matches,id,map);
    let lastGroup=null,html='';
    for(const e of matches.slice(0,limit)){
     const key=bucket(e.at,mode);
     if(!byValue&&lastGroup!==key){lastGroup=key;html+='<h3 class="txDay">'+groupTitle(e,mode)+'</h3>'}
     html+=rowView(e,id,map);
    }
    box.innerHTML=(html||'<div class="empty">'+(rows.length?'تراکنشی با این شرایط پیدا نشد.':'هنوز تراکنشی ثبت نکرده‌اید.')+'</div>')+
     (matches.length>limit?'<button type="button" class="secondary full" id="txMore">نمایش '+fa(Math.min(matches.length-limit,50))+' مورد دیگر</button>':'');
    if(find('#txMore'))find('#txMore').onclick=()=>{
     const start=limit;limit+=50;update();box.querySelectorAll('[data-do^="detail:"]')[start]?.focus({preventScroll:true});
    };
   }catch(e){count.textContent='بازه یا داده را بررسی کنید';box.textContent=e.message;box.classList.add('txError')}
  }
  function refresh(){limit=50;box.classList.remove('txError');update()}
  function setMonth(n){month=n;from.value=to.value='';refresh()}
  find('#txMonth').onclick=()=>setMonth(month===null&&!from.value&&!to.value?current:null);
  find('#txPrev').onclick=()=>setMonth(month===null?last:month-1);
  find('#txNext').onclick=()=>setMonth(month===null?current:month+1);
  for(const btn of root.querySelectorAll('[data-flow]'))btn.onclick=()=>{setDirection(btn.dataset.flow);refresh()};
  q.oninput=()=>{totals.open=dates.open=options.open=false;clearTimeout(timer);csv.disabled=true;timer=setTimeout(refresh,120)};
  dates.oninput=options.oninput=ev=>{
   if(ev.target===from||ev.target===to)month=null;
   refresh();
  };
  box.onclick=ev=>{
   const btn=ev.target.closest('[data-do^="detail:"]');if(!btn)return;
   ev.stopPropagation();
   const top=window.scrollY;
   detail(btn.dataset.do.slice(7));
   const back=document.createElement('button');back.type='button';back.className='plain';back.textContent='بازگشت به تراکنش‌ها';
   back.onclick=()=>{modal.close();if(btn.isConnected){window.scrollTo(0,top);btn.focus({preventScroll:true})}};
   modal.querySelector('.dialogBody').prepend(back);
  };
  // Private to the current document. Sections stores only an opaque index in browser history.
  const fields=[q,bank,kind,cat,source,sort,group,from,to];
  root.captureFilters=()=>({values:fields.map(el=>el.value),month,dir,limit,
   period:dates.open,options:options.open,totals:totals.open});
  root.restoreFilters=data=>{
   fields.forEach((el,i)=>{el.value=data.values[i];if(el.selectedIndex===-1)el.value=defaults.get(el)});
   month=data.month;limit=data.limit;setDirection(data.dir);
   dates.open=data.period;options.open=data.options;totals.open=data.totals;update();
  };
  update();
 }
 return {nav,sections,view,recent,mount,movement,aggregate,balances,bucket};
})();
if(typeof module!=='undefined')module.exports=Transactions;
