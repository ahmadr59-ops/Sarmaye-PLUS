'use strict';
// A read-only view over the same resolved ledger rows and liquidity schedule as the reports.
const HomeInsights=(()=>{
 const title=n=>JALALI_MONTHS[n%12]+' '+fa(Math.floor(n/12)).replaceAll('٬','');
 const date=d=>fa(d.d)+' '+JALALI_MONTHS[d.m-1];
 const metrics=['income','expense'],labels={income:'درآمد',expense:'هزینه'};
 // Projection is read-only. Keep exact rial balances even when a subtotal exceeds safe tomans.
 function exact(v){
  const n=v<0n?-v:v;
  return fa(Number(n/10n))+(n%10n?'٫'+fa(Number(n%10n)):'');
 }
 function timeline(plan){
  if(hidden)return '';
  if(!plan.week)return '<small>پیش‌بینی در دسترس نیست</small>';
  if(!plan.dues.length)return '<p class="quiet249">تا ۷ روز آینده قسط یا هزینهٔ تکراری ندارید</p>';
  let value=Book.toRials(plan.cash);
  const points=[{value,label:'نقد امروز',slot:0}];
  for(const d of plan.dues){
   value-=Book.toRials(d.left);
   const gap=Math.max(0,d.gap),last=points.at(-1);
   if(last.gap===gap)last.value=value;
   else points.push({value,gap,slot:gap+1,label:gap?date(d.date):'سررسید امروز و قبل'});
  }
  const first=points.find(p=>p.value<0n);
  const max=Math.max(Number(points[0].value),0),min=Math.min(Number(value),0);
  const y=v=>7+44*(max-Number(v))/(max-min||1),x=p=>306-36.5*p.slot;
  const line=points.map((p,i)=>(i?'H':'M')+x(p)+(i?'V':' ')+y(p.value)).join(' ')+'H8';
  const zero=y(0);
  const status=first?'اولین کمبود · '+(first===points[0]||!first.gap?'امروز':first.label):'مانده پس از پرداخت‌ها';
  const path='<path d="'+line+'V'+zero+'H306Z" fill="currentColor" opacity=".16"/><path d="'+line+'" stroke="currentColor" stroke-width="3" fill="none"/>';
  const key=first?.gap>0?first:points.at(-1);
  const extra=points.find(p=>p.gap>0&&Math.abs(p.slot-key.slot)>=4);
  const axis=[key,extra].filter(p=>p?.gap>0).map(p=>'<span class="date249" style="left:'+Math.max(14,Math.min(83,x(p)/3.2))+'%">'+p.label+'</span>').join('');
  const chart='<span class="zero249" style="top:'+zero/.58+'%">۰</span><svg aria-hidden="true" viewBox="0 0 320 58" preserveAspectRatio="none">'+
   '<clipPath id="below249"><rect width="320" y="'+zero+'" height="58"/></clipPath>'+
   '<path d="M5 '+zero+'H315" stroke="#d1ede9" stroke-dasharray="4 4"/>'+
   '<clipPath id="above249"><rect width="320" height="'+zero+'"/></clipPath><g clip-path="url(#above249)" color="#88efd4">'+path+'</g><g clip-path="url(#below249)" color="#ffac94">'+path+'</g></svg>';
  const desc=p=>p.label+' · '+(p.value<0n?'کسری ':'')+exact(p.value)+' تومان';
  const dots=points.map((p,i)=>'<button type="button" class="dot249'+(p.value<0n?' below249':'')+(p===first?' first249':'')+'" data-do="point249:'+i+'" aria-label="'+desc(p)+'" style="left:'+x(p)/3.2+'%;top:'+y(p.value)/.58+'%"></button>').join('');
  const rows=points.map(p=>'<div class="row248"><span>'+p.label+'</span><b>'+(p.value<0n?'کسری ':'')+exact(p.value)+' تومان</b></div>').join('');
  return '<div class="curve248"><div class="row248 planned251"><span>پرداخت‌های ۷ روز آینده</span><b>'+summaryAmount(plan.week.dueSum)+'</b></div><div class="row248 forecast249 '+(first?'low250':'')+'"><span>'+status+'</span><strong class="'+(first?'loss249':'')+'">'+
   (value<0n?'کسری هفته ':'')+summaryAmount(Math.abs(plan.week.cashLessDues))+'</strong></div>'+
   '<details><summary><span>بدون دریافتی‌های آینده</span><b>جزئیات پرداخت‌ها '+I('next',14)+'</b></summary><div class="graph250">'+(points.length>2?'<div class="plot249" role="group" aria-label="ماندهٔ ۷ روز آینده، بدون دریافت جدید">'+chart+dots+'</div><div class="axis249" aria-hidden="true">'+axis+'</div>'+
   '<div class="row248"><span>امروز</span><span>روز هفتم</span></div>':'')+
   '<div class="steps248">مانده پس از کسر اقساط و هزینه‌های تکراری'+rows+'</div></div></details></div>';
 }
 function point(i){
  const box=document.querySelector('.curve248 details');
  if(!box||hidden)return;
  box.open=true;
  const rows=box.querySelectorAll('.steps248 .row248');
  rows.forEach((r,j)=>r.classList.toggle('picked249',j===+i));
  if(rows[i]){rows[i].tabIndex=-1;rows[i].focus({preventScroll:true});rows[i].scrollIntoView({block:'nearest'})}
 }

 function range(n,day){
  const y=Math.floor(n/12),m=n%12;
  const at=d=>Trial.dateOf({y,m,d});
  return {lo:at(1),hi:at(Math.min(day,Book.days(y,m+1)))};
 }
 function readMonth(n,day){
  const scope=range(n,day),start=Book.dayNumber(scope.lo),end=Book.dayNumber(scope.hi);
  const total={income:0n,expense:0n},groups={income:new Map(),expense:new Map()};
  let entries=0;
  for(const e of all.rows){
   if(!e.diff.income&&!e.diff.expense)continue;
   const d=Book.dayNumber(e.at);
   if(d<start||d>end)continue;
   entries++;
   for(const k of metrics)if(e.diff[k]){
    const v=Book.toRials(e.diff[k]),name=expenseCategory(e),map=groups[k];
    map.set(name,(map.get(name)||0n)+v);total[k]+=v;
   }
  }
  const ranked=k=>Array.from(groups[k],([name,v])=>({name,amount:Book.fromRials(v)})).sort((a,b)=>b.amount-a.amount);
  return {scope,entries,income:Book.fromRials(total.income),expense:Book.fromRials(total.expense),
   delta:Book.fromRials(total.income-total.expense),groups:{income:ranked('income'),expense:ranked('expense')}};
 }
 const bar=(val,max)=>'<span class="track248" aria-hidden="true"><i style="width:'+Math.min(100,max?100*val/max:0)+'%"></i></span>';
 function share(v,total){
  if(!total)return '—';
  const pct=v/total*100;
  return pct>0&&pct<1?'کمتر از ۱٪':fa(Math.round(pct*10)/10)+'٪';
 }
 let month,mode='expense',owner,latest,current;
 const metricName=v=>v<0?'کسری':v>0?'مازاد':'تراز';
 const figure=v=>'<bdi dir="ltr">'+summaryAmount(v).replaceAll('٬','٬<wbr>')+'</bdi>';
 function card(now){
  const index=now.y*12+now.m-1;
  if(owner!==key||latest!==index||hidden){month=index;mode='expense';owner=key;latest=index}
  current=null;
  if(hidden)return '<section class="hero dailyHero mask250"><h2>عملکرد ماه</h2>•••••</section>';
  return '<section class="hero dailyHero month250" id="month248" aria-label="عملکرد ماه">'+body(now)+'</section>';
 }
 function selector(now){
  const today=month===latest;
  return '<div class="row248 select250"><h2>عملکرد ماه</h2><div class="nav250">'+
   '<button data-do="month248:prev" aria-label="ماه قبل" '+(month<=1301*12?'disabled':'')+'>‹</button>'+
   '<button data-do="month248:pick" aria-expanded="false" aria-controls="period250"><b aria-live="polite">'+title(month)+'</b> ⌄</button>'+
   '<button data-do="month248:next" aria-label="ماه بعد" '+(today?'disabled':'')+'>›</button></div>'+
   (today?'<span>'+(now.d===1?'۱':'۱ تا '+fa(now.d))+' '+JALALI_MONTHS[now.m-1]+' · تومان</span>':'<button data-do="month248:today">ماه جاری</button><span>تومان</span>')+'</div>'+
   '<div id="period250" hidden></div>';
 }
 function picker(){
  const box=$('#period250'),toggle=$('[data-do="month248:pick"]');
  box.hidden=!box.hidden;
  toggle.setAttribute('aria-expanded',String(!box.hidden));
  if(box.hidden)return;
  const year=Math.floor(month/12),lastYear=Math.floor(latest/12);
  const option=(n,text,on)=>'<option value="'+n+'" '+(on?'selected':'')+'>'+text+'</option>';
  let years='';
  for(let n=lastYear;n>=1301;n--)years+=option(n,fa(n).replaceAll('٬',''),n===year);
  box.innerHTML='<select aria-label="سال شمسی">'+years+'</select><select aria-label="ماه شمسی"></select>'+link('month248:apply','نمایش');
  const [ys,ms]=box.querySelectorAll('select');
  const update=()=>{
   const limit=+ys.value===lastYear?latest%12:11;
   const selected=Math.min(limit,ms.options.length?+ms.value:month%12);
   ms.innerHTML=JALALI_MONTHS.slice(0,limit+1).map((m,n)=>option(n,m,n===selected)).join('');
  };
  ys.onchange=update;update();ys.focus();
 }
 function body(now){
  const today=month===latest,days=today?now.d:31;
  const head=selector(now);
  let prev;
  try{current=readMonth(month,days)}catch{current=null;return head+'<p>نمایش دقیق جمع این ماه ممکن نیست.</p>'}
  const a=current;
  if(!a.entries){
   try{prev=readMonth(month-1,31)}catch{prev=null}
   return head+'<p>در این ماه درآمد یا هزینه‌ای ثبت نشده است.</p>'+
    (prev?.entries?link('month248:prev',metricName(prev.delta)+' '+title(month-1)+' · '+figure(Math.abs(prev.delta))+' تومان '+I('next',16),'prior250'):'')+
    (today?link('add','ثبت اولین درآمد یا هزینه '+I('add',18),'start250'):'');
  }
  try{prev=readMonth(month-1,days)}catch{prev=null}
  const delta=a.delta,max=Math.max(a.income,a.expense),loss=delta<0;
  const base=(today?'۱ تا '+fa(Book.localDay(prev?.scope.hi||a.scope.hi).d)+' ':'')+title(month-1);
  function change(k){
   if(!prev?.entries)return '';
   const d=Book.toRials(a[k])-Book.toRials(prev[k]);
   if(!d)return 'بدون تغییر';
   if(!prev[k])return 'از صفر';
   return share(Math.abs(Number(d)),Math.abs(Number(Book.toRials(prev[k]))))+(d>0?' بیشتر':' کمتر');
  }
  const diff=prev?.entries?Book.toRials(delta)-Book.toRials(prev.delta):null;
  function compare(){
   if(diff==null)return '';
   if(!diff)return 'بدون تغییر نسبت به '+base;
   if(!delta||!prev.delta||Math.sign(delta)!==Math.sign(prev.delta))
    return 'در '+base+(prev.delta?' '+figure(Math.abs(prev.delta))+' تومان '+metricName(prev.delta)+' داشتید':' درآمد و هزینه برابر بود');
   const less=loss?diff>0n:diff<0n;
   const abs=diff<0n?-diff:diff;
   const amount=(displayPrefs().exact?exact(abs):abs<10n?'کمتر از یک':fa(Number((abs+5n)/10n)))+' تومان';
   return metricName(delta)+' '+amount+(less?' کمتر':' بیشتر')+' از '+base;
  }
  const comparison=compare();
  const cards=metrics.map(k=>link('month248:'+k,'<span>'+labels[k]+I('next',14)+'</span>'+figure(a[k])+bar(a[k],max),'metric250 '+k)).join('');
  const net='<div class="net250 '+(loss?'deficit250':'')+'"><h2>'+(loss?'هزینه بیشتر از درآمد':delta?'مازاد درآمد بر هزینه':'درآمد و هزینه برابر است')+'</h2>'+
   '<strong>'+figure(Math.abs(delta))+' <small>تومان</small></strong></div>';
  const portion=delta>0&&a.income?share(delta,a.income):'';
  const breakdown=portion?'سهم مازاد از درآمد '+portion:'';
  // Reuse the displayed share. No second ratio or estimate for a sub-percent value.
  const percent=digits(portion).replace(/٪$/,'');
  const gauge=/^\d+(?:\.\d+)?$/.test(percent)?
   '<div class="surplusRing" aria-hidden="true" style="--portion:'+percent+'%"><b>'+portion+'</b><small>سهم مازاد</small></div>':'';
  return head+'<div class="monthStats"><div>'+net+'<div class="pair250">'+cards+'</div></div>'+gauge+'</div>'+
   (comparison?'<div class="compare251">'+comparison+'</div>':'')+
   '<details class="info250"><summary><span>'+breakdown+'</span><b>جزئیات ماه '+I('next',14)+'</b></summary>'+
   (prev?.entries?'<p>تغییر نسبت به '+base+'</p>':'')+
   metrics.map(k=>'<div class="row248"><span>'+labels[k]+'</span><b>'+money(a[k])+' تومان</b>'+(prev?.entries?'<span>'+change(k)+'</span>':'')+'</div>').join('')+
   '<div class="row248"><span>'+metricName(delta)+' ماه</span><b>'+money(Math.abs(delta))+' تومان</b></div></details>';
 }

 function groups(){
  return hidden?'':'<section class="panel month248" id="categories250" aria-label="دسته‌بندی ماه" '+(!current?.entries?'hidden':'')+'>'+groupBody()+'</section>';
 }
 function groupBody(){
  const a=current;
  if(!a?.entries)return '';
  const tabs=['expense','income'].map(k=>'<button data-do="month248:tab:'+k+'" aria-pressed="'+(mode===k)+'">'+(k==='income'?'درآمدها':'هزینه‌ها')+'</button>').join('');
  const rows=a.groups[mode].map(({name,amount},i)=>{
   const [tone,icon]=categoryStyle(name);
   return link('month248:group:'+i,'<span class="row248"><b>'+I(icon,18)+esc(name)+' · '+share(amount,a[mode])+'</b><span>'+figure(amount)+' '+I('next',14)+'</span></span>'+
    bar(amount,a[mode]),'group248 tone'+tone);
  });
  return '<div class="row248"><h2>'+(mode==='income'?'منابع درآمد':'بیشترین هزینه‌ها')+'<small>'+title(month)+' · تومان</small></h2><div class="tabs248" role="group" aria-label="دسته‌بندی ماه">'+tabs+'</div></div>'+
   (rows.slice(0,2).join('')||'<p class="rt">برای این گروه موردی ثبت نشده است.</p>')+
   (rows.length>2?'<details><summary>مشاهدهٔ '+fa(rows.length-2)+' دستهٔ دیگر</summary>'+rows.slice(2).join('')+'</details>':'');
 }

 // Category identity does not depend on the selected month or rank.
 function categoryStyle(name){
  const known=[[/خانه|مسکن|اجاره/,'home'],[/خوراک|خواربار|خرید/,'cart249'],[/حمل|خودرو|سفر/,'car249'],[/درمان|پزشک/,'care249'],[/خانواده/,'family249'],[/آموزش|شهریه/,'study249'],[/حقوق|دستمزد/,'finance']];
  const i=known.findIndex(([r])=>r.test(name));
  if(i>=0)return [i,known[i][1]];
  let hash=0;
  for(const c of name)hash=(hash*31+c.codePointAt(0))>>>0;
  if(name==='بدون دسته'||name==='سایر')return [7,'list'];
  return [hash%known.length,'list'];
 }

 function action(b,c){
  const el=$('#month248');
  if(hidden||!el||page!=='home')return;
  if(metrics.includes(b)||b==='group'){
   const metric=b==='group'?mode:b,category=b==='group'?current.groups[mode][+c].name:null;
   return list('home',{...current.scope,metric,category,label:category||labels[metric],back:()=>modal.close()});
  }
  if(b==='pick')return picker();
  const groupsBox=$('#categories250');
  if(b==='tab')mode=c;
  else{
   if(b==='apply'){
    const [ys,ms]=$('#period250').querySelectorAll('select');
    month=Number(ys.value)*12+Number(ms.value);
   }else month=b==='today'?latest:month+(b==='prev'?-1:1);
   month=Math.max(1301*12,Math.min(latest,month));
   el.innerHTML=body(Book.localDay());
  }
  groupsBox.hidden=!current?.entries;
  groupsBox.innerHTML=groupBody();
  (b==='tab'?groupsBox.querySelector('[aria-pressed=true]'):
   el.querySelector('[data-do="month248:'+b+'"]:enabled')||el.querySelector('[data-do="month248:pick"]'))?.focus({preventScroll:true});
 }
 return {card,timeline,action,point,groups};
})();
