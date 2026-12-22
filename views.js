'use strict';
function usePersonal(){
 const pref=localStorage.getItem(preference);
 return pref?pref==='blank':vault.current('studio.sandbox.1')===null||vault.current('studio.practice.2')!==null;
}
function dateInput(name,title,at=Date.now()){
 const {y,m,d}=Book.localDay(at);
 return '<label>'+title+'<input autocomplete="off" dir="ltr" name="'+name+'" value="'+[y,m,d].join('/')+'" maxlength="10"></label>';
}
function parseDay(value){
 const t=digits(value);
 if(!/^\d{4}\/\d{1,2}\/\d{1,2}$/.test(t))throw Error('تاریخ شمسی مانند ۱۴۰۵/۱/۲ وارد کنید.');
 const [y,m,d]=t.split('/').map(Number);
 return Trial.dateOf({y,m:m-1,d});
}
function dated(value,at){
 const t=parseDay(value);
 if(Book.dayNumber(t)>Book.dayNumber(Date.now()))throw Error('تاریخ آینده مجاز نیست.');
 return Book.dayNumber(t)===Book.dayNumber(at)?at:t;
}
function parseCash(text){
 const raw=digits(text);
 if(!/^(?:\d+|\d{1,3}(?:[,٬]\d{3})+)(?:\.\d)?$/.test(raw))throw Error('مبلغ را به تومان، حداکثر با یک رقم اعشار وارد کنید.');
 const [n,r='0']=raw.replace(/[,٬]/g,'').split('.');
 return Book.fromRials(BigInt(n)*10n+BigInt(r));
}
function rateInfo(s,c){
 if(!s.rates[c])return 'بدون نرخ · به بهای تمام‌شده';
 const at=s.rateDates?.[c];
 return (at&&recentDay(at)>0?'نرخ قبلی ':'نرخ ')+money(s.rates[c])+' تومان'+(at?' · '+fd(at,{dateStyle:'short'}):' · نمونه');
}
function priceNote(){
 const s=all.state;
 const missing=Object.keys(names).filter(c=>s.qty[c]&&!s.rates[c]);
 return missing.length?'<p class="rt attention">محاسبه با بهای تمام‌شده تا ثبت نرخ برای '+missing.map(c=>names[c]).join('، ')+'</p>':'';
}
const recentDay=at=>Book.dayNumber(Date.now())-Book.dayNumber(at);
function list(first,scope=null){
 let type=first,limit=50;
 const kindsInBook=[...new Set(all.rows.map(e=>e.kind))];
 const kindOptions=Object.fromEntries(kindsInBook.map(k=>[k,types[k]]));
 const normalize=s=>digits(s).replace(/[,٬]/g,'').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\s\u200c]+/g,' ').trim().toLowerCase();
 show('تاریخچه و جست‌وجو','<div id="historyView">'+
  (scope?'<button type="button" class="plain" id="backReport">بازگشت به گزارش</button><div class="scopeLabel">'+esc(scope.label)+' · '+stamp(Book.localDay(scope.lo))+' تا '+stamp(Book.localDay(scope.hi))+'</div>':'')+
  '<input id="query" type="search" aria-label="جست‌وجو" placeholder="شرح، دسته، حساب، ارز یا مبلغ" autocomplete="off"><div class="chips" id="filters"></div>'+
  '<details id="historyOptions"><summary>فیلترهای بیشتر</summary><div class="fieldPair">'+select('pickKind','نوع ثبت',{'':'همه',...kindOptions})+
  select('pickAccount','حساب',{'':'همه',...accounts})+'</div>'+
  (scope?'':'<div class="fieldPair"><label>از تاریخ<input name="fromDate" dir="ltr" placeholder="1405/1/1" maxlength="10"></label><label>تا تاریخ<input name="toDate" dir="ltr" placeholder="1405/12/29" maxlength="10"></label></div>')+
  '</details><div class="between"><small id="resultCount" role="status"></small><button type="button" class="plain" id="clearFilters" hidden>حذف فیلترها</button></div><div id="results"></div></div>');
 const box=$('#results'),q=$('#query'),chips=$('#filters'),pick=modal.querySelector('[name=pickAccount]'),kind=modal.querySelector('[name=pickKind]');
 const from=modal.querySelector('[name=fromDate]'),to=modal.querySelector('[name=toDate]'),clear=$('#clearFilters'),count=$('#resultCount');
 const controls=[q,pick,kind,...(scope?[]:[from,to])];
 if(scope)$('#backReport').onclick=scope.back;
 let timeout;
 const cache=new Map();
 function draw(){
  if(!box.isConnected||studioLocked)return;
  chips.innerHTML=['home','finance','exchange','property'].map(k=>link('filter:'+k,k==='home'?'همه':pages[k],'chip '+(k===type?'on':''))).join('');
  for(const chip of chips.children)chip.setAttribute('aria-pressed',String(chip.classList.contains('on')));
  clear.hidden=type==='home'&&!controls.some(el=>el.value);
  const query=normalize(q.value),matches=[];
  count.textContent='';
  try{
   const lo=scope?Book.dayNumber(scope.lo):from.value?Book.dayNumber(parseDay(from.value)):-Infinity;
   const hi=scope?Book.dayNumber(scope.hi):to.value?Book.dayNumber(parseDay(to.value)):Infinity;
   if(lo>hi)throw Error('بازهٔ تاریخ را بررسی کنید.');
   for(let i=all.rows.length-1;i>=0&&matches.length<=limit;i--){
    const e=all.rows[i],day=Book.dayNumber(e.at);
    if(day<lo||day>hi||kind.value&&kind.value!==e.kind||pick.value&&![e.account,e.to,e.kind==='newAccount'?e.id:null].includes(pick.value))continue;
    if(scope&&(!e.diff[scope.metric]||scope.category!=null&&expenseCategory(e)!==scope.category))continue;
    if(type!=='home'&&pageOf(e.kind)!==type&&!(type==='finance'&&e.diff.flow))continue;
    if(query){
     if(!cache.has(e.id))cache.set(e.id,normalize([describe(e),types[e.kind],all.state.places[e.property],names[e.currency],e.currency,e.dest,all.state.accounts[e.account],all.state.accounts[e.to],...(hidden?[]:[e.note,e.category,sourceIds(e.id)?.join(' '),Math.abs(e.diff.flow),e.amount,e.quantity/100,e.diff.expense,e.diff.income])].join(' ')));
     if(!cache.get(e.id).includes(query))continue;
    }
    matches.push(e);
   }
   count.textContent=(matches.length>limit?'بیش از '+fa(limit):fa(matches.length))+' ثبت'+(scope?' · '+(scope.metric==='expense'?'سهم هزینه':'سهم درآمد')+' به تومان':'');
   const visible=matches.slice(0,limit);
   box.innerHTML=(scope&&visible.length?visible.map(e=>link('detail:'+e.id,badge(art(e.kind))+'<div class="main">'+describe(e)+'<small>'+fd(e.at)+'</small></div><b class="value">'+money(e.diff[scope.metric])+'</b>','item')).join(''):items(visible.reverse(),pick.value))+
    (matches.length>limit?actionBtn('showNext','۵۰ ردیف دیگر'):'');
   if($('#showNext'))$('#showNext').onclick=()=>{limit+=50;draw()};
  }catch(e){box.textContent=e.message}
 }
 box.onclick=ev=>{
  const btn=ev.target.closest('[data-do^="detail:"]');if(!btn)return;
  ev.stopPropagation();clearTimeout(timeout);
  const original=$('#historyView'),top=modal.scrollTop;
  detail(btn.dataset.do.slice(7));
  const back=document.createElement('button');back.type='button';back.className='plain';back.id='backResults';back.textContent='بازگشت به نتایج';
  back.onclick=()=>{
   show('تاریخچه و جست‌وجو','');modal.querySelector('.dialogBody').append(original);
   modal.scrollTop=top;btn.focus({preventScroll:true});
  };
  modal.querySelector('.dialogBody').prepend(back);
 };
 chips.onclick=e=>{const b=e.target.closest('button');if(b){type=b.dataset.do.split(':')[1];limit=50;draw();chips.querySelector('.on').focus({preventScroll:true})}};
 clear.onclick=()=>{for(const el of controls)el.value='';type='home';limit=50;draw()};
 for(const el of controls)el.oninput=()=>{clearTimeout(timeout);limit=50;timeout=setTimeout(draw,120)};
 draw();
 if(!scope)q.focus({preventScroll:true});
}
function report(saved=null){
 const today=Book.localDay(),monthStart=Trial.dateOf({y:today.y,m:today.m-1,d:1});
 const presets=[['nowMonth','این ماه'],['previousMonth','ماه قبل'],['last30','۳۰ روز'],['customPeriod','دلخواه']];
 show('گزارش مالی','<div class="chips" id="reportPeriods">'+presets.map(([id,n])=>'<button id="'+id+'" class="chip">'+n+'</button>').join('')+'</div>'+
 '<div class="fieldPair" id="reportDates" hidden>'+dateInput('since','از تاریخ',monthStart)+dateInput('until','تا تاریخ')+'</div><div id="reportBody"></div>');
 const from=modal.querySelector('[name=since]'),to=modal.querySelector('[name=until]'),out=$('#reportBody');
 function draw(active){
  for(const [id] of presets){
   const b=$('#'+id);b.classList.toggle('on',active===id);b.setAttribute('aria-pressed',String(active===id));
  }
  $('#reportDates').hidden=active!=='customPeriod';
  try{
   const lo=parseDay(from.value),hi=parseDay(to.value),start=Book.dayNumber(lo),end=Book.dayNumber(hi);
   if(start>end||end>Book.dayNumber(Date.now()))throw Error('بازهٔ گزارش را تا امروز انتخاب کنید.');
   const rows=all.rows.filter(e=>Book.dayNumber(e.at)>=start&&Book.dayNumber(e.at)<=end);
   const v=Book.reportTotals(rows),categories=new Map();
   for(const e of rows)if(e.diff.expense){
    const c=expenseCategory(e);
    categories.set(c,Book.cashAdd(categories.get(c)||0,e.diff.expense));
   }
   const t=all.summary,net=Book.cashAdd(v.income,-v.expense);
   const breakdown=[...categories].sort((a,b)=>b[1]-a[1]);
   const summary=(key,label)=>'<button class="metric" data-metric="'+key+'" '+(!v[key]?'disabled':'')+'><span>'+label+I('next',16)+'</span><b class="'+(key==='income'?'pos':'neg')+'">'+money(v[key])+'</b></button>';
   const categoryRow=([c,n],i)=>'<button class="reportCategory" data-category="'+i+'"><span>'+esc(c)+'</span><b>'+money(n)+'</b>'+I('next',16)+
     '<span class="meter"><span style="width:'+100*n/v.expense+'%"></span></span></button>';
   out.innerHTML='<div class="between"><small>'+stamp(Book.localDay(lo))+' تا '+stamp(Book.localDay(hi))+'</small><small>تومان</small></div>'+
    '<div class="periodCard"><div class="metricPair">'+summary('income','درآمد')+summary('expense','هزینه')+'</div>'+
    row(net<0&&!hidden?'کسری دوره':'ماندهٔ درآمد و هزینه',signed(net))+'</div>'+
    (!rows.length?'<p class="rt">در این بازه ثبتی ندارید.</p>':'')+
    (!hidden&&categories.size?'<h3>هزینه‌ها به تفکیک دسته</h3>'+breakdown.slice(0,4).map(categoryRow).join('')+
    (breakdown.length>4?'<details><summary>همهٔ دسته‌ها</summary>'+breakdown.slice(4).map((x,i)=>categoryRow(x,i+4)).join('')+'</details>':''):'')+
    '<div class="reportSection"><h3>عملکرد دوره</h3>'+row('تغییر خالص بدون ماندهٔ مبنا',signed(Book.cashAdd(v.net,-v.opening)))+
    (v.gain?row('سود و زیان فروش ارز',signed(v.gain)):'')+(v.proceeds?row('دریافت وام',money(v.proceeds)):'')+(v.installments?row('جمع پرداخت اقساط',money(v.installments)):'')+
    (v.opening?row('ماندهٔ مبنا',signed(v.opening)):'')+'</div>'+
    '<details class="reportSection"><summary>وضعیت فعلی دفتر</summary>'+row('دارایی ناخالص',money(t.gross))+(t.prepaid?row('مطالبات ارزی',money(t.prepaid)):'')+
    (t.unpaid?row('بدهی ارزی',money(t.unpaid)):'')+row('ودیعه',money(t.deposits))+(t.receivables?row('طلب از شریک',money(t.receivables)):'')+(t.partners?row('بدهی به شریک',money(t.partners)):'')+
    row('ماندهٔ اصل وام‌های مشخص',money(t.principal))+row(t.unknown?'خالص با بدهی‌های مشخص':'خالص دارایی',money(t.net))+priceNote()+
    (t.unknown?'<p class="rt attention">ماندهٔ نامشخص وام در بدهی لحاظ نشده است.</p>':'')+'</details>'+
    '<details><summary>روش محاسبه</summary><p class="rt">اصل وام و ودیعه درآمد یا هزینه نیستند. از قسط فقط سودِ مشخص در هزینه می‌آید. سود فروش ارز جدا از درآمد است. ارزش‌گذاری در تغییر خالص اثر دارد.</p></details>';
   const back=()=>report({lo,hi,active});
   for(const el of out.querySelectorAll('[data-metric]'))el.onclick=()=>list('home',{lo,hi,metric:el.dataset.metric,label:el.dataset.metric==='income'?'درآمد':'هزینه',back});
   for(const el of out.querySelectorAll('[data-category]'))el.onclick=()=>{
    const category=breakdown[Number(el.dataset.category)][0];
    list('home',{lo,hi,metric:'expense',category,label:category,back});
   };
  }catch(e){out.textContent=e.message}
 }
 function set(lo,hi,active){
  for(const [el,at] of [[from,lo],[to,hi]]){const {y,m,d}=Book.localDay(at);el.value=[y,m,d].join('/')}
  draw(active);
 }
 $('#last30').onclick=()=>set(Date.now()-29*86400000,Date.now(),'last30');
 $('#nowMonth').onclick=()=>set(monthStart,Date.now(),'nowMonth');
 $('#previousMonth').onclick=()=>{const last=monthStart-86400000,{y,m}=Book.localDay(last);set(Trial.dateOf({y,m:m-1,d:1}),last,'previousMonth')};
 $('#customPeriod').onclick=from.onchange=to.onchange=()=>draw('customPeriod');
 if(saved)set(saved.lo,saved.hi,saved.active);else draw('nowMonth');
}
function extraForm(k,id){
 const s=all.state,investment=k==='investMark',partner=k==='payPartner',fxOp=k.startsWith('fx'),swap=k==='fxSwap',start=k==='fxStart';
 if(partner&&!Object.keys(accounts).length)return needs('newAccount','ابتدا حساب تسویه را اضافه کنید.');
 const locs=Object.keys(s.locations).length>0;
 const incoming=partner&&s.owners[id]?.collector==='partner';
 const title=incoming?'دریافت از شریک':types[k];
 let fields='';
 if(investment)fields=row('ارزش قبلی',money(s.cash[id]))+number('amount','ارزش جدید به تومان');
 if(partner){
  const balance=Math.abs(s.partnerDue[id]);
  fields=row(incoming?'طلب از شریک':'بدهی به شریک',money(balance))+number('amount','مبلغ تسویه به تومان',fa(balance))+select('account',incoming?'واریز به':'پرداخت از',accounts);
 }
 if(fxOp)fields=select('currency','نوع ارز',names,id||'USD')+(locs?select('loc','محل',locationNames()):'')+
  number('quantity','مقدار ارز','',true)+(start?number('amount','بهای کل به تومان'):'')+
  (swap?select('dest','ارز دریافتی',names,id==='EUR'?'USD':'EUR')+number('received','مقدار دریافتی','',true)+(locs?select('destLoc','محل دریافت',locationNames()):''):'');
 if(k==='custody')fields='<label>محل اول<input required maxlength="48" name="first"></label><label>محل دوم<input required maxlength="48" name="second"></label>';
 show(title,'<form id="extra">'+fields+'<div class="preview" id="effect"></div><button class="primary full">ثبت</button></form>');
 const f=$('#extra'),out=$('#effect'),eid=crypto.randomUUID();
 async function run(commit){
  try{
   const v=Object.fromEntries(new FormData(f)),e={kind:k,id:eid,at:atNow()};
   if(partner)Object.assign(e,{account:v.account,property:id,amount:parse(v.amount),...(incoming?{direction:'in'}:{})});
   if(investment)Object.assign(e,{account:id,amount:parse(v.amount)});
   if(fxOp){
    const quantity=parse(v.quantity,true);
    Object.assign(e,{quantity,amount:start?parse(v.amount):quantity,currency:v.currency,...(locs?{loc:v.loc}:{})});
    if(swap)Object.assign(e,{received:parse(v.received,true),dest:v.dest,...(locs?{destLoc:v.destLoc}:{})});
   }
   if(k==='custody')Object.assign(e,{amount:2,locations:[v.first,v.second].map(name=>({id:crypto.randomUUID(),name:name.trim()}))});
   const events=[...record.events,e],book=readBook(events);
   out.innerHTML=impact(book.rows.at(-1));
   if(commit){await save(events);modal.close();render();toast('ثبت شد.')}
  }catch(e){out.textContent=e.message}
 }
 f.oninput=()=>run(false);f.onsubmit=e=>{e.preventDefault();run(true)};
 if(partner)run(false);
}
const chequeStatus={pending:'در انتظار وصول',cleared:'وصول شد',bounced:'برگشتی',held:'نزد شما',returned:'برگردانده شد'};
function chequePanel(p){
 const checks=Object.values(all.state.cheques||{}).filter(x=>x.property===p);
 if(!checks.length&&!all.state.leases[p])return '';
 return '<details><summary>چک‌ها · '+fa(checks.length)+'</summary>'+checks.map(x=>{
  const open=['pending','bounced'].includes(x.status);
  return '<div class="preview">'+row((x.purpose==='rent'?'اجاره':'ضمانت')+' · '+fd(x.due,{dateStyle:'short'}),money(x.amount))+
   row(hidden?'چک':esc(x.note||'چک'),chequeStatus[x.status])+
   (open?link('clearCheque:'+x.id,'وصول و ثبت اجاره','secondary full mt'):'')+
   (open||x.status==='held'?link('checkState:'+x.id,x.status==='held'?'استرداد ضمانت':x.status==='pending'?'ثبت برگشت چک':'بازگشت به انتظار وصول','plain full'):'')+'</div>';
 }).join('')+(all.state.leases[p]?link('newCheque:'+p,'ثبت چک جدید','secondary full mt'):'')+'</details>';
}
function handleCheque(action,id){
 if(hidden)return toast('ابتدا نمایش ارقام را فعال کنید.');
 const ch=all.state.cheques?.[id],p=ch?.property||id,l=all.state.leases[p];
 if(!l)return;
 if(action==='checkState'){
   const status=ch.status==='held'?'returned':ch.status==='pending'?'bounced':'pending';
   return confirm('تغییر وضعیت چک',chequeStatus[status]+' · بدون اثر بانکی',()=>save([...record.events,{kind:'chequeState',cheque:id,id:crypto.randomUUID(),at:atNow(),amount:ch.amount,property:p,status}]));
 }
 const clear=action==='clearCheque',byPartner=all.state.owners[p]?.collector==='partner';
 if(clear&&!byPartner&&!Object.keys(accounts).length)return needs('newAccount','برای وصول چک یک حساب انتخاب کنید.');
 const candidates=clear?all.rows.filter(r=>r.kind==='rent'&&r.property===p&&r.amount===ch.amount&&l.periods.some(x=>x.id===r.lease)):[];
 const incomes=clear&&!byPartner?all.rows.filter(r=>r.kind==='income'&&r.amount===ch.amount):[];
 const available=candidates.filter(r=>!r.cheque&&!r.chequeLink);
 const attach=available.length?'<h3>اجاره قبلاً ثبت شده؟</h3>'+available.map(r=>'<button class="secondary full mt" type="button" data-attach="'+r.id+'">اتصال بدون دریافت دوباره · '+fd(r.at,{dateStyle:'short'})+' · '+(accounts[r.account]||'شریک')+' · ماه '+r.diff.rentParts.map(x=>fa(x.index+1)).join('، ')+'</button>').join('')+'<h3 class="mt">دریافت جدید</h3>':'';
 show(clear?'وصول و ثبت اجاره':'ثبت چک','<form id="cheque">'+(clear?
  row('مبلغ چک',money(ch.amount))+attach+'<div id="chequeIncome"></div>'+('<label class="checkLine" id="distinctLabel" hidden><input type="checkbox" name="distinct">دریافت هم‌مبلغ قبلی مربوط به این چک نیست.</label>')+(byPartner?'<p>وصول توسط شریک · سهم شما به طلب اضافه می‌شود.</p>':select('account','حساب دریافت',accounts))+dueChoices(l,Book.period(l).index,'سررسید اجاره')+dateInput('when','تاریخ وصول'):
  select('purpose','نوع چک',{rent:'اجاره',guarantee:'ضمانت'})+number('amount','مبلغ به تومان')+dateInput('due','تاریخ چک')+'<label>شماره چک<input name="note" maxlength="72"></label>')+
  '<p class="rt">'+(clear?'فقط اگر این اجاره قبلاً ثبت نشده است، وصول را ثبت کنید.':'ثبت چک به‌تنهایی دریافت وجه نیست.')+'</p><p id="problem" role="alert"></p><button class="primary full mt">ثبت</button></form>');
 const f=$('#cheque');
 function checkDuplicate(){
  if(!clear)return false;
  const when=f.elements.when.value;
  let prior=[];
  try{const day=Book.dayNumber(dated(when,atNow()));prior=incomes.filter(r=>r.account===f.elements.account?.value&&Book.dayNumber(r.at)===day)}catch{}
  $('#chequeIncome').innerHTML=prior.length?'<p>درآمد هم‌مبلغ در این روز ثبت شده است. اگر همین چک است، نوع درآمد را به اجاره اصلاح و سپس چک را متصل کنید.</p>'+prior.map(r=>link('detail:'+r.id,describe(r)+' · '+money(r.amount),'secondary full')).join(''):'';
  $('#distinctLabel').hidden=!(candidates.length||prior.length);
  return !$('#distinctLabel').hidden;
 }
 f.oninput=ev=>{if(clear&&ev.target.name!=='distinct'){f.elements.distinct.checked=false;checkDuplicate()}};
 checkDuplicate();
 for(const btn of f.querySelectorAll('[data-attach]'))btn.onclick=async()=>{
  try{
   await save([...record.events,{kind:'chequeLink',cheque:id,id:crypto.randomUUID(),property:p,amount:ch.amount,target:btn.dataset.attach,at:atNow()}]);
   render();propertyDetails(p);
  }catch(err){$('#problem').textContent=err.message}
 };
 f.onsubmit=async ev=>{
  ev.preventDefault();
  try{
   const v=Object.fromEntries(new FormData(f)),at=atNow();
   if(checkDuplicate()&&!v.distinct)throw Error('ابتدا دریافت قبلی را بررسی کنید. برای همان دریافت از اتصال چک استفاده کنید.');
   const event={id:crypto.randomUUID(),property:p,at,lease:l.id,...(clear?
    {kind:'rent',...(byPartner?{external:true}:{account:v.account}),cheque:id,dueIndex:Number(v.dueIndex),amount:ch.amount,effective:dated(v.when,at)}:
    {kind:'cheque',purpose:v.purpose,note:v.note.trim(),status:v.purpose==='rent'?'pending':'held',due:parseDay(v.due),amount:parse(v.amount)})};
   await save([...record.events,event]);render();propertyDetails(p);
  }catch(e){if($('#problem'))$('#problem').textContent=e.message}
 };
}
function budgetLabel(m){return fa(Math.floor(m/12)).replace(/٬/g,'')+'/'+fa(m%12+1)}
function budgetView(selected){
 const now=Book.localDay(),current=now.y*12+now.m-1,month=selected??current,used=new Map(),planned=new Map(),months=new Set([current]);

 for(const r of all.rows){
  if(r.kind==='budget'){months.add(r.month);if(r.month===month)planned.set(r.category,r.amount)}
  if(!r.diff.expense)continue;
  const d=Book.localDay(r.at);
  if(d.y*12+d.m-1!==month)continue;
  const key=expenseCategory(r);
  used.set(key,Book.cashAdd(used.get(key)||0,r.diff.expense));
 }
 const categories=[...new Set([...planned.keys(),...used.keys()])];
 show('بودجهٔ ماهانه','<p class="rt">مبالغ به تومان</p>'+
 (months.size>1?select('budgetMonth','ماه',Object.fromEntries([...months].map(m=>[m,budgetLabel(m)+(m===current?' · این ماه':'')])),String(month)):row('ماه',budgetLabel(month)))+
 categories.map(c=>'<div class="preview">'+row(esc(c),money(used.get(c)||0)+' هزینه')+
 (planned.has(c)?row('ماندهٔ بودجه',signed(Book.cashAdd(planned.get(c),-(used.get(c)||0)))):'')+'</div>').join('')+
 '<form id="budget"><label>دسته<input required name="category" list="budgetCats" maxlength="40"></label><datalist id="budgetCats">'+categories.map(c=>'<option>'+esc(c)+'</option>').join('')+
 '</datalist>'+number('amount','سقف ماهانهٔ جدید')+'<p class="neg" id="problem"></p><button class="primary full mt">ذخیرهٔ بودجه</button></form>');
 const picker=$('dialog [name=budgetMonth]');
 if(picker)picker.onchange=()=>budgetView(Number(picker.value));
 const f=$('#budget');
 f.onsubmit=async ev=>{
  ev.preventDefault();
  try{
   const category=f.elements.category.value.trim(),amount=parse(f.elements.amount.value);
   await save([...record.events,{id:crypto.randomUUID(),kind:'budget',at:atNow(),month,category,amount}]);
   render();budgetView(month);
  }catch(e){if($('#problem'))$('#problem').textContent=e.message}
 };
}
function expenseCategory(e){
 return e.category||(e.kind==='payment'?'سود وام':e.kind==='transfer'?'کارمزد':e.kind==='expense'?'بدون دسته':types[e.kind]);
}
async function marketView(){
 if(hidden)return toast('ابتدا نمایش ارقام را فعال کنید.');
 if(blank&&!migrationSession&&!vault.secured())return securityPage();
 const snapshot=record;
 show('نرخ‌های امروز','<p class="rt">نرخ‌های عمومی از دو فایل در GitHub خوانده می‌شوند. اطلاعات دفتر ارسال نمی‌شود. قیمت‌ها به تومان هستند.</p>'+
 actionBtn('readPrices','دریافت نرخ‌ها')+'<div id="marketResult" role="status"></div>');
 const box=$('#marketResult'),read=$('#readPrices');
 read.onclick=async()=>{
  read.disabled=true;box.textContent='در حال دریافت…';
  // A later attempt must never leave the old confirmation button on screen.
  const {prices:quotes,status,at:sourceAt}=await Market.load();
  if(!box.isConnected||studioLocked||snapshot!==record)return;
  read.disabled=false;
  if(status!=='fresh'){
   box.textContent=(status==='older'?'آخرین نرخ معتبر منبع اصلی مربوط به '+fd(sourceAt,{dateStyle:'short',timeStyle:'short'})+' است. نرخ امروز در دسترس نیست.':
    status==='unavailable'?'دریافت از هر دو منبع ناموفق بود. اتصال را بررسی کنید.':
    'هیچ نرخ معتبری برای امروز پیدا نشد.')+' نرخ‌های دفتر تغییر نکردند.';
   return;
  }
  const rows=[];
  for(const [code,q] of Object.entries(quotes)){
   const prev=all.rows.findLast(r=>r.kind==='rate'&&r.currency===code);
   if(prev&&(!prev.observed&&recentDay(prev.at)===0||prev.observed>=q.at))continue;
   const rate=all.state.rates[code],jump=rate&&Math.abs(q.amount-rate)/rate>0.15;
   rows.push({code,q,jump,rate});
  }
  if(!rows.length){box.textContent='نرخ‌های دریافتی جدیدتر از ثبت‌های دفتر نیستند یا برای امروز نرخ دستی دارید.';return}
  box.innerHTML=rows.map(({code,q,jump,rate})=>'<label class="checkLine"><input type="checkbox" value="'+code+'" '+(!jump&&all.state.qty[code]?'checked':'')+'>'+names[code]+' · '+money(q.amount)+' · '+fd(q.at,{timeStyle:'short'})+(jump?' · تغییر بیش از ۱۵٪ نسبت به '+money(rate):'')+'</label>').join('')+
   actionBtn('applyPrices','ثبت نرخ‌های انتخاب‌شده','primary')+issueBox;
  $('#applyPrices').onclick=async()=>{
   try{
    if(record!==snapshot)throw Error('دفتر تغییر کرد. دوباره بررسی کنید.');
    const at=atNow(),events=rows.filter(({code})=>box.querySelector('input[value="'+code+'"]').checked)
     .map(({code,q})=>({id:crypto.randomUUID(),kind:'rate',at,observed:q.at,currency:code,amount:q.amount}));
    if(!events.length||events.some(e=>recentDay(e.observed)!==0))throw Error('نرخ امروز را انتخاب کنید.');
    await save([...record.events,...events]);modal.close();render();toast('نرخ‌ها به‌روز شدند.');
   }catch(e){if($('#accessIssue'))$('#accessIssue').textContent=e.message}
  };
 };
}
