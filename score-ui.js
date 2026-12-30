'use strict';
function report(saved={}){
 show('کارنامه مالی','<div id="reportBody"></div>');
 if(!studioLocked)openCard(document.getElementById('reportBody'),saved,hidden,v=>{hidden=v;render()});
}
function openCard(host,saved,hidden,visibility){
const root=host.attachShadow({mode:'open'}),$=id=>root.getElementById(id);
root.innerHTML=`<link rel="stylesheet" href="./score.css?v=25.1">
<header><div class="wrap top">
 <div class="brand"><svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true"><rect x="1" y="1" width="38" height="38" rx="12" fill="#10364c"/><path d="M8 26l8-9 6 5 9-11" fill="none" stroke="#53e2c0" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 11h7v7M10 29h20" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg><b>سرمایه <em>پلاس</em></b><span>۲۵٫۱</span></div>
 <div class="topActions"><span class="sample">${esc(bookLabel())}</span><button class="square" id="mask" data-action="mask" aria-label="پنهان‌کردن ارقام"></button><button class="square" id="settings" data-action="settings" aria-label="تنظیمات نمایش"></button><button class="square" id="exit" data-do="close" data-action="exit" aria-label="بستن کارنامه"></button></div>
</div></header>
<main class="wrap">
 <div class="titlebar"><h1>کارنامه مالی</h1><div class="tabs" id="tabs"></div><button class="date" data-action="custom" id="date"></button></div>
 <div id="app"></div>

</main>
<dialog id="sheet" aria-labelledby="sheetTitle"><div class="sheetTop"><h2 id="sheetTitle"></h2><button class="square" data-action="close" id="close" aria-label="بستن"></button></div><div id="sheetBody"></div></dialog>
`;
const book=all,index=Wealth.build(book,blank,r=>pageOf(r.kind)),quotes={},pending=new Set();
const modes={home:'همه',finance:'مالی',property:'املاک',exchange:'صرافی'};
const has=k=>scope==='home'||scope===k;
const connected=()=>host.isConnected&&modal.open&&!studioLocked&&book===all;
const last=Book.dayNumber(Date.now()),date=i=>Book.localDay(Score.at(i));
const days=()=>Array.from({length:end-start+1},(_,i)=>series[start+i]);
let categories=[],scope=saved.scope||(Object.hasOwn(modes,page)?page:'home');

const shapes={
eye:'M2 12Q12 -2 22 12Q12 26 2 12Z M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
off:'M3 3l18 18M8 6Q16 3 22 12l-3 4M15 18Q7 21 2 12l3-4M10 10a3 3 0 0 0 4 4',
adjust:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
calendar:'M7 3v4m10-4v4M3 10h18M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1',
down:'M6 9l6 6 6-6',left:'M14 6l-6 6 6 6',close:'M6 6l12 12M6 18L18 6',
home:'M3 10l9-7 9 7v9q0 2-2 2h-5v-7h-4v7H5q-2 0-2-2z',
fx:'M3 8h17l-4-4m5 12H4l4 4',bank:'M3 9l9-6 9 6H3Zm2 3v5m5-5v5m5-5v5m4-5v5M3 20h18',
fund:'M12 3a9 9 0 1 0 9 9h-9zM16 3a8 8 0 0 1 5 5h-5z',
claims:'M7 3h10q2 0 2 2v16l-4-2-3 2-3-2-4 2V5q0-2 2-2ZM8 8h8m-8 4h5',
debt:'M3 7q0-2 2-2h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2ZM3 10h18m-13 5h3',
gold:'M5 13l-3 6h10l-2-6zm9 0-2 6h10l-3-6zM10 5l-3 6h10l-3-6Z',
usd:'M17 7Q17 4 12 4C5 4 5 11 12 12S19 20 12 20Q7 20 7 17M12 2v20',
info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.3',
up:'M3 17l7-7 4 4 7-8m-6 0h6v6',fall:'M3 7l7 7 4-4 7 8m-6 0h6v-6',
income:'M3 15v3q0 3 3 3h12q3 0 3-3v-3M12 3v12m-5-5 5 5 5-5',
expense:'M3 15v3q0 3 3 3h12q3 0 3-3v-3M12 15V3m-5 5 5-5 5 5',
saved:'M3 8q0-3 3-3h11l-2-2M3 8q0 2 3 2h14v10H5q-2 0-2-2ZM20 13h-5v4h5',
pie:'M3 19V9m6 10V4m6 15V8m6 11V3'
};
const icon=(k,w=19)=>'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+shapes[k]+'"/></svg>';
const names={other:'سایر آثار و تطبیق‌ها',gain:'سود و زیان فروش ارز',home:'املاک',bank:'حساب‌ها',claims:'مطالبات',fund:'سرمایه‌گذاری',fx:'ارز',net:'خالص دارایی',debt:'بدهی‌ها',gross:'کل دارایی',income:'درآمد',expense:'هزینه',saved:'پس‌انداز',repairs:'هزینهٔ ملک',rent:'اجاره',translation:'تغییر نرخ تبدیل',opening:'ماندهٔ اولیه'};
const tones={home:'#008881',fx:'#4675e9',fund:'#8959d2',bank:'#eea52c',claims:'#45b5cd',net:'#008780',gross:'#4d77d9',debt:'#d46566',income:'#008867',expense:'#ce4e5d',saved:'#3c70db'};
const units={irt:'تومان',usd:'دلار',gold:'گرم طلای ۱۸ عیار'};
const months='فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند'.split(' ');

const fa=(x,n=0)=>new Intl.NumberFormat('fa-IR',{maximumFractionDigits:n}).format(x);
const bn=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const fmt=(i,yr=true)=>{const {y,m,d}=date(i);return bn(d)+' '+months[m-1]+(yr?' '+bn(y):'')};
const dateInput=i=>{const t=date(i);return [t.y,t.m,t.d].join('/')};
const btn=(action,text,cls='',extra='')=>'<button class="'+cls+'" data-action="'+action+'" '+extra+'>'+text+'</button>';
const opt=(a,t,selected)=>btn(a,t,selected?'on':'','aria-pressed="'+selected+'"');
const info=key=>btn(key,icon('info',17),'info','aria-label="روش محاسبه"');
let {unit='irt',tab='assets',interpolate=false,period=1,end=last,requested,active=['net'],focusGroup=null}=saved;
let start,series,r,prev;
const implied=p=>p.implied&&!!p.den&&!p.baseline;
const amountDigits=()=>unit==='gold'?4:unit==='usd'?2:1;
const u=()=>units[unit],number=x=>x==null?'—':hidden?'••••••':'<bdi dir="ltr" class="'+(Math.abs(x)>=1e11?'long23':'')+'">'+fa(x,amountDigits()).replaceAll('٬','٬<wbr>')+'</bdi>';
const signed=x=>x==null?'—':hidden?'••••••':'<bdi dir="ltr">'+(x>0?'+':x<0?'−':'')+fa(Math.abs(x),amountDigits())+'</bdi>';
const pct=x=>hidden?'•••':x==null?'—':'<bdi dir="ltr">'+fa(x,1)+'٪</bdi>';
const compact=n=>hidden?'••••':Math.abs(n)>=1e9?fa(n/1e9,2)+' میلیارد':Math.abs(n)>=1e6?fa(n/1e6,2)+' میلیون':Math.abs(n)>=1e4?fa(n/1000,1)+' هزار':fa(n,2);
const cls=n=>n<0?'down':'up';
function offset(n){
 const t=date(last),target=t.y*12+t.m-1-n,y=Math.floor(target/12),m=target%12;
 return Book.dayNumber(Trial.dateOf({y,m,d:Math.min(t.d,Book.days(y,m+1))}))+1;
}
const periodBar=()=>'<div class="periods">'+[1,3,6,12].map(n=>opt('period:'+n,n===12?'۱ سال':bn(n)+' ماه',period===n)).join('')+opt('custom','دلخواه',period===0)+'</div>';
const selector=()=>'<div class="units">'+opt('unit:irt','تومان',unit==='irt')+opt('unit:usd',icon('usd',16)+'دلار',unit==='usd')+opt('unit:gold',icon('gold',17)+'طلا',unit==='gold')+'</div>';
const dot=k=>'<i class="dot" style="--tone:'+tones[k]+'"></i>';
const pair=(l,v)=>'<div class="pair"><span>'+l+'</span><strong>'+v+'</strong></div>';
const wrap=(label,content)=>'<section class="card"><h2>'+label+'</h2>'+content+'</section>';
function load(code){
 if(quotes[code]||pending.has(code))return;
 pending.add(code);
 Score.quotes(code==='usd'?'USD':'GOLD18',last).catch(()=>({})).then(data=>{
  pending.delete(code);quotes[code]=data;
  if(connected()&&unit!=='irt')render();
 });
}
const scopeButton=()=>btn('filter',icon('adjust',16)+(focusGroup&&tab==='assets'?names[focusGroup]:modes[scope])+icon('down',14),'scope','data-scope="'+scope+'"');
const note=text=>'<div class="status">'+text+'</div>';
function warnings(){
 let a=[];
 if(requested<start)a.push('شروع سابقه از '+fmt(start));
 if(scope!=='home')a.push('بخش '+modes[scope]+' · جابه‌جایی با بخش‌های دیگر در تغییر مانده لحاظ می‌شود.');
 if(r.uncertain)a.push(r.b.unknown?'اصل نامشخص وام کسر نشده است. خالص تقریبی است.':'سابقهٔ ارزش ملک یا تفکیک اصل وام در دوره کامل نیست.');
 if(r.b.unpriced.length)a.push('آخرین نرخ دفتر یا بهای خرید برای '+r.b.unpriced.map(c=>Book.names[c]).join('، '));
 if(unit!=='irt'){
  const q=r.b[unit];
  if(q.value)a.push('نرخ '+units[unit]+' · '+fmt(q.source)+(q.kind==='last'?' (آخرین نرخ)':q.kind==='estimate'?' (مبنای برآورد)':end===last&&quotes[unit].time?' ساعت '+fd(quotes[unit].time,{hour:'2-digit',minute:'2-digit'}):''));
  if(quotes[unit]?.conflict||unit==='gold'&&r.b.pos.usd&&quotes.usd?.conflict)a.push('نرخ‌های امروز متعارض‌اند.');
  if(r.gaps)a.push('نرخ کافی برای محاسبهٔ تغییر دوره موجود نیست. '+btn('retry','دریافت دوباره','headingLink'));
 }
 return a.length?note(a.join(' · ')):'';
}
function render(){
 if(!connected())return;
 try{paint()}catch(e){$('app').innerHTML=wrap('محاسبهٔ گزارش متوقف شد','<p>'+esc(e.message)+'</p>'+btn('unit:irt','بازگشت به تومان','headingLink'))}
}
function paint(){
 if(period){requested=offset(period);end=last}
 start=requested;r=null;
 $('exit').innerHTML=icon('close',23);
 $('mask').innerHTML=icon(hidden?'off':'eye',22);$('mask').setAttribute('aria-label',hidden?'نمایش ارقام':'پنهان‌کردن ارقام');
 $('settings').innerHTML=icon('adjust',22);$('close').innerHTML=icon('close',23);
 $('tabs').innerHTML=opt('tab:assets','دارایی‌ها',tab==='assets')+opt('tab:performance','عملکرد مالی',tab==='performance');
 $('date').innerHTML=icon('calendar',18)+fmt(start,date(start).y!==date(end).y)+' تا '+fmt(end)+icon('down',16);
 const controls='<section class="card trendhead performanceBar"><div class="controls">'+periodBar()+scopeButton()+'</div>'+selector()+'</section>';
 if(index.first>end){$('app').innerHTML=controls+wrap('بدون سابقه','<p>تا پایان این بازه ثبتی در دفتر ندارید.</p>');return}
 if(unit!=='irt'&&(!quotes.usd||!quotes[unit])){
  $('app').innerHTML=controls+note('در حال دریافت قیمت‌های عمومی…');load('usd');load(unit);return;
 }
 const project=(a,b)=>Wealth.summarize(index.range(a,b,scope,unit,quotes,interpolate,last));
 r=project(start,end);start=r.start;series=r.series;
 const prior=2*start-end-1;
 prev=prior>=index.first?project(prior,start-1):null;
 if(prev?.gaps||prev?.uncertain)prev=null;
 const status=warnings();
 $('app').innerHTML=tab==='assets'?'<div class="layout">'+assets()+allocation()+'</div>'+status+(r.gaps?'':tiles()):
  r.gaps?controls+status+wrap('عملکرد دوره',btn('unit:irt','نمایش عملکرد به تومان','primary')):performance()+status+extras();
 redraw();
}
function redraw(){if(connected()&&!hidden&&r)tab==='assets'?draw():waterfall()}
// Use the report's selected scope, date and conversion basis.
function bridge(b){
 if(!b.den||hidden||focusGroup)return '';
 const values=[b.gross,b.debt,b.net];
 if(!values.every(Number.isFinite))return '';
 const max=Math.max(1,...values.map(Math.abs)),both=values.some(v=>v<0);
 return '<div class="assetBridge'+(both?' bipolar':'')+'">'+values.map((v,i)=>{
  const w=Math.abs(v)/max*(both?50:100);
  return '<div class="between"><span>'+['دارایی ناخالص','بدهی','خالص'][i]+'</span><strong>'+number(v)+' '+u()+'</strong></div>'+
   '<div class="scale" aria-hidden="true"><i style="width:'+w+'%;left:'+((both?50:0)-(v<0?w:0))+'%"></i></div>';
 }).join('')+'</div>';
}
function assets(){
 const a=r.a,b=r.b,k=focusGroup;
 const value=k?b.values[k]:b.net,prior=k?a.values[k]:a.net;
 const change=r.gaps||r.uncertain?null:k?value-prior:r.change,ratio=k?(prior>0&&change!=null?change*100/prior:null):r.percent;
 const approx=days().filter(implied).length;
 const indicators=k?[k]:['net','gross','debt'];
 return '<section class="card hero"><div class="trendhead"><div class="label">'+names[k||'net']+info('method')+'</div>'+selector()+'</div>'+
 '<div class="big">'+number(value)+'<small>'+u()+(b.unknown||b.missing?' · ناقص':implied(b)?' · برآوردی':'')+'</small></div>'+
 bridge(b)+'<div class="growth">'+(hidden?'':(ratio!==null?'<span class="pill '+cls(change)+'">'+icon(change<0?'fall':'up',16)+pct(Math.abs(ratio))+'</span>':'')+'<span class="'+cls(change)+'">'+signed(change)+'</span>')+
 '<small>'+(k?'تغییر مانده':r.parts.opening?'بدون ماندهٔ اولیه':'تغییر دوره')+(r.approx||implied(a)?' · تقریبی':'')+'</small></div>'+
 '<div class="controls">'+periodBar()+scopeButton()+'</div>'+
 (hidden?'<div class="hiddenPlot">'+btn('mask',icon('off')+' نمایش ارقام')+'</div>':
 '<div class="chart" id="plot" role="slider" aria-label="مرور مقادیر روزانه" tabindex="0"></div>'+
 '<div class="legend">'+indicators.map(k=>opt('line:'+k,dot(k)+names[k],k===focusGroup||active.includes(k))).join('')+'</div>'+
 '<div class="note">'+(approx?'<i></i>'+btn('quality',bn(approx)+' روز با برآورد')+' · ':btn('quality','کیفیت قیمت‌ها')+' · ')+(has('property')&&index.history.homes.size?btn('settings',interpolate?'ملک با ارزش برآوردی':'ملک با ارزش ثبت‌شده'):btn('method','روش محاسبه'))+'</div>')+'</section>';
}
function allocation(){
 const b=r.b;
 if(!b.den)return wrap('ترکیب دارایی',btn('unit:irt','نرخ معتبر موجود نیست · نمایش به تومان','headingLink'));
 const groups=Wealth.groups.filter(k=>b.values[k]).sort((x,y)=>b.values[y]-b.values[x]);
 const ratio=b.gross>0&&groups.every(k=>b.values[k]>=0);
 let t=0;
 const arcs=!ratio?'':groups.map(k=>{
  const share=100*b.values[k]/b.gross;
  const svg='<circle transform="rotate(-90 100 100)" cx="100" cy="100" r="85" pathLength="100" stroke="'+tones[k]+'" fill="none" stroke-width="20" stroke-dasharray="'+share-Math.min(share*.15,.52)+' 100" stroke-dashoffset="'+(-t)+'" data-action="group:'+k+'"/>';
  t+=share;return svg;
 }).join('');
 const row=k=>btn('group:'+k,'<span class="ico" style="--tone:'+tones[k]+'">'+icon(k,19)+'</span><span class="name">'+names[k]+'</span>'+
  (k==='debt'||hidden||!ratio?'':'<small>'+pct(100*b.values[k]/b.gross)+'</small>')+'<b>'+number(k==='debt'?b.debt:b.values[k])+'</b>'+icon('left',15),'row');
 return '<section class="card allocation '+(hidden?'masked':'')+'"><div class="between"><h2>ترکیب دارایی</h2><small>'+u()+'</small></div>'+
 (!ratio?pair('کل دارایی',number(b.gross)):hidden?'<div class="hiddenPlot">'+icon('off',30)+'</div>':'<div class="donut"><svg viewBox="0 0 200 200" aria-label="سهم گروه‌ها از دارایی ناخالص">'+arcs+'</svg><div><small>کل دارایی</small><b>'+compact(b.gross)+'</b><small>'+u()+'</small></div></div>')+
 groups.map(row).join('')+'<div class="due">'+row('debt')+'</div></section>';
}
function tiles(){
 return '<section class="card tiles '+(tab==='performance'?'before':'')+'">'+['income','expense','saved'].map(k=>{
  const n=r[k],diff=prev?n-prev[k]:null,colors=k==='expense'?-diff:diff;
  const bars=Array(9).fill(0);
  for(const e of r.entries){
   const inc=['rent','income'].includes(e.k),out=['expense','repairs'].includes(e.k);
   if((inc&&k!=='expense')||(out&&k!=='income'))bars[Math.floor((e.i-start)*9/(end-start+1))]+=k==='expense'?-e.v:e.v;
  }
  const max=Math.max(1,...bars.map(Math.abs)),svg='<svg class="mini" viewBox="0 0 88 46">'+bars.map((v,i)=>{
   const h=Math.max(2,39*Math.abs(v)/max);return '<rect x="'+(i*10)+'" y="'+(44-h)+'" width="6.6" height="'+h+'" rx="2.6" fill="'+(v<0?tones.expense:tones[k])+'" opacity="'+(.38+i*.075)+'"/>';
  }).join('')+'</svg>';
  return btn('item:'+k,'<div><div class="group"><span class="ico" style="--tone:'+tones[k]+'">'+icon(k,18)+'</span><span class="name">'+names[k]+'</span>'+'</div><b>'+number(n)+' <small>'+u()+'</small></b><small>'+
  (hidden||!prev?'دورهٔ انتخابی':'<span class="'+cls(colors)+'">'+signed(diff)+'</span> نسبت به قبل')+'</small></div>'+(hidden?'':svg),'tile');
 }).join('')+'</section>';
}
function draw(){
 const box=$('plot');if(!box||!box.clientWidth)return;
 const W=box.clientWidth,H=box.clientHeight,left=W<480?42:55,right=W-10,top=14,bottom=H-52;
 const list=days(),keys=focusGroup?[focusGroup]:active,at=(p,k)=>focusGroup?p.values[k]:p[k];
 const values=list.flatMap(p=>keys.map(k=>at(p,k))).filter(v=>v!=null);
 if(!values.length){box.innerHTML=note('برای این بازه نرخ معتبر در دسترس نیست.');return}
 const min=Math.min(...values),max=Math.max(...values),span=max-min||Math.max(Math.abs(max)*.02,1),lo=min-.09*span,hi=max+.09*span;
 const x=i=>list.length===1?(left+right)/2:left+(right-left)*i/(list.length-1),y=n=>bottom-(bottom-top)*(n-lo)/(hi-lo);
 let svg='<defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop stop-color="'+tones[keys[0]]+'" stop-opacity=".2"/><stop offset="1" stop-color="'+tones[keys[0]]+'" stop-opacity=".008"/></linearGradient></defs>';
 const factor=max>=1e9?1e9:max>=1e6?1e6:max>=1e4?1e3:1;
 const scale=factor===1e9?'میلیارد':factor===1e6?'میلیون':factor===1e3?'هزار':'';
 const digits=Math.max(0,Math.min(5,Math.ceil(-Math.log10((hi-lo)/factor/4)) + (W<480?0:1)));
 const text=(x,y,t,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+t+'</text>';
 for(let i=0;i<=4;i++){
  const v=lo+(hi-lo)*i/4;
  svg+='<path class="grid" d="M'+left+' '+y(v)+'H'+right+'"/>'+text(left-9,y(v)+4,fa(v/factor,digits),'end');
 }
 const ticks=Math.min(list.length-1,W<500?3:5);
 for(let t=0;t<=ticks;t++){
  const j=Math.round(t*(list.length-1)/(ticks||1));
  svg+=text(x(j),H-4,fmt(start+j,false),!t?'start':t===ticks?'end':'middle');
 }
 if(scale)svg+=text(1,H-27,scale,'start');
 const flows=list.map(p=>p.den?(p.h.income+p.h.rent-p.h.expense-p.h.repairs)/p.den:0),mx=Math.max(1,...flows.map(Math.abs));
 svg+='<path d="M'+left+' '+(bottom+17)+'H'+right+'" stroke="#e1e8ee"/>';
 flows.forEach((v,j)=>{if(v&&!focusGroup)svg+='<path d="M'+x(j)+' '+(bottom+17)+'v'+(-Math.sign(v)*Math.max(1.8,14*Math.sqrt(Math.abs(v)/mx)))+'" stroke="'+(v>0?'#48b498':'#ea8c91')+'" opacity=".78" stroke-width="'+Math.min(5,(right-left)/list.length*.7)+'"/>'});
 for(const k of keys){
  const xy=j=>x(j).toFixed(2)+' '+y(at(list[j],k)).toFixed(2);
  const valid=j=>list[j]&&at(list[j],k)!=null;
  let j=0;
  while(j<list.length){
   if(!valid(j)){j++;continue}
   const begin=j;
   let dash=false,path='M'+xy(j),line=path;
   const paint=()=>'<path d="'+path+'" stroke="'+tones[k]+'" fill="none" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" '+(dash?'stroke-dasharray="4 5"':'')+'/>';
   while(valid(j+1)){
    const mark=implied(list[j])||implied(list[j+1]);
    if(mark!==dash){svg+=paint();path='M'+xy(j);dash=mark}
    j++;path+='L'+xy(j);line+='L'+xy(j);
   }
   if(keys.length===1&&begin<j)svg+='<path fill="url(#area)" d="'+line+'V'+bottom+'H'+x(begin)+'Z"/>';
   svg+=paint();
   if(j===begin||j===list.length-1)svg+='<circle cx="'+x(j)+'" cy="'+y(at(list[j],k))+'" r="4.5" fill="'+tones[k]+'" stroke="white" stroke-width="1.5"/>';
   j++;
  }
 }
 box.innerHTML='<svg width="'+W+'" height="'+H+'" aria-hidden="true">'+svg+'<g id="cursor"></g></svg><div class="tip" hidden id="tip"></div>';
 let current=list.length-1;
 function scrub(i){
  current=Math.max(0,Math.min(list.length-1,i));const p=list[current],pos=x(current),tip=$('tip');
  $('cursor').innerHTML='<path d="M'+pos+' '+top+'V'+(bottom+20)+'" stroke="#7791a6" stroke-dasharray="4 3"/>'+keys.filter(k=>at(p,k)!=null).map(k=>'<circle cx="'+pos+'" cy="'+y(at(p,k))+'" r="5" fill="'+tones[k]+'" stroke="white" stroke-width="2"/>').join('');
  tip.hidden=false;tip.innerHTML='<small>'+fmt(p.i)+(!p.den?' · بدون نرخ':implied(p)?' · برآوردی':'')+'</small>'+keys.map(k=>'<div class="tkey">'+dot(k)+names[k]+'</div><b>'+number(at(p,k))+' '+u()+'</b>').join('')+
   (p.den&&!focusGroup&&flows[current]?'<small>جریان روز '+signed(flows[current])+'</small>':'');
  tip.style.top='1px';tip.style.left=Math.min(W-tip.offsetWidth,Math.max(0,pos<W/2?pos+13:pos-tip.offsetWidth-13))+'px';
  box.setAttribute('aria-valuenow',p.i);box.setAttribute('aria-valuetext',tip.textContent);
 }
 const clear=()=>{$('cursor').replaceChildren();$('tip').hidden=true};
 box.setAttribute('aria-valuemin',start);box.setAttribute('aria-valuemax',end);box.setAttribute('aria-valuenow',end);
 const move=e=>scrub(Math.round((e.clientX-box.getBoundingClientRect().left-left)/(right-left)*(list.length-1)));
 box.onpointermove=move;box.onpointerdown=e=>{box.setPointerCapture(e.pointerId);move(e)};
 box.onpointerleave=e=>{if(e.pointerType==='mouse')clear()};box.onblur=clear;
 box.onkeydown=e=>{if(e.key==='Escape')clear();if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();scrub(current+(e.key==='ArrowLeft'?-1:1))}};
}
const sumKeys=ks=>ks.reduce((n,k)=>unit==='irt'?Book.cashAdd(n,r.parts[k]):n+r.parts[k],0);
const parts={saved:['income','expense','rent','repairs'],income:['income','rent'],expense:['expense','repairs'],ordinary:['income','expense'],rental:['rent','repairs']};
const waterfallRows=()=>[['ordinary','پس‌انداز عادی'],['rental','خالص اجاره'],['home','ارزش ملک'],['gain','سود فروش ارز'],['fx','تغییر ارزش ارز'],['other',scope==='home'?'سایر آثار':'بین بخش‌ها'],['fund','سرمایه‌گذاری'],['translation','اثر تبدیل'],['opening','ماندهٔ اولیه']].map(([key,label])=>({key,label,v:sumKeys(parts[key]||[key])})).filter(x=>Math.abs(x.v)>1e-5);
function performance(){
 const indicators=waterfallRows();
 return '<section class="card trendhead performanceBar"><div class="controls" style="border:0;margin:0;padding:0">'+periodBar()+scopeButton()+'</div>'+selector()+'</section>'+
 tiles()+'<div class="layout"><section class="card"><div class="between"><h2>تغییر ثروت</h2>'+info('method')+'</div>'+
 '<div class="big '+(hidden?'':cls(r.change))+'">'+signed(r.uncertain?null:r.change)+'<small>'+u()+'</small></div><small>تغییر خالص دوره، بدون مانده‌های اولیه</small>'+
 (r.approx||implied(r.a)?'<div>'+btn('quality','شامل ارزش‌گذاری برآوردی','headingLink')+'</div>':'')+
 (hidden?'':'<div class="fall" id="fall"></div>')+
 '<div class="deep">'+pair('خالص ابتدای دوره',number(r.a.net))+pair('تغییر ثبت‌شده',signed(r.change))+(r.parts.opening?pair('مانده‌های اولیه',signed(r.parts.opening)):'')+pair('خالص پایان دوره',number(r.b.net))+'</div></section>'+
 '<section class="card"><div class="between"><h2>سهم هر عامل</h2><small>'+u()+'</small></div><div class="barGraph">'+
 indicators.map(o=>btn('item:'+o.key,o.label+'<b class="'+(hidden?'':cls(o.v))+'">'+signed(o.v)+'</b>'+icon('left',15),'row','style="--w:'+(hidden?0:Math.abs(o.v)*100/Math.max(...indicators.map(z=>Math.abs(z.v))))+'%;--tone:'+(o.v>=0?'#109b83':'#d9646d')+'"')).join('')+'</div>'+
 '<div class="deep">'+pair('نرخ پس‌انداز',pct(r.income>0?r.saved*100/r.income:null))+pair('بازده ارز و سرمایه‌گذاری',pct(r.twr))+btn('returns','روش محاسبهٔ بازده','headingLink')+'</div></section></div>';
}
function waterfall(){
 const el=$('fall');if(!el)return;
 const mobile=el.clientWidth<480,W=el.clientWidth,H=mobile?205:264;
 const rows=waterfallRows(),items=[...rows,{key:'total',label:'جمع',v:r.b.net-r.a.net}];
 let cur=0;
 for(const p of items){p.start=p.key==='total'?0:cur;p.end=p.start+p.v;cur=p.end}
 const lo=Math.min(0,...items.map(p=>p.end)),hi=Math.max(1,...items.map(p=>p.end)),step=W/items.length;
 const y=v=>26+(H-74)*(hi-v)/(hi-lo);
 const range=Math.max(Math.abs(hi),Math.abs(lo));
 const f=range>=1e9?1e9:range>=1e6?1e6:range>=1e4?1000:1;
 const amount=n=>step<47?'':fa(n/f,mobile&&Math.abs(n/f)>=100?0:1);
 let svg='<path d="M0 '+y(0)+'H'+W+'" stroke="#c6d3de"/>';
 items.forEach((p,i)=>{
  const x=step*(i+.2),w=step*.6,t=y(Math.max(p.start,p.end)),h=Math.max(2,Math.abs(y(p.start)-y(p.end))),fill=p.key==='total'?'#365d94':p.v>0?'#0a9e84':'#d95d6f';
  const label=step<74?({gain:'فروش',other:'سایر',ordinary:'پس‌انداز',rental:'اجاره',home:'ملک',fx:'ارز',fund:'صندوق',translation:'تبدیل',opening:'مبنا',total:'جمع'})[p.key]:p.label;
  svg+='<g data-action="item:'+p.key+'"><rect x="'+x+'" y="'+t+'" width="'+w+'" height="'+h+'" rx="4" fill="'+fill+'"/><text x="'+(x+w/2)+'" y="'+(t-9)+'" text-anchor="middle">'+amount(p.v)+'</text><text x="'+(x+w/2)+'" y="'+(H-21)+'" text-anchor="middle">'+label+'</text></g>';
  if(i<items.length-2)svg+='<path d="M'+(x+w)+' '+y(p.end)+'h'+step*.4+'" stroke="#8198ab" stroke-dasharray="3 2"/>';
 });
 el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'">'+svg+'</svg><div dir="rtl" class="note">'+(f===1e9?'میلیارد ':f===1e6?'میلیون ':f===1000?'هزار ':'')+u()+(r.parts.opening?' · جمع با احتساب ماندهٔ اولیه':'')+'</div>';
}
function show(title,body){
 $('sheetTitle').textContent=title;$('sheetBody').innerHTML=body;
 if(!$('sheet').open)$('sheet').showModal();
 $('sheet').scrollTop=0;
}
function extras(){
 const totals=new Map(),tagTotals=new Map();
 let curExp=0,durExp=0;
 for(const e of r.rows)if(e.diff.expense){
  const key=expenseCategory(e),den=series[Book.dayNumber(e.at)].den;
  const val=unit==='irt'?e.diff.expense:e.diff.expense/den;
  totals.set(key,unit==='irt'?Book.cashAdd(totals.get(key)||0,e.diff.expense):(totals.get(key)||0)+val);
  if(e.kind==='expense'){
   if(e.expenseUse==='durable')durExp=unit==='irt'?Book.cashAdd(durExp,e.diff.expense):durExp+val;
   else curExp=unit==='irt'?Book.cashAdd(curExp,e.diff.expense):curExp+val;
  }
  if(e.note&&typeof Finance!=='undefined')for(const tg of Finance.extractTags(e.note)){
   tagTotals.set(tg,unit==='irt'?Book.cashAdd(tagTotals.get(tg)||0,e.diff.expense):(tagTotals.get(tg)||0)+val);
  }
 }
 categories=[...totals].sort((a,b)=>b[1]-a[1]);
 const tagRows=[...tagTotals].sort((a,b)=>b[1]-a[1]);
 const row=([name,v],i)=>btn('category:'+i,esc(name)+'<b>'+number(v)+'</b>'+icon('left',15),'row reportCategory');
 const expense=!hidden&&categories.length?wrap('هزینه‌ها به تفکیک دسته',
  ((curExp||durExp)?pair('هزینهٔ جاری',number(curExp))+pair('خرید بادوام',number(durExp)):'')+
  categories.slice(0,4).map(row).join('')+
  (categories.length>4?'<details><summary>همهٔ دسته‌ها</summary>'+categories.slice(4).map((c,i)=>row(c,i+4)).join('')+'</details>':'')+
  (tagRows.length?'<details><summary>برچسب‌ها (#)</summary>'+tagRows.slice(0,10).map(([tg,v])=>pair('#'+esc(tg),number(v))).join('')+'</details>':'')):'';
 const total=key=>days().reduce((n,p)=>unit==='irt'?Book.cashAdd(n,p.v[key]):n+p.v[key]/p.den,0);
 const loans=total('proceeds'),payments=total('installments'),b=r.b;
 const summary=(has('property')&&(b.values.home||r.parts.rent||r.parts.repairs)?pair('اجارهٔ سهم من',number(r.parts.rent))+pair('هزینهٔ ملک',number(-r.parts.repairs))+
 pair('نسبت خالص اجارهٔ دوره به ارزش پایان دوره',pct(b.values.home?100*sumKeys(parts.rental)/b.values.home:null)):'')+
 (has('exchange')&&(b.values.fx||r.parts.gain||r.parts.fx)?pair('سود و زیان فروش ارز',signed(r.parts.gain))+pair('سود محقق‌نشدهٔ پایان دوره',signed((b.raw.fx-b.pos.basis)/b.den)):'')+
 (loans||payments?pair('دریافت وام',number(loans))+pair('پرداخت اقساط',number(payments)):'');
 return '<div class="layout extra">'+wrap('جزئیات دوره · '+u(),summary+btn('entries:net','ریز ثبت‌های دفتر به تومان','headingLink','id="scoreEffects"')+
  (!prev?'<p>برای مقایسه، سابقهٔ کامل دورهٔ قبل لازم است.</p>':''))+expense+'</div>';
}
function entries(metric,category){
 $('sheet').close();
 const back=()=>report({scope,unit,tab,period,requested,end,active,focusGroup,interpolate});
 list('home',{lo:Score.at(start),hi:Score.at(end),metric,category,back,section:scope,label:category||names[metric]});
}
function detail(k){
 const b=r.b,s=Book.closing(book.rows,blank,end);
 const row=(title,n)=>n?pair(esc(title),number(n/b.den)):'';
 let body='<strong class="sheetNumber">'+number(k==='debt'?b.debt:b.values[k])+' <small>'+u()+'</small></strong><small>'+fmt(end)+'</small>';
 if(k==='home'){
  for(const [key,h] of index.history.homes){
   const m=index.history.value(h,end,interpolate);
   if(m.day==null&&!m.missing)continue;
   body+='<h3>'+esc(h.name)+'</h3>'+pair('سهم مالک',pct(h.share))+
    pair(m.missing?'بدون ارزیابی':m.estimated?'برآورد بین دو ارزیابی':'ارزیابی '+fmt(m.day),m.missing?'—':number(m.price/b.den))+
    '<details><summary>سوابق سهم من به تومان</summary>'+h.list.filter(([d])=>d<=end).reverse().map(([d,v])=>pair(fmt(d),hidden?'••••':fa(v))).join('')+'</details>';
  }
  for(const id of Object.keys(s.places))if(!index.history.homes.has(id))body+=row(s.places[id],s.value[id]);
  body+=btn('settings','انتخاب روش ارزش‌گذاری','headingLink');
 }else if(k==='fx'){
  for(const c of Object.keys(s.qty))if(s.qty[c]){
   const price=c==='USD'&&unit!=='irt'&&b.usd.value;
   body+=row(Book.names[c]+(hidden?'':' · '+fa(s.qty[c]/100,2)),price?s.qty[c]/100*price:Book.fxValue(s,c));
  }
  body+='<p>در نمای دلاری، موجودی دلار و واحد نمایش هر دو با یک نرخ محاسبه می‌شوند.</p>';
 }else if(k==='fund'||k==='bank'){
  for(const id of Object.keys(s.cash))if(!!s.investments?.[id]===(k==='fund'))body+=row(s.accounts[id],s.cash[id]);
 }else{
  const debt=k==='debt';
  if(debt&&has('finance'))for(const l of Object.values(s.loans))body+=l.principal==null?pair(esc(l.name),'اصل نامشخص'):row('اصل وام · '+l.name,l.principal);
  if(has('exchange'))for(const [id,n] of Object.entries(s.settlements))if(debt?n<0:n>0)body+=row(Book.names[s.orders[id].currency],Math.abs(n));
  if(has('property'))for(const [id,title] of Object.entries(s.places)){
   const due=s.partnerDue[id]||0;
   body+=debt?row('ودیعه · '+title,s.held[id])+row('بدهی به شریک · '+title,Math.max(0,due)):row('طلب از شریک · '+title,Math.max(0,-due)+(s.costDue?.[id]||0));
  }
 }
 if(k!=='debt')body+=btn('focus:'+k,'روند '+names[k],'primary');
 show(names[k],body);
}
function item(k){
 const f=waterfallRows().find(x=>x.key===k),keylist=parts[k]||[k];
 const title=f?.label||names[k]||'تغییر مانده';
 const entries=r.entries.filter(e=>keylist.includes(e.k));
 const total=k==='total'?r.b.net-r.a.net:f?f.v:r[k];
 let body='<strong class="sheetNumber">'+number(total)+' <small>'+u()+'</small></strong><small>'+fmt(start)+' تا '+fmt(end)+'</small>';
 if(k==='total')body+=waterfallRows().map(x=>pair(x.label,signed(x.v))).join('');
 else{
  if(prev&&parts[k])body+='<div class="deep">'+pair('دورهٔ هم‌طول پیشین',number(prev[k]??keylist.reduce((n,id)=>n+prev.parts[id],0)))+pair(fmt(prev.a.i+1)+' تا '+fmt(prev.b.i),'')+'</div>';
  body+=keylist.length>1?keylist.map(x=>pair(names[x],signed(r.parts[x]))).join(''):'';
  if(k==='home')body+=btn('group:home','سوابق ارزیابی ملک','headingLink');
  body+='<h3>ریز تغییرات روزانه</h3>'+entries.reverse().map(e=>pair(fmt(e.i,false)+' · '+names[e.k]+(series[e.i].implied?' (برآوردی)':''),signed(e.v))).join('');
  if(!entries.length)body+='<p>در این بازه ثبتی وجود ندارد.</p>';
 }
 if(['income','expense'].includes(k))body+=btn('entries:'+k,'مشاهدهٔ ثبت‌های دفتر به تومان','primary');
 show(title,body);
}
function custom(){
 show('بازهٔ دلخواه','<div class="periods">'+btn('quick:current','این ماه')+btn('quick:previous','ماه قبل')+btn('quick:last30','۳۰ روز')+'</div><form id="dates"><div class="fields"><label>از تاریخ<input name="from" dir="ltr" value="'+dateInput(requested)+'"></label><label>تا تاریخ<input name="until" dir="ltr" value="'+dateInput(end)+'"></label></div><p>تاریخ شمسی را تا امروز، '+fmt(last)+' وارد کنید.</p><div role="alert" id="error" class="down"></div>'+btn('submit','نمایش کارنامه','primary')+'</form>');
 $('dates').onsubmit=e=>{
  e.preventDefault();
  let a,b;
  try{
   a=Book.dayNumber(parseDay(e.target.from.value));b=Book.dayNumber(parseDay(e.target.until.value));
   if(b<a||b>last)throw Error();
  }catch{$('error').textContent='بازه یا تاریخ واردشده نامعتبر است.';return}
  requested=a;end=b;period=0;$('sheet').close();render();
 };
}
function action(key){
 const [op,value]=key.split(':');
 switch(op){
 case 'exit':modal.close();return;
 case 'quick':{
  const first=i=>{const {y,m}=date(i);return Book.dayNumber(Trial.dateOf({y,m:m-1,d:1}))};
  end=value==='previous'?first(last)-1:last;requested=value==='last30'?last-29:first(end);
  period=0;$('sheet').close();break;
 }
 case 'entries':return entries(value);
 case 'category':return entries('expense',categories[+value][0]);
 case 'retry':delete quotes[unit];delete quotes.usd;break;
 case 'scope':scope=value;focusGroup=null;active=['net'];$('sheet').close();break;
 case 'close':return $('sheet').close();
 case 'tab':tab=value;break;
 case 'period':period=Number(value);break;
 case 'custom':return custom();
 case 'mask':hidden=!hidden;visibility(hidden);break;
 case 'unit':unit=value;break;
 case 'line':
  if(focusGroup){focusGroup=null;active=['net'];break}
  if(active.includes(value)){if(active.length>1)active=active.filter(k=>k!==value);else return}
  else active.push(value);
  break;
 case 'focus':focusGroup=value==='all'?null:value;active=['net'];$('sheet').close();modal.scrollTop=0;break;
 case 'filter':return show('بخش کارنامه',Object.entries(modes).map(([k,v])=>btn('scope:'+k,k==='home'?'همهٔ بخش‌ها':v,'option '+(scope===k?'on':''))).join('')+
   (tab==='assets'&&r&&r.b.den?'<h3>روند یک گروه</h3>'+['all',...Wealth.groups.filter(k=>r.b.values[k]||days().some(p=>p.values[k]))].map(k=>btn('focus:'+k,k==='all'?'همهٔ دارایی‌ها':names[k],'option '+((focusGroup||'all')===k?'on':''))).join(''):''));
 case 'group':return detail(value);
 case 'item':return item(value);
 case 'settings':return show('ارزش‌گذاری ملک',btn('mode:book','آخرین ارزش ثبت‌شده<small>ارزش ملک تا ارزیابی بعدی ثابت می‌ماند.</small>','option '+(!interpolate?'on':''))+btn('mode:estimate','روند برآوردی<small>رشد هندسی بین دو ارزیابی با خط‌چین نمایش داده می‌شود. این مسیر تقریبی است.</small>','option '+(interpolate?'on':''))+'<p>انتخاب شما روی گزارش اثر می‌گذارد و مبلغ ثبت‌شده را تغییر نمی‌دهد.</p>'+btn('quality','کیفیت قیمت‌ها','headingLink'));
 case 'mode':interpolate=value==='estimate';$('sheet').close();break;
 case 'quality':{
  if(!r)return show('کیفیت قیمت‌ها','<p>ابتدا بازه‌ای با سابقهٔ دفتر انتخاب کنید.</p>');
  const list=days();
  return show('کیفیت قیمت‌ها',pair('روزهای بازه',bn(list.length))+pair('نرخ برآوردی دلار',bn(list.filter(p=>p.usd.kind==='estimate').length)+' روز')+pair('نرخ برآوردی طلا',bn(list.filter(p=>p.gold.kind==='estimate').length)+' روز')+pair('ارزش برآوردی ملک',bn(list.filter(p=>p.mark.kind==='estimate').length)+' روز')+
   '<p>بین دو قیمت با اختلاف حداکثر ۵٪، تا سه روز خالی با رشد هندسی برآورد می‌شود. خط‌چین محل استفاده از برآورد را نشان می‌دهد.</p><p>روزهای فاقد دادهٔ کافی قیمت قطعی ندارند. مبلغ برآوردی به دفتر منتقل نمی‌شود.</p>'+btn('settings','تغییر روش ارزیابی ملک','headingLink'));
 }
 case 'returns':return show('بازده سرمایه‌گذاری',pair('بازده موزون زمانی',pct(r.twr))+'<p>سبد شامل ارز و سرمایه‌گذاری است. بازده بازه‌های بین خریدها با هم ترکیب می‌شود و مبلغ خرید در انتهای روز از رشد سرمایه کنار گذاشته می‌شود. نبود نرخ معتبر در مرزهای محاسبه، نمایش بازده را متوقف می‌کند.</p><p>نرخ پس‌انداز، سهم باقیماندهٔ درآمد پس از کسر هزینه‌هاست. اجاره و هزینهٔ ملک فقط یک‌بار منظور می‌شوند.</p>');
 case 'method':return show('مبنای محاسبه',pair('دارایی ناخالص',number(r.b.gross))+pair('بدهی',number(r.b.debt))+pair('خالص دارایی',number(r.b.net))+
 '<p>تغییر کل از پایان روز قبل از بازه محاسبه می‌شود. ماندهٔ اولیهٔ اضافه‌شده در دوره از این تغییر کسر می‌شود. درصد، نسبت همین تغییر به خالص ابتدای دوره است و بازده سرمایه‌گذاری نیست.</p><p>در نمای یک گروه، تغییر مانده شامل جابه‌جایی بین دارایی‌ها هم می‌شود. ستون‌های سبز و قرمز زیر نمودار، مازاد و کسری روزانه را نشان می‌دهند.</p><p>ارزش تومانی بر اساس دفتر است. در نمایش دلاری یا طلایی، تبدیل در همان روز انجام می‌شود. تغییر ارزش ناشی از واحد نمایش در عملکرد جداست. قیمت‌های عمومی از تابلوی بازار و سابقهٔ TGJU خوانده می‌شوند. اصل وام و ودیعه درآمد یا هزینه نیستند.</p>');
 default:return;
 }
 render();
}
root.addEventListener('click',e=>{if(!connected())return;const b=e.target.closest('[data-action]');if(b)action(b.dataset.action)});
$('sheet').addEventListener('click',e=>{if(e.target===$('sheet')&&e.clientY<$('sheet').getBoundingClientRect().top)$('sheet').close()});
const observer=new ResizeObserver(()=>{if(host.isConnected)requestAnimationFrame(redraw);else observer.disconnect()});
observer.observe(host);
const syncTheme=()=>{const t=document.documentElement.dataset.theme;if(t)host.dataset.theme=t;else delete host.dataset.theme};
syncTheme();
const themeObs=new MutationObserver(()=>{if(host.isConnected)syncTheme();else themeObs.disconnect()});
themeObs.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
root.querySelector('link').onload=redraw;
render();document.fonts.ready.then(redraw);
$('exit').focus({preventScroll:true});
}
