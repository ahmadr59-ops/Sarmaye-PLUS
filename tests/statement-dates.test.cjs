'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const parse=require('../finance').parseStatementJSON;
const date='1405/10/05',jalali='۱۴۰۵/۱۰/۰۵';
const file=fields=>JSON.stringify({unit:'toman',rows:[{date,amount:123},{amount:300,...fields}]});
for(const [i,fields] of [
 {date,jalali:'1405/10/06'},{jalali:date,date:'1405/10/06'},
 {date,y:1405,m:10,d:4},{date,y:1405},{date:null,jalali},
 {y:1405,m:10,d:4,day:5},{date:{y:1405,m:10,d:5,day:6}},
 {date,jalali:'invalid'},{date:'1404/12/30',jalali},{date,day:5},
 {date:'2026-12-26T20:30:00Z',jalali}
].entries())test('IA-02 reject conflicting or incomplete dates atomically '+i,()=>{
 assert.throws(()=>parse(file(fields)),e=>/تاریخ/.test(e.message)&&/2/.test(e.message));
});
test('IA-02 equivalent dates and Tehran midnight boundary',()=>{
 for(const fields of [{date,jalali},{date,jalali,y:1405,m:10,d:5,day:5},
 {y:1405,m:10,day:5},{date:{y:1405,m:10,d:5}},{jalali:'١٤٠٥/١٠/٠٥'},
 {date:'2026-12-26T20:29:59Z',jalali}])
 assert.deepEqual(parse(file(fields))[1].date,{y:1405,m:10,d:5});
});