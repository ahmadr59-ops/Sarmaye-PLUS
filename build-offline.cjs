'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name));
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
const html=read('index.html').toString();
const version=read('offline.js').toString().match(/const version='(\d+(?:\.\d+)+(?:-rc\d+)?)'/)[1];
if(JSON.parse(read('manifest.webmanifest')).version!==version)throw Error('Manifest version mismatch');
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',webmanifest:'application/manifest+json',woff2:'font/woff2',png:'image/png'};
const assets={};
for(const item of ['index.html',...[...html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].map(m=>m[1]),...JSON.parse(read('manifest.webmanifest')).icons.map(i=>i.src.slice(2))]){
 const [name,query]=item.split('?'),ext=name.split('.').pop();
 if(!/^[a-zA-Z0-9.-]+$/.test(name)||!Object.hasOwn(types,ext)||(['js','css'].includes(ext)&&query!=='v='+version))throw Error(item);
 const data=read(name);assets[name]={mime:types[ext],hash:hash(data),body:data.toString('base64')};
}
const old=read('sw.js').toString(),start=old.indexOf('const VERSION='),end=old.indexOf('// Self-contained static distribution.');
if(start<0||end<=start)throw Error('Missing worker boundary');
const body=JSON.stringify(assets,null,1);
const result=old.slice(0,start)+'const VERSION="'+version+'",REVISION=\''+hash(body).slice(0,24)+'\';\nconst ASSETS='+body+';\n'+old.slice(end);
if(process.argv.includes('--check')){if(result!==old)throw Error('Rebuild offline assets')}
else fs.writeFileSync(path.join(__dirname,'sw.js'),result);
