'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../book');
const F = require('../finance');
const at = Date.UTC(2026, 11, 26, 6);
const date = '1405/10/05';
const parse = (rows, ledger = [], account = 'A', unit = 'toman') =>
  F.parseStatementJSON(JSON.stringify({unit, rows}), ledger, account);

test('D01 statement matches gross, split fee and credit against one transfer', () => {
  const events = [
    {at, kind:'newAccount', id:'A', name:'الف', amount:10000000},
    {at, kind:'newAccount', id:'B', name:'ب', amount:2000000},
    {at, kind:'transfer', id:'t', account:'A', to:'B', amount:1000000, fee:10000}
  ];
  const book = B.read(events, true);
  const original = JSON.stringify(book);
  for (const [account, amount] of [['A',-1010000], ['A',-1000000], ['A',-10000], ['B',1000000]]) {
    assert.equal(parse([{date,amount}], book.rows, account)[0].duplicate, true);
  }
  assert.equal(parse([{date, amount:1000000}], book.rows)[0].duplicate, false);
  assert.equal(parse([{date:'1405/10/04', amount:-1010000}], book.rows)[0].duplicate, false);
  assert.equal(JSON.stringify(book), original);
  assert.deepEqual([book.state.cash.A,book.state.cash.B,book.summary.cash,book.state.expense],
    [8990000,3000000,11990000,10000]);
});

test('D02 explicit file or row units, exact rial precision, no implicit or conflicting defaults', () => {
  for (const unit of ['ریال','ريال','IRR','rial',' RIAL ']) {
    assert.equal(parse([{date,amount:'۲٬۰۰۰٬۰۰۰'}], [], 'A', unit)[0].amount,200000);
    assert.equal(parse([{date,amount:1}], [], 'A', unit)[0].amount,0.1);
  }
  for (const unit of ['تومان','IRT','toman']) {
    assert.equal(parse([{date,amount:1.1}], [], 'A', unit)[0].amount,1.1);
  }
  const row = {date, amount:100};
  assert.equal(F.parseStatementJSON(JSON.stringify([{...row,currency:'IRR'}]))[0].amount,10);
  assert.throws(()=>F.parseStatementJSON(JSON.stringify([row])));
  assert.throws(()=>parse([{...row,unit:'IRR'}]));
  assert.throws(()=>parse([{...row,currency:'IRR',unit:'IRT'}]));
  assert.throws(()=>parse([row], [], 'A', 'unknown'));
  assert.throws(()=>parse([{date,amount:1.5}], [], 'A', 'rial'));
});

test('D03 bank reference scopes, ambiguity, conflicts, and replay after an edit', () => {
  const row = {date,amount:250000,id:'bank-ref-1'};
  const another = {...row,id:'bank-ref-2'};
  const selected = rows => rows.filter(r=>!r.duplicate).length;
  assert.equal(selected(parse([row,row])),1);
  assert.equal(selected(parse([row,another])),2);
  assert.throws(()=>parse([row,{...row,amount:250001}]));
  const unknown = {date,amount:250000};
  assert.equal(selected(parse([unknown,unknown])),1);
  const event = {id:'in',kind:'income',at,account:'A',amount:250000,statementId:row.id};
  const base = [{at,id:'A',kind:'newAccount',amount:0,name:'الف'},event];
  const book = B.read(base,true);
  assert.equal(selected(parse([row],book.rows)),0);
  assert.equal(selected(parse([another],book.rows)),1);
  assert.equal(selected(parse([row],book.rows,'B')),1);
  assert.throws(()=>B.read([...base,{...event,id:'dup'}],true));
  const edited = B.read([...base,{id:'cancel',kind:'reverse',at,target:'in'},
    {...event,id:'edited',replaces:'in',statementId:undefined}],true);
  assert.equal(selected(parse([row],edited.rows)),0);
  assert.throws(()=>parse([{...row,amount:1}],edited.rows));
});

test('D05 reject invalid amounts, rows, directions, counts, dates and totals atomically', () => {
  const valid = {date,amount:1234};
  for (const amount of ['2000oops','1,2','1 00','0.01',false,[],null,'1e4','1,00,000','--900','9007199254740991.1']) {
    assert.throws(()=>parse([valid,{date,amount}]), /۲|2/);
  }
  for(const entry of [null,{}, {date,credit:200000,debit:1000},
    {...valid,credit:900},{...valid,tp:'other'}, {date,amount:-100,direction:'income'},
    {...valid,date:'1405/07/31'},{...valid,date:{y:1405,m:0,d:1}}]){
    assert.throws(()=>parse([valid,entry]));
  }
  const file={unit:'toman',rows:[valid,{date,amount:-10}],count:2,total:1224};
  const check=data=>F.parseStatementJSON(JSON.stringify({...file,...data}));
  assert.equal(check({}).length,2);
  assert.throws(()=>check({total:1200}));
  assert.throws(()=>check({count:3}));
  assert.throws(()=>check({transactions:[valid]}));
  assert.equal(parse([{date,debit:12,credit:0}])[0].direction,'expense');
  assert.equal(parse([{date,amount:'۱٬۲۳۴٫۵'}])[0].amount,1234.5);
  assert.throws(()=>parse(Array(2001).fill(valid)));
  let seed=2191226;
  for(let i=0;i<500;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    assert.throws(()=>parse([{date,amount:String(seed%500000+1)+'invalid'+i}]));
  }
});
