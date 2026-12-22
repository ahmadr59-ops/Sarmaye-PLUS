'use strict';
function report(saved={}){
 const now=Date.now(),today=Book.localDay(now),day=Book.dayNumber(now),monthStart=Trial.dateOf({y:today.y,m:today.m-1,d:1});
 const modes={home:'همهٔ بخش‌ها',finance:'مالی',exchange:'صرافی',property:'املاک'};
 const units={IRT:'تومان',USD:'دلار',GOLD18:'گرم طلای ۱۸ عیار'};
 const presets={month1:'۱ ماه',month3:'۳ ماه',month6:'۶ ماه',month12:'۱ سال',nowMonth:'این ماه',previousMonth:'ماه قبل',last30:'۳۰ روز',customPeriod:'دلخواه'};
 const chips=(group,options)=>'<div class="chips" id="'+group+'">'+Object.entries(options).map(([id,n])=>'<button class="chip" id="'+id+'">'+n+'</button>').join('')+'</div>';
 const toggle=(id,value)=>{
  for(const b of $('#'+id).children){b.classList.toggle('on',b.id===value);b.setAttribute('aria-pressed',String(b.id===value))}
 };
 let scope=saved.scope||(Object.hasOwn(modes,page)?page:'home'),tab=saved.tab||'assetsTab',active=saved.active||'month1',unit=saved.unit||'IRT';
 const project=Score.index(all,blank),quotes={},pending=new Set();
 show('کارنامه مالی','<div id="score">'+
  '<div class="between scoreTop"><select id="scoreScope" aria-label="بخش کارنامه">'+Object.entries(modes).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select>'+
  '<small id="scoreRange"></small></div>'+chips('scoreTabs',{assetsTab:'وضعیت دارایی',performanceTab:'عملکرد مالی'})+
  chips('reportPeriods',presets)+'<div class="fieldPair" id="reportDates" hidden>'+dateInput('since','از تاریخ',monthStart)+dateInput('until','تا تاریخ')+'</div><div id="reportBody"></div></div>');
 const from=modal.querySelector('[name=since]'),to=modal.querySelector('[name=until]'),out=$('#reportBody'),filter=$('#scoreScope');
 const date=day=>stamp(Book.localDay(Score.at(day)));
 const note=(text,warn=false)=>'<p class="rt'+(warn?' attention':'')+'">'+text+'</p>';
 const percent=n=>hidden?'••••':n==null?'—':'<bdi dir="ltr">'+fa(n)+'٪</bdi>';
 const showAmount=(n,sign=false)=>{
  if(n==null)return '—';
  if(unit==='IRT')return sign?signed(n):money(n);
  const value=new Intl.NumberFormat('fa-IR',{maximumFractionDigits:unit==='USD'?2:4}).format(Math.abs(n));
  return hidden?'••••••':'<bdi dir="ltr">'+(n<0?'−':sign&&n>0?'+':'')+value+'</bdi>';
 };
 const moduleOf=r=>pageOf(r.kind);
 const has=k=>scope==='home'||scope===k;
 function warnings(r){
  const qty=Object.keys(names).filter(c=>r.s.qty[c]),missing=qty.filter(c=>!r.s.rates[c]),old=qty.filter(c=>r.s.rates[c]&&(!r.s.rateDates?.[c]||Book.dayNumber(r.s.rateDates[c])<r.end));
  return (r.uncertain?note(r.t.unknown?'خالص تقریبی است. اصل نامشخص وام از دارایی کسر نشده است.':'در بخشی از دوره اصل وام نامشخص بوده است.',true):'')+
   (has('exchange')&&missing.length?note('با بهای خرید، بدون نرخ برای '+missing.map(c=>names[c]).join('، '),true):'')+
   (has('exchange')&&old.length?note('با آخرین نرخ ثبت‌شدهٔ قبلی یا نمونه برای '+old.map(c=>names[c]).join('، '),true):'')+
   (r.first>r.start?note('سابقهٔ دفتر از '+date(r.first)+' شروع می‌شود. دوره ناقص است.'):'');
 }
 function mix(r){
  const {s}=r,groups=[],debts=[];
  function group(key,title,color,items,debt=false){
   const pairs=items.filter(([,n])=>n);
   if(!pairs.length)return;
   (debt?debts:groups).push({key,title,color,pairs,n:pairs.reduce((a,x)=>Book.cashAdd(a,x[1]),0)});
  }
  if(has('finance')){
   const accounts=role=>Object.keys(s.cash).filter(k=>!!s.investments?.[k]===role).map(k=>[s.accounts[k],s.cash[k]]);
   group('cash','موجودی حساب‌ها','#3058db',accounts(false));
   group('fund','سرمایه‌گذاری','#9150c1',accounts(true));
   group('loans','اصل وام‌ها','',Object.values(s.loans).map(l=>[l.name,l.principal]),true);
  }
  if(has('exchange')){
   group('fx','ارز','#058576',Object.keys(names).map(c=>[names[c],Book.fxValue(s,c)]));
   const orders=sign=>Object.entries(s.settlements).filter(([,n])=>n*sign>0).map(([k,n])=>[names[s.orders[k].currency],Math.abs(n)]);
   group('prepaid','مطالبات ارزی','#4796dc',orders(1));
   group('unpaid','بدهی ارزی','',orders(-1),true);
  }
  if(has('property')){
   const byPlace=get=>Object.keys(s.places).map(k=>[s.places[k],get(k)]);
   group('property','سهم من از املاک','#08769a',byPlace(k=>s.value[k]));
   group('claims','طلب از شریک','#d2941e',byPlace(k=>Math.max(0,-(s.partnerDue[k]||0))+(s.costDue?.[k]||0)));
   group('held','ودیعه‌های دریافتی','',byPlace(k=>s.held[k]),true);
   group('partners','بدهی به شریک','',byPlace(k=>Math.max(0,s.partnerDue[k])),true);
  }
  groups.sort((a,b)=>b.n-a.n);
  const gross=groups.reduce((a,g)=>Book.cashAdd(a,g.n),0),debt=debts.reduce((a,g)=>Book.cashAdd(a,g.n),0);
  const ratio=!hidden&&gross>0&&groups.every(g=>g.pairs.every(([,n])=>n>=0));
  let offset=0;
  const arcs=ratio?groups.map(g=>{
   const length=100*g.n/gross;
   const sector='<circle data-sector="'+g.key+'" cx="60" cy="60" r="48" pathLength="100" stroke="'+g.color+'" stroke-dasharray="'+length+' 100" stroke-dashoffset="'+(-offset)+'" />';
   offset+=length;return sector;
  }).join(''):'';
  const detail=g=>'<details class="scorePart" id="part-'+g.key+'"><summary><span><i style="background:'+(g.color||'#c4525b')+'"></i>'+g.title+
   (ratio&&g.color?' <small>'+percent(g.n*100/gross)+'</small>':'')+'</span><b>'+money(g.n)+'</b></summary>'+
   g.pairs.map(([k,n])=>row(esc(k),money(n))).join('')+'</details>';
  return '<section class="reportSection"><h3>ترکیب دارایی <small>تومان</small></h3>'+
   row('دارایی ناخالص',money(gross))+row('بدهی‌های مشخص',money(debt))+row('خالص',money(r.net))+
   (arcs?'<div class="scoreRing"><svg viewBox="0 0 120 120" aria-label="سهم هر گروه از دارایی ناخالص"><g fill="none" stroke-width="15" transform="rotate(-90 60 60)">'+arcs+'</g></svg><div>'+fa(groups.length)+'<small>گروه دارایی</small></div></div>':'')+
   groups.map(detail).join('')+(debts.length?'<h3>بدهی‌ها</h3>'+debts.map(detail).join(''):'')+'</section>';
 }
 function trend(points){
  if(hidden)return '';
  const valid=points.filter(p=>p.value!=null);
  if(!valid.length)return note('برای این بازه نرخ معتبر در دسترس نیست.',true);
  let min=Infinity,max=-Infinity;
  for(const p of valid){min=Math.min(min,p.value);max=Math.max(max,p.value)}
  const x=i=>points.length===1?160:6+308*i/(points.length-1);
  const y=v=>min===max?55:98-86*(v-min)/(max-min);
  let path='',dots='',gap=true;
  points.forEach(({value:v},i)=>{
   if(v==null){gap=true;return}
   const a=x(i).toFixed(2),b=y(v).toFixed(2);
   path+=(gap?'M':'L')+a+' '+b;
   if(gap&&points[i+1]?.value==null)dots+='<circle cx="'+a+'" cy="'+b+'" r="2"/>';
   gap=false;
  });
  const last=points.lastIndexOf(valid.at(-1));
  const svg='<svg viewBox="0 0 320 110" preserveAspectRatio="none" aria-hidden="true"><path d="M6 12H314 M6 55H314 M6 98H314" stroke="#dfe6f1" stroke-dasharray="3 3"/>'+
   '<path d="'+path+'" stroke="#057d83" stroke-width="2.3" fill="none" stroke-linejoin="round"/><g fill="#057d83">'+dots+'</g><circle id="scorePoint" cx="'+x(last)+'" cy="'+y(points[last].value)+'" r="4" fill="#234fd9" stroke="white"/></svg>';
  return '<div class="scorePlot" dir="ltr" data-min="'+min+'" data-max="'+max+'">'+svg+'<input type="range" id="scoreDay" aria-label="مرور روزهای نمودار" min="0" max="'+(points.length-1)+'" value="'+last+'"></div>'+
   '<div class="between" dir="ltr"><small>'+date(points[0].day)+'</small><small>'+date(points.at(-1).day)+'</small></div>'+
   '<div class="scoreRead" id="scoreRead"></div>'+
   (points.length>valid.length?note(fa(points.length-valid.length)+' روز بدون نرخ معتبر است. فاصله‌های نمودار برآورد نشده‌اند.'):'');
 }
 function assets(r){
  const rates=unit==='IRT'?null:quotes[unit]?.values||{},loading=unit!=='IRT'&&!quotes[unit];
  const {points,change,percent:pct}=Score.series(r,rates),end=points.at(-1)?.value;
  out.innerHTML=chips('scoreUnits',units)+
   '<section class="scoreHero"><small>خالص '+(scope==='home'?'دارایی':modes[scope])+' در پایان دوره · '+units[unit]+'</small><strong>'+showAmount(end)+'</strong>'+
   (loading?note('در حال دریافت قیمت‌های عمومی…'):end==null?note('نرخ معتبر پایان دوره موجود نیست.',true):
   change==null?note(r.uncertain?'تغییر دوره با اصل نامشخص وام قابل مقایسه نیست.':rates?'مانده یا نرخ ابتدای دوره موجود نیست.':'ماندهٔ ابتدای دوره موجود نیست.'):
   '<span>تغییر با مانده‌های مبنا &nbsp; '+showAmount(change,true)+(pct!=null?' · '+percent(pct):'')+'</span>')+'</section>'+
   (loading?'':trend(points))+
   (rates&&!loading?note('نرخ تبدیل '+units[unit]+' · TGJU'+(rates[r.end]?' · '+fa(rates[r.end])+' تومان':'')+(r.end===day&&quotes[unit]?.time?' · '+fd(quotes[unit].time,{hour:'2-digit',minute:'2-digit'}):'')):'')+
   warnings(r)+mix(r)+'<details><summary>مبنای محاسبه</summary>'+note('ماندهٔ پایان هر روز با آخرین ارزش ثبت‌شده در دفتر محاسبه می‌شود. تغییر از پایان روز قبل از بازه، شامل مانده‌های اولیه و جابه‌جایی بین بخش‌هاست و بازده سرمایه‌گذاری نیست. درصدها سهم از دارایی ناخالص هستند.')+
   note('دلار و طلای ۱۸ عیار با قیمت همان روز تبدیل می‌شوند. با انتخاب آن‌ها فقط فایل‌های عمومی قیمت دریافت می‌شود. ترکیب دارایی و عملکرد همیشه به تومان است.')+'</details>';
  toggle('scoreUnits',unit);
  for(const b of $('#scoreUnits').children){
   b.disabled=hidden&&b.id!=='IRT';
   b.onclick=()=>{unit=b.id;draw()};
  }
  for(const c of out.querySelectorAll('[data-sector]'))c.onclick=()=>{
   const el=$('#part-'+c.dataset.sector);el.open=true;el.scrollIntoView({block:'nearest'});
  };
  const slider=$('#scoreDay');
  if(slider){
   const plot=slider.parentElement,lo=+plot.dataset.min,hi=+plot.dataset.max;
   slider.oninput=()=>{
    const i=+slider.value,p=points[i],marker=$('#scorePoint');
    marker.style.display=p.value==null?'none':'';
    marker.setAttribute('cx',points.length===1?160:6+308*i/(points.length-1));
    marker.setAttribute('cy',lo===hi?55:98-86*(p.value-lo)/(hi-lo));
    $('#scoreRead').innerHTML=date(p.day)+' · '+(p.value==null?'بدون نرخ':showAmount(p.value)+' '+units[unit]);
    slider.setAttribute('aria-valuetext',$('#scoreRead').textContent);
   };
   const scrub=e=>{
    const box=plot.getBoundingClientRect();
    slider.value=Math.round(((e.clientX-box.left)*320/box.width-6)/308*(points.length-1));
    slider.oninput();
   };
   slider.onpointerdown=e=>{e.preventDefault();slider.setPointerCapture(e.pointerId);scrub(e)};
   slider.onpointermove=e=>{if(slider.hasPointerCapture(e.pointerId))scrub(e)};
   slider.oninput();
  }
  if(loading&&!pending.has(unit)){
   const code=unit;pending.add(code);
   Score.quotes(code,day).then(q=>{
    pending.delete(code);quotes[code]=q;
    if(unit===code&&tab==='assetsTab'&&out.isConnected&&modal.open&&!studioLocked&&filter===$('#scoreScope'))draw();
   });
  }
 }
 function performance(r,lo,hi){
  const {v,prev,t,rows}=r,categories=new Map();
  for(const e of rows)if(e.diff.expense){
   const c=expenseCategory(e);
   categories.set(c,Book.cashAdd(categories.get(c)||0,e.diff.expense));
  }
  const breakdown=[...categories].sort((a,b)=>b[1]-a[1]);
  const summary=(key,label)=>'<button class="metric" data-metric="'+key+'" '+(!v[key]?'disabled':'')+'><span>'+label+I('next',16)+'</span><b class="'+(key==='income'?'pos':'neg')+'">'+money(v[key])+'</b></button>';
  const categoryRow=([c,n],i)=>'<button class="reportCategory" data-category="'+i+'"><span>'+esc(c)+'</span><b>'+money(n)+'</b>'+I('next',16)+
     '<span class="meter"><span style="width:'+100*n/v.expense+'%"></span></span></button>';
  const netRent=Book.cashAdd(v.rent,-v.repair);
  const section=(name,body)=>'<section class="reportSection"><h3>'+name+'</h3>'+body+'</section>';
  const change=(title,n)=>n?row(title,signed(n)):'';
  const cash=(title,n)=>n?row(title,money(n)):'';
  out.innerHTML='<small>مبالغ به تومان · '+modes[scope]+'</small>'+
   '<div class="periodCard"><div class="metricPair">'+summary('income','درآمد')+summary('expense','هزینه')+'</div>'+
   row(v.saved<0&&!hidden?'کسری دوره':'مازاد درآمد و هزینه',signed(v.saved))+
   (v.income?row('نرخ پس‌انداز',percent(100*v.saved/v.income)):'')+'</div>'+
   (!rows.length?note('در این بازه ثبتی ندارید.'):'')+warnings(r)+
   (prev?'<details><summary>مقایسه با دورهٔ قبل</summary>'+note(date(2*r.start-r.end-1)+' تا '+date(r.start-1)+' · اختلاف با دورهٔ هم‌طول')+
    row('تغییر درآمد',signed(Book.cashAdd(v.income,-prev.income)))+row('تغییر هزینه',signed(Book.cashAdd(v.expense,-prev.expense)))+
    row('تغییر مازاد',signed(Book.cashAdd(v.saved,-prev.saved)))+'</details>':note('برای مقایسه، سابقهٔ دورهٔ قبل کامل نیست.'))+
   (scope==='home'?section('چرا خالص دارایی تغییر کرد؟',row('مازاد درآمد و هزینه',signed(v.saved))+
    change('سود و زیان فروش ارز',v.gain)+change('تغییر سود محقق‌نشدهٔ ارز',v.fx)+change('تغییر ارزش املاک',v.property)+
    change('تغییر ارزش سرمایه‌گذاری',v.investment)+change('سایر آثار و تطبیق‌ها',v.other)+
    (v.opening?row('تغییر بدون ماندهٔ مبنا',signed(v.delta))+change('مانده‌های مبنا',v.opening):'')+row('کل تغییر ثبت‌شده',signed(v.net))+
    (v.other?note('سایر آثار شامل تفاوت ثبت‌های انتقالی، تسویه‌های خارج دفتر یا قسط بدون تفکیک اصل است.'):'')+
    '<button class="plain" id="scoreEffects">ریز تغییرات دوره</button>'):'')+
   (has('property')&&(v.rent||v.repair||t.property)?section('عملکرد املاک · سهم من',row('اجاره',money(v.rent))+row('هزینهٔ ملک',money(v.repair))+
    row('خالص اجاره',signed(netRent))+(t.property?row('نسبت خالص اجاره به ارزش پایان دوره',percent(netRent*100/t.property)):'')+change('ارزش‌گذاری ملک',v.property)):'')+
   (has('exchange')&&(v.gain||v.fx||t.foreign||scope==='exchange')?section('عملکرد ارز',row('سود و زیان فروش دوره',signed(v.gain))+
    row('تغییر سود محقق‌نشدهٔ دوره',signed(v.fx))+row('سود محقق‌نشدهٔ موجودی پایان دوره',signed(r.unrealized))):'')+
   (has('finance')&&(v.installments||v.proceeds||v.investment)?section('وام و سرمایه‌گذاری',cash('دریافت وام',v.proceeds)+cash('پرداخت اقساط',v.installments)+change('تغییر ارزش سرمایه‌گذاری',v.investment)):'')+
   (!hidden&&categories.size?section('هزینه‌ها به تفکیک دسته',breakdown.slice(0,4).map(categoryRow).join('')+
    (breakdown.length>4?'<details><summary>همهٔ دسته‌ها</summary>'+breakdown.slice(4).map((x,i)=>categoryRow(x,i+4)).join('')+'</details>':'')):'')+
   '<details class="reportSection"><summary>روش محاسبه</summary>'+note('اصل وام و ودیعه درآمد یا هزینه نیستند. از قسط فقط سود مشخص در هزینه می‌آید. سود فروش ارز جداست. درآمد و هزینه بر اساس بخش ثبت رویداد گزارش می‌شوند. اجاره و هزینهٔ ملک در جمع بالا آمده‌اند. نسبت اجاره برای همین دوره است و سالانه نشده است.')+'</details>';
  const back=()=>report({lo,hi,active,scope,tab,unit});
  const open=(metric,label,category)=>list('home',{lo,hi,metric,label,category,back,section:scope});
  for(const el of out.querySelectorAll('[data-metric]'))el.onclick=()=>open(el.dataset.metric,el.dataset.metric==='income'?'درآمد':'هزینه');
  for(const el of out.querySelectorAll('[data-category]'))el.onclick=()=>{
   const category=breakdown[Number(el.dataset.category)][0];open('expense',category,category);
  };
  if($('#scoreEffects'))$('#scoreEffects').onclick=()=>open('net','تغییرات خالص');
 }
 function draw(){
  if(studioLocked||!out.isConnected)return;
  toggle('scoreTabs',tab);toggle('reportPeriods',active);
  $('#reportDates').hidden=active!=='customPeriod';
  $('#scoreRange').textContent='';
  try{
   const lo=parseDay(from.value),hi=parseDay(to.value),start=Book.dayNumber(lo),end=Book.dayNumber(hi);
   if(start>end||end>day)throw Error('بازهٔ گزارش را تا امروز انتخاب کنید.');
   $('#scoreRange').innerHTML=date(start)+' تا '+date(end);
   const r=project(start,end,scope,moduleOf);
   if(r.first==null||end<r.first){out.innerHTML=note('تا پایان این بازه سابقه‌ای در دفتر ندارید.');return}
   if(tab==='assetsTab')assets(r);else performance(r,lo,hi);
  }catch(e){out.textContent=e.message}
 }
 function set(lo,hi,k){
  for(const [el,at] of [[from,lo],[to,hi]]){const {y,m,d}=Book.localDay(at);el.value=[y,m,d].join('/')}
  active=k;draw();
 }
 function preset(k){
  if(k==='customPeriod'){active=k;draw();return}
  if(k==='last30')return set(Score.at(day-29),now,k);
  if(k==='nowMonth')return set(monthStart,now,k);
  if(k==='previousMonth'){
   const last=monthStart-86400000,{y,m}=Book.localDay(last);
   return set(Trial.dateOf({y,m:m-1,d:1}),last,k);
  }
  const idx=today.y*12+today.m-1-Number(k.slice(5)),y=Math.floor(idx/12),m=idx%12;
  const start=Trial.dateOf({y,m,d:Math.min(today.d,Book.days(y,m+1))})+86400000;
  set(start,now,k);
 }
 filter.value=scope;filter.onchange=()=>{scope=filter.value;draw()};
 for(const b of $('#scoreTabs').children)b.onclick=()=>{tab=b.id;draw()};
 for(const k in presets)$('#'+k).onclick=()=>preset(k);
 from.onchange=to.onchange=draw;
 if(saved.lo)set(saved.lo,saved.hi,active);else preset(active);
}
