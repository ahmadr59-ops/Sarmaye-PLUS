'use strict';
const Protection=(()=>{
 const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
 const random=n=>crypto.getRandomValues(new Uint8Array(n));
 function b64(data){
   const bytes=new Uint8Array(data);let s='';
   for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
   return btoa(s);
 }
 function bytes(s,len){
   if(typeof s!=='string')throw Error();
   const b=Uint8Array.from(atob(s),x=>x.charCodeAt(0));
   if(len&&b.length!==len||b64(b)!==s)throw Error();
   return b;
 }
 const aes=b=>crypto.subtle.importKey('raw',b,'AES-GCM',false,['encrypt','decrypt']);
 async function derive(pw,salt){
   if(typeof pw!=='string'||pw.trim().length<10||pw.length>256)throw Error('رمز باید بین ۱۰ و ۲۵۶ نویسه باشد.');
   const k=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveKey']);
   return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:bytes(salt,16)},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 }
 const params=(iv,context)=>({name:'AES-GCM',iv,additionalData:enc.encode(context)});
 async function seal(key,value,context){
   const iv=random(12);
   return {iv:b64(iv),ct:b64(await crypto.subtle.encrypt(params(iv,context),key,enc.encode(JSON.stringify(value))))};
 }
 async function open(key,box,context){
   return JSON.parse(dec.decode(await crypto.subtle.decrypt(params(bytes(box.iv,12),context),key,bytes(box.ct))));
 }
 async function wrap(pw,secret){
   const salt=b64(random(16));
   return {salt,box:await seal(await derive(pw,salt),secret,'studio-key-1')};
 }
 const unwrap=(pw,w)=>derive(pw,w.salt).then(k=>open(k,w.box,'studio-key-1'));
 const session=async(secret,pass,bio=null)=>({secret,pass,bio,key:await aes(bytes(secret,32))});
 async function pack(s,books){
   const data=await seal(s.key,books,'studio-journal-1');
   return JSON.stringify({format:'studio-journal-1',pass:s.pass,bio:s.bio,data});
 }
 async function create(pw,books){
   const secret=b64(random(32)),s=await session(secret,await wrap(pw,secret));
   return {session:s,text:await pack(s,books)};
 }
 function envelope(text){
   const v=JSON.parse(text);
   if(v.format!=='studio-journal-1'||!v.pass||!v.data)throw Error();
   return v;
 }
 async function enroll(signal){
   const C=globalThis.PublicKeyCredential;
   if(!C||!(await C.isUserVerifyingPlatformAuthenticatorAvailable()))throw Error();
   if((await C.getClientCapabilities?.())?.['extension:prf']===false)throw Error();
   const credential=await navigator.credentials.create({signal,publicKey:{
     rp:{name:'Sarmaye PLUS'},user:{id:random(32),name:'sarmaye-plus-local',displayName:'دفتر سرمایه پلاس'},
     challenge:random(32),pubKeyCredParams:[-7,-257].map(alg=>({type:'public-key',alg})),
     hints:['client-device'],
     authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'preferred'},
     extensions:{prf:{}},timeout:60000
   }});
   if(!credential?.getClientExtensionResults().prf?.enabled)throw Error();
   return {id:b64(credential.rawId),salt:b64(random(32))};
 }
 // Dual-tier gesture-safe pairing: ZERO awaits before navigator.credentials.create()
 // so iPhone Safari / standalone PWA preserves transient user activation!
 async function pair(s,signal,bioStore){
   if(!globalThis.PublicKeyCredential||!navigator.credentials?.create)throw Error('این دستگاه یا مرورگر از کلید ورود (Face ID) پشتیبانی نمی‌کند.');
   const salt=random(32),challenge=random(32),userId=random(32);
   const credential=await navigator.credentials.create({signal,publicKey:{
     rp:{name:'Sarmaye PLUS'},user:{id:userId,name:'sarmaye-plus-local',displayName:'دفتر سرمایه پلاس'},
     challenge,pubKeyCredParams:[-7,-257].map(alg=>({type:'public-key',alg})),
     hints:['client-device'],
     authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'preferred'},
     extensions:{prf:{eval:{first:salt}}},timeout:60000
   }});
   if(!credential?.rawId?.byteLength)throw Error('ساخت کلید روی دستگاه کامل نشد.');
   const ad=credential.response?.getAuthenticatorData?.();
   if(ad&&(new Uint8Array(ad)[32]&5)!==5)throw Error('تأیید هویت کاربر (Face ID / اثر انگشت) انجام نشد.');
   const id=b64(credential.rawId);
   const transports=(credential.response?.getTransports?.()||[]).filter(t=>['internal','hybrid'].includes(t));
   const prfOut=credential.getClientExtensionResults?.()?.prf?.results?.first;
   if(prfOut&&prfOut.byteLength===32){
     const wrapKey=await aes(prfOut);
     const box=await seal(wrapKey,s.secret,'studio-device-1');
     await bioStore?.clearBioKeys?.();
     return {id,mode:'prf',salt:b64(salt),...(transports.length?{transports}:{}),box};
   }
   // Tier 2 fallback for iOS 15/16/17, standalone PWA without PRF, or 3rd-party Passkey providers.
   if(!bioStore?.putBioKey)throw Error('ذخیره‌سازی کلید امن دستگاه در این مرورگر در دسترس نیست.');
   const wrapKey=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
   await bioStore.putBioKey(id,wrapKey);
   await bioStore.clearBioKeys?.(id);
   const box=await seal(wrapKey,s.secret,'studio-device-1');
   return {id,mode:'idb',...(transports.length?{transports}:{}),box};
 }
 // ZERO awaits before navigator.credentials.get() to preserve iOS transient user activation.
 async function deviceKey(info,signal,bioStore){
   if(!info?.id||!navigator.credentials?.get)throw Error('کلید Face ID در دسترس نیست.');
   const usePrf=!info.mode||info.mode==='prf';
   const allow={type:'public-key',id:bytes(info.id),...(info.transports?.length?{transports:info.transports}:!info.mode?{transports:['internal']}:{})};
   const c=await navigator.credentials.get({signal,publicKey:{
     challenge:random(32),userVerification:'required',hints:['client-device'],timeout:45000,
     allowCredentials:[allow],
     ...(usePrf?{extensions:{prf:{eval:{first:bytes(info.salt,32)}}}}:{})
   }});
   if(!c||b64(c.rawId)!==info.id||(new Uint8Array(c.response.authenticatorData)[32]&5)!==5)throw Error();
   if(usePrf){
     const output=c.getClientExtensionResults?.()?.prf?.results?.first;
     if(!output||output.byteLength!==32)throw Error();
     return aes(output);
   }
   const key=await bioStore?.getBioKey?.(info.id);
   if(!key)throw Error('کلید Face ID این دستگاه یافت نشد. با رمز وارد شوید و دوباره فعال کنید.');
   return key;
 }
 async function verify(s,pw){
   if(await unwrap(pw,s.pass)!==s.secret)throw Error('رمز فعلی نادرست است.');
   return true;
 }
 async function unlock(pw,text,signal,bioStore){
   const v=envelope(text);
   const secret=pw===null?await open(await deviceKey(v.bio,signal,bioStore),v.bio.box,'studio-device-1'):await unwrap(pw,v.pass);
   const s=await session(secret,v.pass,v.bio);
   return {session:s,books:await open(s.key,v.data,'studio-journal-1')};
 }
 async function change(s,kind,pw,value,signal,bioStore){
   if(await unwrap(pw,s.pass)!==s.secret)throw Error();
   if(kind==='password')return {...s,pass:await wrap(value,s.secret)};
   if(kind==='remove')return {...s,bio:null};
   if(kind!=='pair')throw Error();
   return {...s,bio:{...value,box:await seal(await deviceKey(value,signal,bioStore),s.secret,'studio-device-1')}};
 }
 async function importFile(pw,text){
   const v=JSON.parse(text);
   const plus=v.format==='sarmaye-plus-backup-1';
   if(!plus&&v.format!=='studio-backup-1')throw Error();
   const d=await open(await derive(pw,v.salt),v.data,v.format);
   if((plus?d.kind!=='plus'||!d.transfer:!['practice','sample'].includes(d.kind)||d.transfer)||!Number.isSafeInteger(d.savedAt)||!Number.isFinite(new Date(d.savedAt).getTime())||!Array.isArray(d.events))throw Error();
   return d;
 }
 async function exportFile(pw,events,blank,transfer){
   const salt=b64(random(16)),format=transfer?'sarmaye-plus-backup-1':'studio-backup-1';
   const d={kind:transfer?'plus':blank?'practice':'sample',events,savedAt:Date.now(),...(transfer?{transfer}:{})};
   const text=JSON.stringify({format,salt,data:await seal(await derive(pw,salt),d,format)});
   if(JSON.stringify(await importFile(pw,text))!==JSON.stringify(d))throw Error();
   return text;
 }
 return {create,pack,sealInbox:(s,k,data)=>seal(s.key,data,'plus-inbox-v1/'+k),
   openInbox:(s,k,box)=>open(s.key,box,'plus-inbox-v1/'+k),unlock,enroll,pair,verify,change,importFile,exportFile,envelope};
})();
if(typeof module!=='undefined')module.exports=Protection;
