'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Tx=require('../transactions'),Book=require('../book'),{entries}=require('./ux23-fixture.cjs');
const rows=Book.read(entries,true).rows;
test('23.1 money in and out is independent of opening value, debt and loan interest',()=>{
 const expected={incoming:700000000n-12500000n+20000000n+1001n,outgoing:92000n+80000000n+1821800n+8500000n+123n,net:617087078n};
 assert.deepEqual(Tx.aggregate(rows,''),expected);
 assert.equal(Tx.aggregate(rows,'A').net,897408878n-310000000n);
 assert.equal(Tx.aggregate(rows,'B').net,53678200n-24000000n);
});
test('23.1 transfer fee only once for both accounts, full movement for each side',()=>{
 const transfer=rows.filter(e=>e.id==='t');
 assert.deepEqual(Tx.aggregate(transfer,''),{incoming:0n,outgoing:92000n,net:-92000n});
 assert.equal(Tx.aggregate(transfer,'A').net,-11592000n);
 assert.equal(Tx.aggregate(transfer,'B').net,11500000n);
 assert.equal(Tx.balances(rows,'A',0).get('t'),298408000n);
 assert.equal(Tx.balances(rows,'B',0).get('t'),35500000n);
 assert.equal(Tx.balances(rows,'A',0).get('inc'),897408878n);
});
test('23.1 reversal removes old expense, adjustment changes balance without being spending',()=>{
 const at=entries.at(-1).at;
 const fixed=Book.read([...entries,{kind:'reverse',target:'fee',id:'r',at},{kind:'balanceAdjust',direction:'income',amount:12.3,account:'A',at,id:'adj',reason:'opening'}],true).rows;
 assert(!fixed.some(e=>e.id==='fee'));
 assert.equal(Tx.aggregate(fixed,'A').net,587409001n);
 assert.equal(Tx.balances(fixed,'A',0).get('adj'),897409124n);
});
test('23.1 Saturday begins Iranian week and Jalali month crosses year',()=>{
 const saturday=Date.UTC(2026,2,21,8),day=86400000;
 assert.notEqual(Tx.bucket(saturday-day,'week'),Tx.bucket(saturday,'week'));
 assert.equal(Tx.bucket(saturday+day*6,'week'),Tx.bucket(saturday,'week'));
 assert.equal(Tx.bucket(saturday,'month'),1405*12);
 assert.equal(Tx.bucket(saturday-day,'month'),1405*12-1);
});
test('23.1 high turnover stays exact in rials, seed 231',()=>{
 let seed=231,plus=0n,minus=0n;
 const sample=Array.from({length:30000},(_,i)=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const n=BigInt(seed%100000)+1000000000000n;
  if(i%2)plus+=n;else minus+=n;
  return {account:'z',kind:i%2?'income':'expense',diff:{flow:Number(i%2?n:-n)/10}};
 });
 assert.deepEqual(Tx.aggregate(sample,''),{incoming:plus,outgoing:minus,net:plus-minus});
});
