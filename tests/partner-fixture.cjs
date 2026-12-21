'use strict';
// Legacy bank, FX and property backups. Bank IDs and settlement IDs are independent.
module.exports=function partnerFiles(multi=false){
 const {s,fx,property}=require('../trial').files('advanced');
 s.schemaVersion=2;s.cats={income:[],expense:[]};
 const p=property.state;
 p.schemaVersion=1;
 const r=p.payments[0];
 p.settlements=[{id:'p1',amount:1500000,dir:'out',partner:r.ownership.partner,year:r.date.y,date:r.date}];
 s.tx.push({id:'pay',accId:'bank',day:r.date.d,m:r.date.m,y:r.date.y,a:1500000,tp:'expense',nature:'operating',dsc:'تسویه با شریک'});
 if(multi){
  p.properties.push({...p.properties[0],id:'shop',name:'فروشگاه'});
  s.amlakDep.portfolio={value:3000000000,count:2,covered:2,stale:0};
  p.contracts.push({id:'leaseShop',tenantId:'person',propertyId:'shop',periods:[{sy:1405,sm:7,sd:6,rent:5000000,dur:12}],deposit:0,status:'active',moves:[]});
  p.payments.push({...r,id:'shopPay',bankId:'shopReceipt',amount:5000000,contractId:'leaseShop'});
  const rent=s.tx.find(t=>t.id==='rent');
  s.tx.push({...rent,id:'shopRent',a:5000000,home:{id:'shopReceipt',pid:'shop',kind:'rent'}});
 }
 return [s,fx,property];
};
