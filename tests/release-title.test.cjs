'use strict';
const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict');
const script=fs.readFileSync(path.join(__dirname,'browser.cjs'),'utf8');
const regex=new RegExp(script.match(/assert\.match\(await p\.title\(\),\/(.*?)\/\)/)[1]);
const prefix='Sarmaye PLUS · سرمایه پلاس ';
for(const [v,ok] of [['۲۵٫۲',true],['۲۵٫۲٫۱',false],['۲۵٫۱',true],['۲۵٫۱٫۱',false],['۲۵٫۰',true],['۲۵٫۰٫۱',false],['۲۴٫۹',true],['۲۴٫۹٫۱',false],['۲۴٫۸',true],['۲۴٫۸٫۱',false],['۲۴٫۷',true],['۲۴٫۷٫۱',false],['۲۴٫۶',true],['۲۴٫۶٫۱',false],['۲۴٫۵',true],['۲۴٫۵٫۱',false],['۲۴٫۴',true],['۲۴٫۴٫۱',false],['۲۴٫۳',true],['۲۴٫۳٫۱',false],['۲۴٫۲',true],['۲۴٫۲٫۱',false],['۲۴٫۱',true],['۲۴٫۱٫۱',false],['۲۴٫۰',true],['۲۴٫۰٫۱',false],['۲۳٫۲',true],['۲۳٫۲٫۱',false],['۲۳٫۱',true],['۲۳٫۱٫۱',false],['۲۳٫۰',true],['۲۳٫۰٫۱',false],['۲۲٫۰',true],['۲۲٫۰٫۱',false],['۲۱٫۸',true],['۲۱٫۹',true],['۲۱٫۹٫۱',true],['۲۱٫۸۰',false],['۲۱٫۹٫۱۰',false],['۲۱٫۹ extra',false]]){
 test('IA-05 exact parent '+v,()=>assert.equal(regex.test(prefix+v),ok));
}
test('IA-05 reject prefixed lookalike',()=>assert.equal(regex.test('other '+prefix+'۲۱٫۸'),false));
test('IA-05 distinguish candidate from prior build',()=>{
 const title=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').match(/<title>(.+?)<\/title>/)[1];
 assert.equal(title,'Sarmaye PLUS · سرمایه پلاس ۲۵٫۳');
 assert.equal(regex.test(title),false);
});
