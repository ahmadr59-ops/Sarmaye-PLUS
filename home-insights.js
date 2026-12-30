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
  if(hidden)return '<div class="mask249" aria-hidden="true">•••••</div>';
  if(!plan.week)return '';
  if(!plan.dues.length)return '<p class="quiet249">تا ۷ روز آینده قسط یا هزینهٔ تکراری ندارید</p>';
  let value=Book.toRials(plan.cash);
  const points=[{value,label:'نقد امروز',slot:0}];
  for(const d of plan.dues){
   value-=Book.toRials(d.left);
   const gap=Math.max(0,d.gap),last=points.at(-1);
   if(last.gap===gap)last.value=value;
   else points.push({value,gap,slot:gap+1,label:gap?date(d.date):'تا امروز'});
  }
  const first=points.find(p=>p.value<0n);
  const max=Math.max(Number(points[0].value),0),min=Math.min(Number(value),0);
  const y=v=>7+44*(max-Number(v))/(max-min||1),x=p=>306-36.5*p.slot;
  const line=points.map((p,i)=>(i?'H':'M')+x(p)+(i?'V':' ')+y(p.value)).join(' ')+'H8';
  const zero=y(0);
  const status=first?'شروع کسری · '+(first===points[0]?'امروز':first.label):value===0n?'ماندهٔ نهایی صفر است':'ماندهٔ ۷ روز آینده';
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
  return '<div class="curve248"><div class="row248 forecast249"><span>'+status+'</span><strong class="'+(first?'loss249':'')+'">'+
   (value<0n?'کسری نهایی ':'')+exact(value)+'</strong></div>'+
   '<div class="plot249" role="group" aria-label="ماندهٔ ۷ روز آینده، بدون دریافت جدید">'+chart+dots+'</div><div class="axis249" aria-hidden="true">'+axis+'</div>'+
   '<details><summary><span>امروز</span><span>جزئیات پیش‌بینی '+I('next',14)+'</span><span>روز هفتم</span></summary>'+
   '<div class="steps248">بدون دریافت جدید · اقساط و هزینه‌های تکراری'+rows+'</div></details></div>';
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
 function card(now){
  const index=now.y*12+now.m-1;
  if(owner!==key||latest!==index||hidden){month=index;mode='expense';owner=key;latest=index}
  current=null;
  if(hidden)return '<div class="panel mask249" aria-hidden="true">•••••</div>';
  return '<section class="panel month248" id="month248" aria-label="عملکرد ماه">'+body(now)+'</section>';
 }
 function body(now){
  const today=month===latest,days=today?now.d:31;
  const head='<div class="row248"><h2>عملکرد ماه</h2><small>تومان</small></div>'+
   '<div class="months248"><button data-do="month248:prev" aria-label="ماه قبل" '+(month<=1301*12?'disabled':'')+'>‹</button>'+
   '<b aria-live="polite">'+title(month)+'</b><button data-do="month248:next" aria-label="ماه بعد" '+(today?'disabled':'')+'>›</button>'+
   (today?'':'<button data-do="month248:today">ماه جاری</button>')+'</div>';
  let prev;
  try{current=readMonth(month,days)}catch{current=null;return head+'<p>نمایش دقیق جمع این ماه ممکن نیست.</p>'}
  const a=current;
  if(!a.entries)return head+'<p class="rt">در این بازه درآمد یا هزینه‌ای ثبت نشده است.</p>';
  try{prev=readMonth(month-1,days)}catch{prev=null}
  const max=Math.max(a.income,a.expense);
  const delta=a.delta;
  function change(k){
   if(!prev?.entries)return '';
   const d=Book.toRials(a[k])-Book.toRials(prev[k]);
   if(!d)return '<small>بدون تغییر</small>';
   if(!prev[k]||k==='delta'&&(prev[k]<0||a[k]<0))
    return '<small>قبلاً '+(prev[k]<0?'کسری ':'')+money(Math.abs(prev[k]))+'</small>';
   return '<small><span aria-hidden="true">'+(d>0?'↑':'↓')+'</span> '+share(Math.abs(Number(d)),Math.abs(Number(Book.toRials(prev[k]))))+(d>0?' بیشتر':' کمتر')+'</small>';
  }
  const cards=metrics.map(k=>link('month248:'+k,'<span>'+labels[k]+I('next',14)+'</span><bdi>'+summaryAmount(a[k])+'</bdi>'+change(k),'metric248 '+k)).join('');
  const net='<div class="net248 '+(delta<0?'negative248':'')+'"><div class="row248"><b>'+(delta<0?'کسری':delta?'مازاد':'تراز')+' ماه</b><strong>'+money(Math.abs(delta))+'</strong></div>'+
   (max>0?bar(Math.min(a.income,a.expense),max):'')+
   '<div class="row248"><small>'+(delta<0?'هزینه معادل '+(a.income?share(a.expense,a.income)+' درآمد':'کل کسری · بدون درآمد'):a.income?'سهم مازاد از درآمد '+share(delta,a.income):'')+'</small>'+change('delta')+'</div></div>';
  const comparison=prev?.entries?'<div class="compare248">تغییر نسبت به '+(today?'۱ تا '+fa(Book.localDay(prev.scope.hi).d)+' ':'')+title(month-1)+'</div>':'';
  const tabs=['expense','income'].map(k=>'<button data-do="month248:tab:'+k+'" aria-pressed="'+(mode===k)+'">'+(k==='income'?'درآمدها':'هزینه‌ها')+'</button>').join('');
  const rows=a.groups[mode].map(({name,amount},i)=>{
   const [tone,icon]=categoryStyle(name);
   return link('month248:group:'+i,'<span class="row248"><b>'+I(icon,18)+esc(name)+'</b><span>'+money(amount)+' '+I('next',14)+'</span></span>'+
    bar(amount,a[mode])+'<small>'+share(amount,a[mode])+' از '+(mode==='income'?'درآمدها':'هزینه‌ها')+'</small>','group248 tone'+tone);
  });
  return head+net+'<div class="pair248">'+cards+'</div>'+comparison+
   '<div class="tabs248" role="group" aria-label="دسته‌بندی ماه">'+tabs+'</div>'+ (rows.slice(0,2).join('')||'<p class="rt">برای این گروه موردی ثبت نشده است.</p>')+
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
  if(b==='tab')mode=c;
  else month=Math.max(1301*12,Math.min(latest,b==='today'?latest:month+(b==='prev'?-1:1)));
  el.innerHTML=body(Book.localDay());
  (el.querySelector(b==='tab'?'[aria-pressed=true]':'[data-do="month248:'+b+'"]:enabled')||el.querySelector('button:enabled'))?.focus({preventScroll:true});
 }
 return {card,timeline,action,point};
})();
