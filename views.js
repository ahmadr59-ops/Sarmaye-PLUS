'use strict';
function usePersonal(){
 const pref=localStorage.getItem(preference);
 return pref?pref==='blank':vault.current('studio.sandbox.1')===null||vault.current('studio.practice.2')!==null;
}
const JALALI_MONTHS=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const JALALI_WEEK=['ش','ی','د','س','چ','پ','ج'];
function dateInput(name,title,at=Date.now()){
 const {y,m,d}=Book.localDay(at);
 return '<div class="jDateField"><label>'+title+'<span class="jDateInputWrap"><input autocomplete="off" dir="ltr" inputmode="numeric" name="'+name+'" value="'+[y,m,d].join('/')+'" maxlength="10" placeholder="1405/1/1"><button type="button" class="jCalBtn" data-jcal="'+name+'" aria-label="انتخاب تاریخ از تقویم شمسی">'+I('calendar',18)+'</button></span></label>'+
  '<div class="jDateQuick"><button type="button" data-jday="0">امروز</button><button type="button" data-jday="-1">دیروز</button><button type="button" data-jstep="-1">−۱ روز</button><button type="button" data-jstep="1">+۱ روز</button></div></div>';
}
function jDateWrap(name,title,value='',placeholder='1405/1/1',required=false){
 return '<label>'+title+'<span class="jDateInputWrap"><input autocomplete="off" dir="ltr" inputmode="numeric" name="'+name+'" '+(required?'required ':'')+'value="'+esc(value)+'" maxlength="10" placeholder="'+placeholder+'"><button type="button" class="jCalBtn" data-jcal="'+name+'" aria-label="انتخاب تاریخ از تقویم شمسی">'+I('calendar',18)+'</button></span></label>';
}
function autoSlashDate(raw){
 const s=digits(String(raw||'')).replace(/[-.]/g,'/').replace(/[^\d/]/g,'');
 if((s.match(/\//g)||[]).length>=2)return s.slice(0,10);
 if(/^\d{5,8}$/.test(s)){
  if(s.length<=6)return s.slice(0,4)+'/'+s.slice(4);
  return s.slice(0,4)+'/'+s.slice(4,6)+'/'+s.slice(6);
 }
 if(/^\d{4}\/\d{2,4}$/.test(s)){
  const tail=s.slice(5);
  if(tail.length>=3){
   return s.slice(0,4)+'/'+(/^(?:0[1-9]|1[0-2])/.test(tail)?tail.slice(0,2)+'/'+tail.slice(2,4):tail[0]+'/'+tail.slice(1,3));
  }
  if(tail.length===2&&Number(tail)>12)return s.slice(0,4)+'/'+tail[0]+'/'+tail[1];
 }
 return s.slice(0,10);
}
function openJalaliCalendar(input){
 if(!input||input.readOnly||input.disabled)return;
 $('.jCalOverlay')?.remove();
 const todayObj=Book.localDay(),todayOrd=todayObj.y*10000+todayObj.m*100+todayObj.d;
 const allowFuture=['due','start','toDate','bulkStart'].includes(input.name)||/^(?:vd|d)_\d+$/.test(input.name);
 let sel=null;
 try{sel=Book.localDay(parseDay(input.value))}catch{}
 let viewY=sel?.y||todayObj.y,viewM=sel?.m||todayObj.m;
 const overlay=document.createElement('div');
 overlay.className='jCalOverlay';
 overlay.setAttribute('role','dialog');
 overlay.setAttribute('aria-label','تقویم شمسی');
 const close=()=>overlay.remove();
 overlay.onclick=ev=>{if(ev.target===overlay)close()};
 const paint=()=>{
  const firstTs=Trial.dateOf({y:viewY,m:viewM-1,d:1});
  const firstCol=(new Date(firstTs+12600000).getUTCDay()+1)%7;
  const total=Book.days(viewY,viewM);
  const cells=[];
  for(let i=0;i<firstCol;i++)cells.push('<span></span>');
  for(let d=1;d<=total;d++){
   const ord=viewY*10000+viewM*100+d;
   const disabled=!allowFuture&&ord>todayOrd;
   const isToday=ord===todayOrd;
   const isSel=!!sel&&sel.y===viewY&&sel.m===viewM&&sel.d===d;
   cells.push('<button type="button" data-jpick="'+d+'" class="'+(isSel?'isSelected':isToday?'isToday':'')+'" '+(disabled?'disabled':'')+'>'+fa(d)+'</button>');
  }
  const canNextMonth=allowFuture||(viewY<todayObj.y||(viewY===todayObj.y&&viewM<todayObj.m));
  overlay.innerHTML='<div class="jCalSheet">'+
   '<div class="jCalHead"><div class="jCalNav"><button type="button" data-jnav="-12" aria-label="سال قبل">«</button><button type="button" data-jnav="-1" aria-label="ماه قبل">‹</button></div>'+
   '<b>'+JALALI_MONTHS[viewM-1]+' '+fa(viewY).replace(/٬/g,'')+'</b>'+
   '<div class="jCalNav"><button type="button" data-jnav="1" aria-label="ماه بعد" '+(canNextMonth?'':'disabled')+'>›</button><button type="button" data-jnav="12" aria-label="سال بعد" '+(allowFuture||viewY<todayObj.y?'':'disabled')+'>»</button></div></div>'+
   '<div class="jCalWeek">'+JALALI_WEEK.map(w=>'<span>'+w+'</span>').join('')+'</div>'+
   '<div class="jCalGrid">'+cells.join('')+'</div>'+
   '<div class="between mt"><button type="button" class="secondary" data-jtoday>امروز</button><button type="button" class="plain" data-jclose>بستن</button></div></div>';
  overlay.querySelectorAll('[data-jnav]').forEach(b=>b.onclick=()=>{
   const idx=viewY*12+(viewM-1)+Number(b.dataset.jnav);
   const ny=Math.floor(idx/12),nm=(idx%12+12)%12+1;
   if(ny<1300||ny>=1500)return;
   if(!allowFuture&&(ny>todayObj.y||(ny===todayObj.y&&nm>todayObj.m))){viewY=todayObj.y;viewM=todayObj.m}
   else{viewY=ny;viewM=nm}
   paint();
  });
  overlay.querySelectorAll('[data-jpick]').forEach(b=>b.onclick=()=>{
   input.value=[viewY,viewM,Number(b.dataset.jpick)].join('/');
   close();
   input.dispatchEvent(new Event('input',{bubbles:true}));
   input.dispatchEvent(new Event('change',{bubbles:true}));
  });
  overlay.querySelector('[data-jtoday]').onclick=()=>{
   input.value=[todayObj.y,todayObj.m,todayObj.d].join('/');
   close();
   input.dispatchEvent(new Event('input',{bubbles:true}));
   input.dispatchEvent(new Event('change',{bubbles:true}));
  };
  overlay.querySelector('[data-jclose]').onclick=close;
 };
 paint();
 (modal?.open?modal:document.body).append(overlay);
}
document.addEventListener('click',ev=>{
 const calBtn=ev.target.closest('[data-jcal]');
 if(calBtn){
  ev.preventDefault();
  const wrap=calBtn.closest('.jDateInputWrap')||calBtn.closest('form')||document;
  const input=wrap.querySelector('input[name="'+calBtn.dataset.jcal+'"]')||document.querySelector('dialog[open] input[name="'+calBtn.dataset.jcal+'"]');
  openJalaliCalendar(input);
  return;
 }
 const dayBtn=ev.target.closest('[data-jday],[data-jstep]');
 if(!dayBtn)return;
 const field=dayBtn.closest('.jDateField');
 const input=field?.querySelector('input');
 if(!input||input.readOnly||input.disabled)return;
 let ts=Date.now();
 if(dayBtn.dataset.jday!=null){
  ts=Date.now()+Number(dayBtn.dataset.jday)*86400000;
 }else{
  try{ts=parseDay(input.value)}catch{}
  ts+=Number(dayBtn.dataset.jstep)*86400000;
  if(!['due','start','toDate'].includes(input.name)&&Book.dayNumber(ts)>Book.dayNumber(Date.now()))ts=Date.now();
 }
 const {y,m,d}=Book.localDay(ts);
 input.value=[y,m,d].join('/');
 input.dispatchEvent(new Event('input',{bubbles:true}));
 input.dispatchEvent(new Event('change',{bubbles:true}));
});
document.addEventListener('input',ev=>{
 const el=ev.target;
 if(!el||el.tagName!=='INPUT'||el.readOnly||el.disabled)return;
 if(ev.inputType&&ev.inputType.startsWith('delete'))return;
 const isDate=!!el.closest('.jDateField')||['when','due','start','purchaseDate','fromDate','toDate'].includes(el.name)||/^(vd_|sd_|d_)/.test(el.name||'');
 if(!isDate)return;
 const formatted=autoSlashDate(el.value);
 if(formatted!==el.value){
  el.value=formatted;
  try{el.setSelectionRange(formatted.length,formatted.length)}catch{}
 }
},true);
function parseDay(value){
 let t=digits(String(value||'')).replace(/[-.]/g,'/').replace(/\s+/g,'');
 if(/^(\d{4})(\d{2})(\d{2})$/.test(t))t=t.replace(/^(\d{4})(\d{2})(\d{2})$/,'$1/$2/$3');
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
 if(Finance.hasExprOp(raw)){
  const ev=Finance.evalExpr(raw);
  if(ev!==null&&Book.cashValue(ev))return ev;
 }
 const cleaned=raw.replace(/[،]/g,',').replace(/\s+/g,'');
 if(!/^(?:\d+|\d{1,3}(?:[,٬]\d{3})+|\d+)(?:\.\d)?$/.test(cleaned))throw Error('مبلغ را به تومان، حداکثر با یک رقم اعشار وارد کنید.');
 const [n,r='0']=cleaned.replace(/[,٬]/g,'').split('.');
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
function list(first,scope=null,initialTag=''){
 let type=first,limit=50;
 // Quote entries stay in the book. Browse them from the market board.
 const historyRows=all.rows.filter(e=>e.kind!=='rate');
 const kindsInBook=[...new Set(historyRows.map(e=>e.kind))];
 const kindOptions=Object.fromEntries(kindsInBook.map(k=>[k,types[k]]));
 const catSet=[...new Set(all.rows.filter(r=>r.category).map(r=>['income','expense'].includes(r.kind)?Finance.resolveCategory(all.state,r.kind,r.category):r.category))];
 const catOptions=Object.fromEntries(catSet.map(c=>[c,c]));
 const tagList=Finance.allTags(historyRows,12);
 const normalize=s=>digits(s).replace(/[,٬،]/g,'').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\s\u200c]+/g,' ').trim().toLowerCase();
 show('تاریخچه و جست‌وجو','<div id="historyView">'+
  (scope?'<button type="button" class="plain" id="backReport">بازگشت به گزارش</button><div class="scopeLabel">'+esc(scope.label)+' · '+stamp(Book.localDay(scope.lo))+' تا '+stamp(Book.localDay(scope.hi))+'</div>':'')+
  '<input id="query" type="search" aria-label="جست‌وجو" placeholder="شرح، دسته، حساب، ارز یا مبلغ" autocomplete="off"><div class="chips" id="filters"></div>'+
  (tagList.length?'<div class="tagChips" id="tagFilters">'+tagList.map(t=>'<button type="button" class="tagChip" data-tf="'+esc(t)+'" aria-pressed="false">#'+esc(t)+'</button>').join('')+'</div>':'')+
  '<details id="historyOptions"><summary>فیلترهای بیشتر</summary><div class="fieldPair">'+select('pickKind','نوع ثبت',{'':'همه',...kindOptions})+
  select('pickAccount','حساب',{'':'همه',...accounts})+'</div>'+
  '<div class="fieldPair">'+select('pickCategory','دسته‌بندی',{'':'همه',...catOptions})+
  select('pickSort','مرتب‌سازی',{newest:'جدیدترین',oldest:'قدیمی‌ترین',high:'بیشترین مبلغ',low:'کمترین مبلغ'},'newest')+'</div>'+
  (scope?'':'<div class="fieldPair">'+jDateWrap('fromDate','از تاریخ','','1405/1/1')+jDateWrap('toDate','تا تاریخ','','1405/12/29')+'</div>')+
  '</details><div class="between"><small id="resultCount" role="status"></small><button type="button" class="plain" id="clearFilters" hidden>حذف فیلترها</button></div><div id="results"></div></div>');
 const box=$('#results'),q=$('#query'),chips=$('#filters'),pick=modal.querySelector('[name=pickAccount]'),kind=modal.querySelector('[name=pickKind]'),pickCat=modal.querySelector('[name=pickCategory]'),pickSort=modal.querySelector('[name=pickSort]');
 const from=modal.querySelector('[name=fromDate]'),to=modal.querySelector('[name=toDate]'),clear=$('#clearFilters'),count=$('#resultCount');
 const controls=[q,pick,kind,pickCat,pickSort,...(scope?[]:[from,to])];
 let activeTag=initialTag||'';
 if(scope)$('#backReport').onclick=scope.back;
 let timeout;
 const cache=new Map();
 function draw(){
  if(!box.isConnected||studioLocked)return;
  chips.innerHTML=['home','finance','exchange','property'].map(k=>link('filter:'+k,k==='home'?'همه':pages[k],'chip '+(k===type?'on':''))).join('');
  for(const chip of chips.children)chip.setAttribute('aria-pressed',String(chip.classList.contains('on')));
  if($('#tagFilters'))for(const tb of $('#tagFilters').children)tb.setAttribute('aria-pressed',String(tb.dataset.tf===activeTag));
  clear.hidden=type==='home'&&!activeTag&&!controls.some(el=>el===pickSort?el.value!=='newest':el.value);
  const query=normalize(q.value),matches=[];
  count.textContent='';
  try{
   const lo=scope?Book.dayNumber(scope.lo):from.value?Book.dayNumber(parseDay(from.value)):-Infinity;
   const hi=scope?Book.dayNumber(scope.hi):to.value?Book.dayNumber(parseDay(to.value)):Infinity;
   if(lo>hi)throw Error('بازهٔ تاریخ را بررسی کنید.');
   const sortMode=pickSort.value;
   for(let i=historyRows.length-1;i>=0&&(sortMode!=='newest'||matches.length<=limit);i--){
    const e=historyRows[i],day=Book.dayNumber(e.at);
    if(day<lo||day>hi||kind.value&&kind.value!==e.kind||pick.value&&![e.account,e.to,e.kind==='newAccount'?e.id:null].includes(pick.value))continue;
    if(pickCat.value){
     const resolved=['income','expense'].includes(e.kind)?Finance.resolveCategory(all.state,e.kind,e.category):e.category;
     if(resolved!==pickCat.value)continue;
    }
    if(activeTag&&!Finance.extractTags(e.note).includes(activeTag))continue;
    if(scope&&(scope.section&&scope.section!=='home'&&pageOf(e.kind)!==scope.section||!e.diff[scope.metric]||scope.category!=null&&expenseCategory(e)!==scope.category))continue;
    if(type!=='home'&&pageOf(e.kind)!==type&&!(type==='finance'&&e.diff.flow))continue;
    if(query){
     if(!cache.has(e.id))cache.set(e.id,normalize([describe(e),types[e.kind],all.state.places[e.property],names[e.currency],e.currency,e.dest,all.state.accounts[e.account],all.state.accounts[e.to],...(hidden?[]:[e.note,e.category,sourceIds(e.id)?.join(' '),Math.abs(e.diff.flow),e.amount,e.quantity/100,e.diff.expense,e.diff.income])].join(' ')));
     if(!cache.get(e.id).includes(query))continue;
    }
    matches.push(e);
   }
   if(sortMode==='oldest')matches.reverse();
   else if(sortMode==='high')matches.sort((a,b)=>Math.abs(b.diff.flow||b.amount)-Math.abs(a.diff.flow||a.amount));
   else if(sortMode==='low')matches.sort((a,b)=>Math.abs(a.diff.flow||a.amount)-Math.abs(b.diff.flow||b.amount));
   count.textContent=(matches.length>limit?'بیش از '+fa(limit):fa(matches.length))+' ثبت'+(scope?' · '+(scope.metric==='expense'?'سهم هزینه':'سهم درآمد')+' به تومان':'');
   const visible=matches.slice(0,limit);
   const useGrouped=!scope&&(sortMode==='newest'||sortMode==='oldest');
   box.innerHTML=(scope&&visible.length?visible.map(e=>link('detail:'+e.id,badge(art(e.kind))+'<div class="main">'+describe(e)+'<small>'+fd(e.at)+'</small></div><b class="value">'+money(e.diff[scope.metric])+'</b>','item')).join(''):(useGrouped?groupedItems(visible,pick.value,null,sortMode==='newest'):items(visible.reverse(),pick.value)))+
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
 if($('#tagFilters'))$('#tagFilters').onclick=e=>{const b=e.target.closest('[data-tf]');if(b){activeTag=activeTag===b.dataset.tf?'':b.dataset.tf;limit=50;draw()}};
 clear.onclick=()=>{for(const el of controls)el.value=el===pickSort?'newest':'';activeTag='';type='home';limit=50;draw()};
 for(const el of controls)el.oninput=()=>{clearTimeout(timeout);limit=50;timeout=setTimeout(draw,120)};
 draw();
 if(!scope)q.focus({preventScroll:true});
}
function extraForm(k,id,edit=null){
 const s=all.state,investment=k==='investMark',partner=k==='payPartner',fxOp=k.startsWith('fx'),swap=k==='fxSwap',start=k==='fxStart',spend=k==='fxSpend';
 if(partner&&!Object.keys(accounts).length)return needs('newAccount','ابتدا حساب تسویه را اضافه کنید.');
 const locIds=Object.keys(s.locations),locs=locIds.length>0;
 const incoming=partner&&s.owners[id]?.collector==='partner';
 const title=(edit?'ویرایش ':'')+(incoming?'دریافت از شریک':types[k]);
 const defCur=edit?.currency||id||'USD';
 const defLoc=edit?.loc||Exchange.defaultLocFor(s,defCur);
 let fields='';
 if(investment)fields=row('ارزش قبلی',money(s.cash[id]))+number('amount','ارزش جدید به تومان');
 if(partner){
  const balance=Math.abs(s.partnerDue[id]);
  fields=row(incoming?'طلب از شریک':'بدهی به شریک',money(balance))+number('amount','مبلغ تسویه به تومان',fa(balance))+select('account',incoming?'واریز به':'پرداخت از',accounts);
 }
 if(fxOp){
  if(start&&!edit&&locIds.length>1){
   fields=select('currency','نوع ارز',names,defCur)+
    '<div class="fieldPair">'+locIds.map(lid=>number('locqty_'+lid,'مقدار در '+esc(s.locations[lid]),'',true)).join('')+'</div>'+
    number('amount','بهای کل به تومان');
  }else{
   fields=select('currency','نوع ارز',names,defCur)+(locs?select('loc','محل',locationNames(),defLoc):'')+
    number('quantity','مقدار ارز',edit?fa(edit.quantity/100):'',true)+(start?number('amount','بهای کل به تومان',edit?fa(edit.amount):''):'')+
    (spend?select('category','دستهٔ خرج ارزی',Object.fromEntries(Exchange.SPEND_CATS.map(c=>[c,c])),edit?.category||'سایر'):'')+
    (swap?select('dest','ارز دریافتی',names,edit?.dest||(defCur==='EUR'?'USD':'EUR'))+number('received','مقدار دریافتی',edit?fa(edit.received/100):'',true)+(locs?select('destLoc','محل دریافت',locationNames(),edit?.destLoc||Exchange.defaultLocFor(s,edit?.dest||(defCur==='EUR'?'USD':'EUR'))):''):'');
  }
  fields+=dateInput('when','تاریخ شمسی',edit?.at)+'<label>یادداشت<input name="note" maxlength="72" value="'+esc(edit?.note||'')+'"></label>';
 }
 if(k==='custody')fields='<label>محل اول<input required maxlength="48" name="first"></label><label>محل دوم<input required maxlength="48" name="second"></label>';
 show(title,'<form id="extra">'+fields+'<div class="preview" id="effect"></div><button class="primary full">'+(edit?'ذخیرهٔ اصلاح':'ثبت')+'</button></form>');
 const f=$('#extra'),out=$('#effect'),eid=crypto.randomUUID();
 const base=edit?[...record.events,{kind:'reverse',target:edit.id,id:crypto.randomUUID(),at:atNow()}]:record.events;
 async function run(commit){
  try{
   const v=Object.fromEntries(new FormData(f)),at=atNow(),batch=[];
   if(start&&!edit&&locIds.length>1){
    const parts=locIds.map(lid=>({lid,q:v['locqty_'+lid]?parse(v['locqty_'+lid],true):0})).filter(x=>x.q>0);
    if(!parts.length)throw Error('حداقل یک مقدار در یکی از محل‌ها وارد کنید.');
    const totalCost=parse(v.amount);
    let leftQ=parts.reduce((n,x)=>n+x.q,0),leftCost=totalCost;
    const eff=dated(v.when,at);
    parts.forEach((pt,i)=>{
     const cost=i===parts.length-1?leftCost:Math.round(totalCost*pt.q/leftQ);
     leftQ-=pt.q;leftCost-=cost;
     batch.push({kind:'fxStart',id:i===0?eid:crypto.randomUUID(),at,...(eff===at?{}:{effective:eff}),currency:v.currency,loc:pt.lid,quantity:pt.q,amount:cost,note:(v.note||'').trim()});
    });
   }else{
    const e={kind:k,id:eid,at,...(edit?{replaces:edit.id}:{})};
    if(partner)Object.assign(e,{account:v.account,property:id,amount:parse(v.amount),...(incoming?{direction:'in'}:{})});
    if(investment)Object.assign(e,{account:id,amount:parse(v.amount)});
    if(fxOp){
     const eff=dated(v.when,at);
     if(eff!==at)e.effective=eff;
     const quantity=parse(v.quantity,true);
     Object.assign(e,{quantity,amount:start?parse(v.amount):quantity,currency:v.currency,note:(v.note||'').trim(),...(locs?{loc:v.loc}:{})});
     if(spend)e.category=v.category||'سایر';
     if(swap)Object.assign(e,{received:parse(v.received,true),dest:v.dest,...(locs?{destLoc:v.destLoc}:{})});
    }
    if(k==='custody')Object.assign(e,{amount:2,locations:[v.first,v.second].map(name=>({id:crypto.randomUUID(),name:name.trim()}))});
    batch.push(e);
   }
   const events=[...base,...batch],book=readBook(events);
   const last=book.rows.find(r=>r.id===eid)||book.rows.at(-1);
   let html=impact(last);
   if(swap&&last.quantity>0&&last.received>0){
    const cross=(last.received/last.quantity).toLocaleString('fa-IR',{maximumFractionDigits:4});
    html+=row('نرخ تبدیل ضمنی','۱ '+last.currency+' = '+cross+' '+last.dest);
   }
   out.innerHTML=html;
   if(commit){await save(events);modal.close();render();toast('ثبت شد.')}
  }catch(e){out.textContent=e.message}
 }
 f.oninput=ev=>{formatNumber(ev.target);run(false)};f.onsubmit=e=>{e.preventDefault();run(true)};
 if(partner)run(false);
}
const chequeStatus={pending:'در انتظار وصول',cleared:'وصول شد',bounced:'برگشتی',held:'نزد شما',returned:'برگردانده شد'};
function chequePanel(p){
 const checks=Object.values(all.state.cheques||{}).filter(x=>x.property===p);
 if(!checks.length&&!all.state.leases[p])return '';
 return '<details><summary>چک‌ها · '+fa(checks.length)+'</summary>'+checks.map(x=>{
  const open=['pending','bounced'].includes(x.status);
  return '<div class="preview">'+row((x.purpose==='rent'?'اجاره':'ضمانت')+' · '+fd(x.due,{dateStyle:'short'}),money(x.amount))+
   row(hidden?'چک':esc([x.note||'چک',x.bank].filter(Boolean).join(' · ')),chequeStatus[x.status])+
   (open?link('clearCheque:'+x.id,'وصول و ثبت اجاره','secondary full mt'):'')+
   (open||x.status==='held'?link('checkState:'+x.id,x.status==='held'?'استرداد ضمانت':x.status==='pending'?'ثبت برگشت چک':'بازگشت به انتظار وصول','plain full'):'')+
   link('chequeEdit:'+x.id,'ویرایش چک','plain full')+'</div>';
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
  select('purpose','نوع چک',{rent:'اجاره',guarantee:'ضمانت'})+number('amount','مبلغ به تومان')+dateInput('due','تاریخ چک')+'<label>بانک<input name="bank" maxlength="48" placeholder="مثلاً ملی، ملت"></label><label>شماره چک<input name="note" maxlength="72"></label>')+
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
    {kind:'cheque',purpose:v.purpose,bank:(v.bank||'').trim(),note:v.note.trim(),status:v.purpose==='rent'?'pending':'held',due:parseDay(v.due),amount:parse(v.amount)})};
   await save([...record.events,event]);render();propertyDetails(p);
  }catch(e){if($('#problem'))$('#problem').textContent=e.message}
 };
}
function budgetLabel(m){return fa(Math.floor(m/12)).replace(/٬/g,'')+'/'+fa(m%12+1)}
function budgetView(selected){
 const now=Book.localDay(),current=now.y*12+now.m-1,month=selected??current,isDef=month===0;
 const s=all.state,used=new Map(),months=new Set([current,current-1,current+1]);
 const avg3m=Finance.categoryAvg3m(all.rows,s,isDef?current:month);
 const catPool=new Set([...Finance.mergedCategories(s,'expense').map(c=>c.name),...Object.keys(s.defaultBudgets||{})]);
 for(const r of all.rows){
  if(r.kind==='budget'&&r.month>0){months.add(r.month);catPool.add(r.category)}
  if(!r.diff.expense)continue;
  const d=Book.localDay(r.at);
  if(d.y*12+d.m-1!==(isDef?current:month))continue;
  const key=expenseCategory(r);
  catPool.add(key);
  used.set(key,Book.cashAdd(used.get(key)||0,r.diff.expense));
 }
 const categories=[...catPool];
 const monthOpts={'0':'بودجهٔ پیش‌فرض هر ماه',...Object.fromEntries([...months].sort((a,b)=>b-a).map(m=>[m,budgetLabel(m)+(m===current?' · این ماه':'')]))};
 const capOf=c=>isDef?(s.defaultBudgets?.[c]??null):Finance.effectiveBudget(s,month,c);
 show('بودجهٔ ماهانه','<p class="rt">مبالغ به تومان. برای حذف سقف یک دسته، مبلغ ۰ ثبت کنید یا دکمهٔ حذف سقف را بزنید.</p>'+
 select('budgetMonth','ماه',monthOpts,String(month))+
 (!isDef?'<button type="button" id="copyPrevBudget" class="secondary full mt">کپی بودجه از ماه قبل</button>':'')+
 categories.map(c=>{
  const spent=used.get(c)||0,cap=capOf(c);
  if(!spent&&!cap)return '';
  const pace=cap?Finance.budgetPace(spent,cap,isDef?current:month,now):null;
  const meterCls=pace?.status==='over'?'over':pace?.status==='warn'?'warn':pace?.status==='fast'?'fast':'';
  const avg=avg3m.get(c)||0;
  return '<div class="preview budgetCard"><div class="between"><b>'+esc(c)+'</b>'+(cap?'<small class="'+(meterCls==='over'?'neg':meterCls==='warn'?'attention':'')+'">'+esc(pace.label)+' · '+fa(Math.round(pace.pct))+'٪</small>':'')+'</div>'+
   row(money(spent)+' هزینه',cap?'سقف '+money(cap):'بدون سقف')+
   (avg?row('میانگین ۳ ماه قبل',money(avg)+' تومان'):'')+
   (cap?'<div class="meter '+meterCls+'"><span style="width:'+Math.min(100,Math.max(2,Math.round(pace.pct)))+'%"></span></div>'+
    row('ماندهٔ بودجه',signed(Book.cashAdd(cap,-spent)))+
    '<button type="button" class="plain neg" data-clear-budget="'+esc(c)+'">حذف سقف</button>':'')+'</div>';
 }).join('')+
 '<form id="budget" class="mt"><label>دسته<input required name="category" list="budgetCats" maxlength="40"></label><datalist id="budgetCats">'+categories.map(c=>'<option>'+esc(c)+'</option>').join('')+
 '</datalist>'+number('amount','سقف ماهانه (۰ برای حذف سقف)')+'<p class="neg" id="problem"></p><button class="primary full mt">ذخیرهٔ بودجه</button></form>');
 const picker=$('dialog [name=budgetMonth]');
 if(picker)picker.onchange=()=>budgetView(Number(picker.value));
 if($('#copyPrevBudget'))$('#copyPrevBudget').onclick=async()=>{
  const prevM=month-1,batch=[];
  for(const c of categories){
   const cap=Finance.effectiveBudget(s,prevM,c);
   if(cap>0&&capOf(c)!==cap)batch.push({id:crypto.randomUUID(),kind:'budget',at:atNow(),month,category:c,amount:cap});
  }
  if(!batch.length)return toast('بودجه‌ای برای کپی از ماه قبل یافت نشد.');
  try{await save([...record.events,...batch]);render();budgetView(month);toast(fa(batch.length)+' سقف کپی شد.')}catch(e){toast(e.message)}
 };
 const removeCap=category=>confirm('تأیید حذف سقف',esc(category)+' · '+(isDef?'پیش‌فرض هر ماه':budgetLabel(month))+'<br>با ثبت صفر، سقف این دسته حذف خواهد شد. هزینه‌های قبلی تغییری نمی‌کنند.',async()=>{
  await save([...record.events,{id:crypto.randomUUID(),kind:'budget',at:atNow(),month,category,amount:0}]);
  render();budgetView(month);
 });
 modal.querySelectorAll('[data-clear-budget]').forEach(b=>b.onclick=()=>{
  removeCap(b.dataset.clearBudget);
 });
 const f=$('#budget');
 Finance.attachAmountHelper(f.elements.amount,f);
 f.onsubmit=async ev=>{
  ev.preventDefault();
  try{
   const category=f.elements.category.value.trim(),rawVal=Finance.cleanNumText(f.elements.amount.value);
   const amount=rawVal==='0'?0:parse(f.elements.amount.value);
   if(amount===0)return removeCap(category);
   await save([...record.events,{id:crypto.randomUUID(),kind:'budget',at:atNow(),month,category,amount}]);
   render();budgetView(month);
  }catch(e){if($('#problem'))$('#problem').textContent=e.message}
 };
}
function expenseCategory(e){
 const raw=e.category||(e.kind==='payment'?'سود وام':e.kind==='transfer'?'کارمزد':e.kind==='expense'?'بدون دسته':types[e.kind]);
 return e.kind==='expense'||e.kind==='income'?Finance.resolveCategory(all?.state,e.kind,raw):raw;
}
