'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const parse=require('../finance').parseStatementJSON;
const one='{"date":"1405/10/05","amount":500}';
const wrap=raw=>'{"unit":"toman","rows":['+raw+']}';
const rawCases=[
 ['unit','{"unit":"rial","unit":"toman","rows":['+one+']}'],
 ['rows','{"unit":"toman","rows":['+one+'],"rows":[{"date":"1405/10/05","amount":600}]}'],
 ['amount',wrap('{"date":"1405/10/05","amount":5,"amount":5000}')],
 ['same value',wrap('{"date":"1405/10/05","amount":5,"amount":5}')],
 ['reversed units','{"unit":"toman","unit":"rial","rows":['+one+']}'],
 ['escaped',wrap(one+',{"date":"1405/10/05","amount":1,"\\u0061mount":2}')],
 ['nested',wrap('{"date":{"y":1405,"m":10,"d":5,"d":6},"amount":4}')],
 ['nested array',wrap('{"date":"1405/10/05","meta":[{"x":0,"x":1}],"amount":10}')],
 ['escaped quote',wrap('{"date":"1405/10/05","amount":1,"a\\"b":0,"a\\u0022b":2}')],
 ['escaped surrogate',wrap('{"date":"1405/10/05","amount":1,"😀":0,"\\ud83d\\ude00":2}')],
 ['id',wrap('{"date":"1405/10/05","amount":99,"id":"a","id":"b"}')]
];
for(const [field,raw] of rawCases)test('IA-01 duplicate '+field+' stops the entire file',()=>{
 assert.throws(()=>parse(raw),e=>/تکرار/.test(e.message)&&/نویسه/.test(e.message));
});
test('IA-01 scopes, delimiters inside strings and repeated names across rows stay legal',()=>{
 const note='الف \\ "amount":4, "amount":6 } ] { [';
 const r={date:'1405/10/05',amount:3.1,note,meta:{amount:4}};
 assert.deepEqual(parse(JSON.stringify({unit:'toman',rows:[r,{...r,amount:-3.1}],total:0})).map(x=>x.note),[note,note]);
 for(const token of ['01','1.','.1','1e-2','1e3','--1','1.02','1.00000000000000000001','2 3']){
  assert.throws(()=>parse(wrap('{"date":"1405/10/05","amount":'+token+'}')));
 }
});
test('IA-01 exact decimal tokens even without a reviver source context',()=>{
 const native=JSON.parse;
 try{
  JSON.parse=(text,rev)=>native(text,rev?((k,v)=>rev(k,v)):undefined);
  assert.throws(()=>parse(wrap('{"date":"1405/10/05","amount":1.00000000000000000001}')));
  assert.equal(parse(wrap('{"date":"1405/10/05","amount":1.1}'))[0].amount,1.1);
 }finally{JSON.parse=native}
});
