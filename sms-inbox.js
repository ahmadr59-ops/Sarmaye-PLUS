'use strict';
// No writes to the relay. A file is read by immutable blob ID, never by a URL from the listing.
const SmsRelay=(()=>{
 const hash=/^[0-9a-f]{40}$/;
 function validate({repo,token}){
  if(!/^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}$/i.test(repo)||/\/(?:\.{1,2}|Sarmaye-PLUS|Sarmaye-APP)$/i.test(repo))
   throw Error('نام مخزن خصوصی جداگانه را به صورت owner/repository وارد کنید.');
  if(!/^github_pat_[a-zA-Z0-9_]{20,240}$/.test(token))throw Error('توکن محدود به همان مخزن (Fine-grained) لازم است.');
 }
 async function read(config,known,signal,consume,retry=[]){
  validate(config);
  async function request(path){
   const ctl=new AbortController(),stop=()=>ctl.abort();
   signal.throwIfAborted();
   signal.addEventListener('abort',stop,{once:true});
   const timer=setTimeout(stop,12000);
   try{
    const res=await fetch('https://api.github.com/repos/'+config.repo+path,{
     signal:ctl.signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
     headers:{Authorization:'Bearer '+config.token,Accept:'application/vnd.github+json'}
    });
    if(!res.ok)throw Error();
    return await res.json();
   }catch{throw Error('ارتباط برقرار نشد. اینترنت، نام مخزن، مهلت و دسترسی خواندن توکن را بررسی کنید.')}
   finally{clearTimeout(timer);signal.removeEventListener('abort',stop)}
  }
  const meta=await request('');
  if(meta.private!==true||meta.full_name?.toLowerCase()!==config.repo.toLowerCase())throw Error('فقط دریافت از مخزن خصوصی مشخص‌شده مجاز است.');
  const tree=async ref=>{
   const data=await request('/git/trees/'+encodeURIComponent(ref));
   if(!Array.isArray(data.tree)||data.truncated!==false)throw Error('فهرست کامل در دسترس نیست. فایل محلی را انتخاب کنید.');
   return data.tree;
  };
  const folder=(await tree(meta.default_branch)).find(f=>f.type==='tree'&&f.path==='sms');
  // A legacy importer may have removed the last file (and therefore the tree).
  if(!folder)return {absent:true,failed:0,more:0,live:new Set()};
  if(!hash.test(folder.sha))throw Error('پوشهٔ sms پیدا نشد. مسیر میان‌بر و شاخهٔ اصلی را بررسی کنید.');
  const items=(await tree(folder.sha)).filter(f=>/\.txt$/i.test(f.path));
  const files=items.filter(f=>f.type==='blob'&&/^100(644|755)$/.test(f.mode)&&hash.test(f.sha)&&Number.isInteger(f.size)&&f.size>0&&f.size<=131072);
  const unique=[...new Map(files.map(f=>[f.sha,f])).values()].reverse();
  // A run of unreadable files must not starve later deliveries.
  const delayed=new Set(retry),missed=[];
  const pending=unique.filter(f=>!known(f.sha)).sort((a,b)=>Number(delayed.has(a.sha))-Number(delayed.has(b.sha)));
  let failed=items.length-files.length;
  for(let i=0;i<Math.min(pending.length,40);i+=4){
   const batch=await Promise.all(pending.slice(i,i+4).map(async f=>{
    try{
     const g=await request('/git/blobs/'+f.sha);
     if(g.encoding!=='base64'||g.sha!==f.sha||g.size!==f.size||g.content.length>200000)throw Error();
     const bytes=Uint8Array.from(atob(g.content),c=>c.charCodeAt(0));
     if(bytes.length!==f.size)throw Error();
     return {id:f.sha,text:new TextDecoder('utf-8',{fatal:true}).decode(bytes)};
    }catch{missed.push(f.sha);failed++;return null}
   }));
   signal.throwIfAborted();
   for(const file of batch)if(file)await consume(file);
  }
  return {failed,retry:missed,more:Math.max(0,pending.length-40),live:new Set(unique.map(f=>f.sha))};
 }
 return {read,validate};
})();
if(typeof module!=='undefined')module.exports=SmsRelay;
