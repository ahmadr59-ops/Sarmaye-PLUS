'use strict';
// Local decoding only. Neither credentials nor decoded snapshots go into the journal.
const Intake=(()=>{
 const limit=32*1024*1024,decoder=new TextDecoder('utf-8',{fatal:true});
 class Problem extends Error{}
 const need=(ok,msg='ساختار فایل معتبر نیست. از خروجی کامل برنامه استفاده کنید.')=>{if(!ok)throw new Problem(msg)};
 const dict=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const labels={s:'سرمایه',f:'صرافی',p:'املاک'};
 function parse(text){
  need(typeof text==='string'&&text.length<=limit,'حجم هر فایل باید حداکثر ۳۲ مگابایت باشد.');
  // JSON.parse alone silently keeps the last occurrence of a repeated key.
  const stack=[];let count=0;
  for(const m of text.matchAll(/"(?:[^"\\]+|\\.)*"\s*:?|[{}\[\]]/g)){
   const token=m[0];
   if(token==='{'||token==='['){
    need(stack.length<48&&++count<=500000,'ساختار فایل بیش از حد بزرگ یا پیچیده است.');
    stack.push(new Set());
   }else if(token==='}'||token===']')stack.pop();
   else if(token.endsWith(':')){
    const name=JSON.parse(token.slice(0,-1)),keys=stack.at(-1);
    need(keys&&!keys.has(name)&&!['constructor','prototype','__proto__'].includes(name),'کلید تکراری یا غیرمجاز در فایل پیدا شد.');
    keys.add(name);
   }
  }
  const value=JSON.parse(text);
  need(dict(value));return value;
 }
 const safeMsg=err=>err instanceof Problem?err.message:'فایل خوانده نشد. خروجی کامل JSON را بررسی کنید.';
 function identify(o){
  need(dict(o));
  const markers=['srmEnc','sarafiEnc','amlakEnc'].filter(k=>Object.hasOwn(o,k));
  const kinds=[Object.hasOwn(o,'tx')||o.srmEnc!==undefined,Object.hasOwn(o,'deals')||o.sarafiEnc!==undefined||o.type==='sarafi-backup',Object.hasOwn(o,'contracts')&&!Object.hasOwn(o,'tx')||o.amlakEnc!==undefined||o.type==='amlak-backup'];
  need(kinds.filter(Boolean).length===1&&markers.length<=1,'نوع فایل مشخص نیست. فقط پشتیبان کامل سرمایه، صرافی یا املاک را انتخاب کنید.');
  const kind=['s','f','p'][kinds.indexOf(true)],marker=markers[0];
  if(marker){
   need((marker==='srmEnc'&&[0,1].includes(o.srmEnc))||(marker==='sarafiEnc'&&[1,2].includes(o.sarafiEnc))||(marker==='amlakEnc'&&o.amlakEnc===1),'نسخهٔ رمزگذاری پشتیبانی نمی‌شود.');
   need(typeof o.data==='string'&&o.data.length>0&&(!Object.hasOwn(o,'zip')||(kind==='s'&&o.zip==='gzip')));
  }
  return {kind,wrapped:!!marker,locked:!!marker&&o.srmEnc!==0};
 }
 function normalize(o){
  const {kind,wrapped}=identify(o);need(!wrapped);
  let state=o;
  if(o.type==='sarafi-backup'||o.type==='amlak-backup'){
    need(o.version===(kind==='f'?4:1),'نسخهٔ این پشتیبان پشتیبانی نمی‌شود.');
    state=o.state;
  }
  need(dict(state));
  const lists=kind==='s'?['tx','accounts']:kind==='f'?['deals','rates','openings','moves','spends','swaps','counts']:['properties','contracts','tenants','payments'];
  for(const key of lists)need(Array.isArray(state[key])&&state[key].every(dict),'فهرست‌های '+labels[kind]+' کامل نیستند.');
  if(kind==='s'){
   need([undefined,1,2].includes(state.schemaVersion)&&Array.isArray(state.cats?.income)&&Array.isArray(state.cats?.expense),'نسخه یا دسته‌بندی‌های سرمایه معتبر نیست.');
   need(state.loans===undefined||Array.isArray(state.loans));
  }
  if(kind==='f')need(state.v===4&&Array.isArray(state.settings?.locs),'نسخه یا محل‌های نگهداری صرافی معتبر نیست.');
  if(kind==='p')need(state.schemaVersion===1,'نسخهٔ املاک معتبر نیست.');
  return {kind,state};
 }
 const b64=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
 async function unpack(bytes){
  need(typeof DecompressionStream==='function','این مرورگر فایل فشرده را باز نمی‌کند.');
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  let n=0;const chunks=[];
  try{
   while(true){
    const {value,done}=await stream.read();if(done)break;
    n+=value.length;need(n<=limit,'فایل پس از باز شدن بیش از ۳۲ مگابایت است.');chunks.push(value);
   }
  }finally{await stream.cancel().catch(()=>{})}
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
 }
 async function decode(o,password=''){
  const {kind,wrapped,locked}=identify(o);
  if(!wrapped)return normalize(o);
  let bytes;
  if(locked){
   need(password.length>0,'رمز همین فایل را وارد کنید.');
   const iterations=kind==='s'?(o.iter??150000):kind==='f'?(o.sarafiEnc===2?600000:50000):(o.iterations??50000);
   need(Number.isSafeInteger(iterations)&&iterations>=50000&&iterations<=1000000,'نسخهٔ رمزگذاری قابل بررسی نیست.');
   try{
    const iv=b64(o.iv),salt=b64(o.salt);
    need(iv.length===12&&salt.length===16);
    const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
    const aes=await crypto.subtle.deriveKey({name:'PBKDF2',iterations,salt,hash:'SHA-256'},key,{name:'AES-GCM',length:256},false,['decrypt']);
    bytes=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv},aes,b64(o.data)));
   }catch{throw new Problem('رمز فایل درست نیست یا فایل آسیب دیده است.')}
  }else bytes=o.zip?b64(o.data):new TextEncoder().encode(o.data);
  if(o.zip==='gzip')bytes=await unpack(bytes);
  const decoded=normalize(parse(decoder.decode(bytes)));
  need(decoded.kind===kind,'محتوای فایل با نوع پشتیبان همخوان نیست.');
  return decoded;
 }
 async function open(file){
  need(file.size>0&&file.size<=limit,'فایل خالی یا بزرگ‌تر از ۳۲ مگابایت است.');
  const value=parse(decoder.decode(await file.arrayBuffer()));
  return {value,...identify(value)};
 }
 return {labels,open,decode,need,safeMsg,parse,identify,normalize,dict};
})();
if(typeof module!=='undefined')module.exports=Intake;
