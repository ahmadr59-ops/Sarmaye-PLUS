'use strict';
// A read-only view over the same resolved ledger rows and liquidity schedule as the reports.
const HomeInsights=(()=>{
 const title=n=>JALALI_MONTHS[n%12]+' '+fa(Math.floor(n/12)).replaceAll('٬','');
 const date=d=>fa(d.d)+' '+JALALI_MONTHS[d.m-1];
 const metrics=['income','expense'],labels={income:'درآمد',expense:'هزینه'};
 function timeline(plan){
  if(hidden||!plan.week||!plan.dues.length)return '';
  let value=Book.toRials(plan.cash);
  const points=[{value,label:'نقد امروز'}];
  for(const d of plan.dues){
   value-=Book.toRials(d.left);
   const gap=Math.max(0,d.gap),last=points.at(-1);
   if(last.gap===gap)last.value=value;
   else points.push({value,gap,label:gap?date(d.date):'تا امروز'});
  }
  const first=points.find(p=>p.value<0n);
  const max=Math.max(...points.map(p=>Number(p.value)),0),min=Math.min(Number(value),0);
  const y=v=>18+56*(max-Number(v))/(max-min||1),x=p=>p.gap==null?308:280-37*p.gap;
  const line=points.map((p,i)=>(i?'H':'M')+x(p)+(i?'V':' ')+y(p.value)).join(' ')+'H8';
  const zero=y(0);
  const unit=Math.max(max,-min)>=1e7?1e7:Math.max(max,-min)>=1e4?1e4:10;
  const unitName=unit===1e7?'میلیون':unit===1e4?'هزار':'تومان';
  const ticks=points.map((p,i)=>{
   const n=Number(p.value)/unit;
   if(i===0||Math.abs(n)>999||Math.round(n*10)/10!==n||i>1&&x(points[i-1])-x(p)<50&&i!==points.length-1)return '';
   return '<text x="'+Math.max(33,x(p)-19)+'" y="'+(y(p.value)-5)+'" fill="'+(n<0?'#ffcdbe':'white')+'" font-size="16" text-anchor="middle" direction="ltr">'+fa(n)+'</text>';
  }).join('');
  const caption=first?'شروع کسری · '+(first===points[0]?'امروز':first.label):value===0n?'ماندهٔ پایان هفته صفر است':'پوشش کامل پرداخت‌ها';
  const rows=points.map((p,i)=>{
   const n=p.value<0n?-p.value:p.value,amount=fa(Number(n/10n))+(n%10n?'٫'+fa(Number(n%10n)):'');
   return '<div class="row248"><span>'+p.label+'</span><b>'+(p.value<0n?'کسری ':'')+amount+' تومان</b></div>';
  }).join('');
  return '<details class="curve248"><summary><span class="row248"><b>ماندهٔ ۷ روز آینده</b><span class="tag248 '+(first?'low248':'')+'">'+caption+'</span></span>'+
   '<svg aria-hidden="true" viewBox="0 0 320 88" width="100%"><path d="'+line+'V'+zero+'H308Z" fill="#6ef9cf" opacity=".14"/>'+
   '<text x="11" y="'+(zero-3)+'" fill="white" font-size="16">۰</text><path d="M8 '+zero+'H308" stroke="#a8d7ce" stroke-dasharray="4 4"/><path d="'+line+'" stroke="#83efd0" stroke-width="3" stroke-linejoin="round" fill="none"/>'+
   points.map(p=>'<circle cx="'+x(p)+'" cy="'+y(p.value)+'" r="4.5" stroke="#08483e" stroke-width="2" fill="'+(p.value<0n?'#ffac94':'white')+'"/>').join('')+ticks+'</svg>'+
   '<span class="row248"><span>امروز</span><span>مانده‌ها · '+unitName+' '+I('next',14)+'</span><span>روز هفتم</span></span></summary>'+
   '<div class="steps248">بدون دریافت جدید · اقساط و هزینه‌های تکراری'+rows+'</div></details>';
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
  if(hidden)return '';
  return '<section class="panel month248" id="month248" aria-label="عملکرد ماه">'+body(now)+'</section>';
 }
 function body(now){
  const today=month===latest,days=today?now.d:31;
  const head='<div class="row248"><h2>عملکرد ماه</h2><small>تومان</small></div>'+
   '<div class="months248"><button data-do="month248:prev" aria-label="ماه قبل" '+(month<=1301*12?'disabled':'')+'>‹</button>'+
   '<b aria-live="polite">'+title(month)+'</b><button data-do="month248:next" aria-label="ماه بعد" '+(today?'disabled':'')+'>›</button>'+
   '<button data-do="month248:today" '+(today?'disabled':'')+'>ماه جاری</button></div>';
  let prev;
  try{current=readMonth(month,days)}catch{current=null;return head+'<p>نمایش دقیق جمع این ماه ممکن نیست.</p>'}
  const a=current;
  if(!a.entries)return head+'<p class="rt">در این بازه درآمد یا هزینه‌ای ثبت نشده است.</p>';
  try{prev=readMonth(month-1,days)}catch{prev=null}
  const max=Math.max(a.income,a.expense);
  const cards=metrics.map(k=>link('month248:'+k,'<span>'+labels[k]+I('next',14)+'</span><bdi>'+summaryAmount(a[k])+'</bdi>'+bar(a[k],max),'metric248 '+k)).join('');
  const delta=a.delta;
  const comparison=prev?.entries?'<div class="compare248">در مقایسه با '+(today?'۱ تا '+fa(Book.localDay(prev.scope.hi).d)+' ':'')+title(month-1)+
   '<div class="row248">'+metrics.map(k=>{
    const d=Book.toRials(a[k])-Book.toRials(prev[k]);
    return '<span>'+labels[k]+' '+(!d?'بدون تغییر':!prev[k]?'از صفر':share(Math.abs(Number(d)),Number(Book.toRials(prev[k])))+(d>0?' بیشتر':' کمتر'))+'</span>';
   }).join('')+'</div></div>':'';
  const tabs=['expense','income'].map(k=>'<button data-do="month248:tab:'+k+'" aria-pressed="'+(mode===k)+'">'+(k==='income'?'درآمدها':'هزینه‌ها')+'</button>').join('');
  const rows=a.groups[mode].map(({name,amount},i)=>link('month248:group:'+i,
   '<span class="row248"><b>'+esc(name)+'</b><span>'+money(amount)+' '+I('next',14)+'</span></span>'+bar(amount,a[mode])+
   '<small>'+share(amount,a[mode])+' از '+(mode==='income'?'درآمدها':'هزینه‌ها')+'</small>','group248 tone'+i%3));
  return head+'<div class="pair248">'+cards+'</div><div class="row248 net248 '+(delta<0?'negative248':'')+'"><b>'+(delta<0?'کسری':delta?'مازاد':'تراز')+' ماه</b><strong>'+money(Math.abs(delta))+'</strong></div>'+
   (delta>0&&a.income?'<small>سهم مازاد از درآمد '+share(delta,a.income)+'</small>':'')+comparison+
   '<div class="tabs248" role="group" aria-label="دسته‌بندی ماه">'+tabs+'</div>'+ (rows.slice(0,3).join('')||'<p class="rt">برای این گروه موردی ثبت نشده است.</p>')+
   (rows.length>3?'<details><summary>مشاهدهٔ '+fa(rows.length-3)+' دستهٔ دیگر</summary>'+rows.slice(3).join('')+'</details>':'');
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
 return {card,timeline,action};
})();
