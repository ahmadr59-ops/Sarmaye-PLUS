const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../book');
const {buildCsv} = require('../shared');

test('D06 signed CSV details reconcile independently before delivery, after delivery and on settlement', () => {
  const at = Date.UTC(2026,11,26);
  const a = {at,id:'A',kind:'newAccount',name:'الف',amount:10000000};
  const b = {at,id:'B',kind:'newAccount',name:'ب',amount:2000000};
  const order = {at,id:'purchase',kind:'order',side:'buy',currency:'USD',quantity:10000,amount:100000};
  const paid = {at,id:'p',kind:'settle',currency:'USD',account:'A',order:'purchase',amount:4000000,paidBefore:0};
  const delivered = {at,id:'d',kind:'deliver',currency:'USD',order:'purchase',amount:10000000};
  const rest = {...paid,id:'balance',amount:6000000,paidBefore:4000000};
  for (const [actions,pending] of [[[paid],4000000],[[delivered],-10000000],
    [[paid,delivered],-6000000],[[delivered,paid,rest],0]]) {
    const ledger = B.read([a,b,order,...actions],true);
    const lines = buildCsv(ledger,'balances').split('\r\n').slice(1);
    const lastColumn = line => BigInt(line.match(/,"(-?\d+)"$/)[1]);
    const total = lastColumn(lines.pop());
    const detail = lines.reduce((sum,line)=>sum+lastColumn(line),0n);
    assert.equal(detail,12000000n);
    assert.equal(total,detail);
    const exposure = lines.filter(line=>line.includes('purchase'));
    assert.equal(exposure.length,pending?1:0);
    if(pending)assert.equal(lastColumn(exposure[0]),BigInt(pending));
  }
});
