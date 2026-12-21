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
function list(first){
 let type=first,limit=50;
 show('تاریخچه','<input id="query" type="search" aria-label="جست‌وجو" placeholder="شرح، دسته، حساب، ارز یا مبلغ"><div class="chips" id="filters"></div>'+
 '<details><summary>بازهٔ شمسی و حساب</summary>'+select('pickAccount','حساب',{'':'همه',...accounts})+
 '<div class="between"><label>از<input name="fromDate" dir="ltr" placeholder="1405/1/1"></label><label>تا<input name="toDate" dir="ltr" placeholder="1405/12/29"></label></div></details><div id="results"></div>');
 const box=$('#results'),q=$('#query'),chips=$('#filters'),pick=modal.querySelector('[name=pickAccount]');
 const range=n=>modal.querySelector('[name='+n+']');
 let timeout,cache=new Map();
 function draw(){
  if(!box.isConnected||studioLocked)return;
  chips.innerHTML=['home','finance','exchange','property'].map(k=>link('filter:'+k,k==='home'?'همه':pages[k],'chip '+(k===type?'on':''))).join('');
  const query=digits(q.value).replace(/[,٬]/g,'').toLowerCase();
  const matches=[];
  try{
   const from=range('fromDate').value?Book.dayNumber(parseDay(range('fromDate').value)):-Infinity;
   const to=range('toDate').value?Book.dayNumber(parseDay(range('toDate').value)):Infinity;
   if(from>to)throw Error('بازهٔ تاریخ را بررسی کنید.');
   for(let i=all.rows.length-1;i>=0&&matches.length<=limit;i--){
    const e=all.rows[i],day=Book.dayNumber(e.at);
    if(day<from||day>to||pick.value&&![e.account,e.to,e.kind==='newAccount'?e.id:null].includes(pick.value))continue;
    if(type!=='home'&&pageOf(e.kind)!==type&&!(type==='finance'&&e.diff.flow))continue;
    if(query){
     if(!cache.has(e.id))cache.set(e.id,digits([describe(e),types[e.kind],places[e.property],names[e.currency],e.currency,e.dest,accounts[e.account],accounts[e.to],...(hidden?[]:[e.note,e.category,sourceIds(e.id)?.join(' '),Math.abs(e.diff.flow),e.amount,e.quantity/100])].join(' ')).replace(/[,٬]/g,'').toLowerCase());
     if(!cache.get(e.id).includes(query))continue;
    }
    matches.push(e);
   }
   box.innerHTML=items(matches.slice(0,limit).reverse(),pick.value)+(matches.length>limit?actionBtn('showNext','۵۰ ردیف دیگر'):'');
   if($('#showNext'))$('#showNext').onclick=()=>{limit+=50;draw()};
  }catch(e){box.textContent=e.message}
 }
 chips.onclick=e=>{const b=e.target.closest('button');if(b){type=b.dataset.do.split(':')[1];limit=50;draw()}};
 for(const el of [q,pick,range('fromDate'),range('toDate')])el.oninput=()=>{clearTimeout(timeout);limit=50;timeout=setTimeout(draw,120)};
 draw();
}
function report(){
 const today=Book.localDay(),monthStart=Trial.dateOf({y:today.y,m:today.m-1,d:1});
 show('گزارش مالی','<div class="chips"><button id="nowMonth" class="chip">این ماه</button><button id="previousMonth" class="chip">ماه قبل</button><button id="last30" class="chip">۳۰ روز</button></div>'+
 '<div class="between">'+dateInput('since','از',monthStart)+dateInput('until','تا')+'</div><div id="reportBody"></div>');
 const from=modal.querySelector('[name=since]'),to=modal.querySelector('[name=until]'),out=$('#reportBody');
 function draw(){
  try{
   const start=Book.dayNumber(parseDay(from.value)),end=Book.dayNumber(parseDay(to.value));
   if(start>end||end>Book.dayNumber(Date.now()))throw Error('بازهٔ گزارش را تا امروز انتخاب کنید.');
   const rows=all.rows.filter(e=>Book.dayNumber(e.at)>=start&&Book.dayNumber(e.at)<=end);
   const v=Book.reportTotals(rows),categories=new Map();
   for(const e of rows)if(e.diff.expense){
    const c=expenseCategory(e);
    categories.set(c,Book.cashAdd(categories.get(c)||0,e.diff.expense));
   }
   const t=all.summary;
   out.innerHTML='<small>عملکرد دوره به تومان</small><div class="preview">'+row('درآمد',money(v.income))+row('هزینه',money(v.expense))+
    row('مازاد درآمد',signed(Book.cashAdd(v.income,-v.expense)))+row('سود فروش ارز',signed(v.gain))+
    row('دریافت وام',money(v.proceeds))+row('جمع پرداخت اقساط',money(v.installments))+
    (v.opening?row('ماندهٔ مبنا',signed(v.opening)):'')+row('تغییر خالص بدون ماندهٔ مبنا',signed(Book.cashAdd(v.net,-v.opening)))+'</div>'+
    (categories.size?'<details><summary>تفکیک هزینه‌ها</summary>'+[...categories].sort((a,b)=>b[1]-a[1]).map(([k,n])=>row(esc(k),money(n))).join('')+'</details>':'')+
    '<h3 class="mt">وضعیت فعلی دفتر</h3>'+row('دارایی ناخالص',money(t.gross))+(t.prepaid?row('مطالبات ارزی',money(t.prepaid)):'')+
    (t.unpaid?row('بدهی ارزی',money(t.unpaid)):'')+row('ودیعه',money(t.deposits))+(t.receivables?row('طلب از شریک',money(t.receivables)):'')+(t.partners?row('بدهی به شریک',money(t.partners)):'')+
    row('ماندهٔ اصل وام‌های مشخص',money(t.principal))+row(t.unknown?'خالص با بدهی‌های مشخص':'خالص دارایی',money(t.net))+priceNote()+
    (t.unknown?'<p class="rt attention">ماندهٔ نامشخص وام در بدهی لحاظ نشده است.</p>':'')+
    '<details><summary>روش محاسبه</summary><p class="rt">ودیعه و اصل وام درآمد نیستند. هزینه فقط شامل سود مشخص اقساط است. سود فروش ارز جدا از درآمد است. ارزش‌گذاری در تغییر خالص اثر دارد.</p></details>';
  }catch(e){out.textContent=e.message}
 }
 function set(lo,hi){
  for(const [el,at] of [[from,lo],[to,hi]]){const {y,m,d}=Book.localDay(at);el.value=[y,m,d].join('/')}
  draw();
 }
 $('#last30').onclick=()=>set(Date.now()-29*86400000,Date.now());
 $('#nowMonth').onclick=()=>set(monthStart,Date.now());
 $('#previousMonth').onclick=()=>{const last=monthStart-86400000,{y,m}=Book.localDay(last);set(Trial.dateOf({y,m:m-1,d:1}),last)};
 from.onchange=to.onchange=draw;draw();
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
 show(clear?'وصول و ثبت اجاره':'ثبت چک','<form id="cheque">'+(clear?
  row('مبلغ چک',money(ch.amount))+(byPartner?'<p>وصول توسط شریک · سهم شما به طلب اضافه می‌شود.</p>':select('account','حساب دریافت',accounts))+dueChoices(l,Book.period(l).index,'سررسید اجاره')+dateInput('when','تاریخ وصول'):
  select('purpose','نوع چک',{rent:'اجاره',guarantee:'ضمانت'})+number('amount','مبلغ به تومان')+dateInput('due','تاریخ چک')+'<label>شماره چک<input name="note" maxlength="72"></label>')+
  '<p class="rt">'+(clear?'فقط اگر این اجاره قبلاً ثبت نشده است، وصول را ثبت کنید.':'ثبت چک به‌تنهایی دریافت وجه نیست.')+'</p><p id="problem" role="alert"></p><button class="primary full mt">ثبت</button></form>');
 const f=$('#cheque');
 f.onsubmit=async ev=>{
  ev.preventDefault();
  try{
   const v=Object.fromEntries(new FormData(f)),at=atNow();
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
