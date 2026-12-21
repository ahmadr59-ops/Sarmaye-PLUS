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
     rp:{name:'سرمایه آزمایشی'},user:{id:random(32),name:'دفتر آزمایشی',displayName:'سرمایه'},
     challenge:random(32),pubKeyCredParams:[-7,-257].map(alg=>({type:'public-key',alg})),
     authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'required'},
     extensions:{prf:{}},timeout:60000
   }});
   if(!credential?.getClientExtensionResults().prf?.enabled)throw Error();
   return {id:b64(credential.rawId),salt:b64(random(32))};
 }
 async function deviceKey(info,signal){
   const c=await navigator.credentials.get({signal,publicKey:{
     challenge:random(32),userVerification:'required',timeout:45000,
     allowCredentials:[{type:'public-key',id:bytes(info.id),transports:['internal']}],
     extensions:{prf:{eval:{first:bytes(info.salt,32)}}}
   }});
   const output=c?.getClientExtensionResults().prf?.results?.first;
   if(!output||output.byteLength!==32||b64(c.rawId)!==info.id||(new Uint8Array(c.response.authenticatorData)[32]&5)!==5)throw Error();
   return aes(output);
 }
 async function unlock(pw,text,signal){
   const v=envelope(text);
   const secret=pw===null?await open(await deviceKey(v.bio,signal),v.bio.box,'studio-device-1'):await unwrap(pw,v.pass);
   const s=await session(secret,v.pass,v.bio);
   return {session:s,books:await open(s.key,v.data,'studio-journal-1')};
 }
 async function change(s,kind,pw,value,signal){
   if(await unwrap(pw,s.pass)!==s.secret)throw Error();
   if(kind==='password')return {...s,pass:await wrap(value,s.secret)};
   if(kind==='remove')return {...s,bio:null};
   if(kind!=='pair')throw Error();
   return {...s,bio:{...value,box:await seal(await deviceKey(value,signal),s.secret,'studio-device-1')}};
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
   openInbox:(s,k,box)=>open(s.key,box,'plus-inbox-v1/'+k),unlock,enroll,change,importFile,exportFile,envelope};
})();
if(typeof module!=='undefined')module.exports=Protection;
