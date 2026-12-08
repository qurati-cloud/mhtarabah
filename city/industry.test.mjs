import {sites,raw,prices,products,route,cleanIndustry,load,deliver,produce,sell,rank,blocks,industryBlocked,industryFlat,supplier,buySupply,recordFinance,startShift,advanceShift,cancelShift,nextShift,shiftPoints,machinePose,shiftStages,freightDock,freightRoute,freightSession,finishFreight,freightCrates,freightRoadRects} from './industry.mjs';
function test(){let c=0;const ok=(v,m)=>{if(!v)throw Error(m);c++};for(let j=0;j<30;j++){const s=cleanIndustry(null),farm={wheat:4,milkFarm:4,wool:4,tomato:4};for(const p of raw){ok(!load(s,s.seq,"farm",p,5,farm),"overdraw");let seq=s.seq;ok(load(s,seq,"farm",p,4,farm),"load");ok(farm[p]===0,"deduction");ok(!load(s,seq,"farm",p,1,farm),"stale");ok(!deliver(s,s.seq,"market"),"wrong destination");seq=s.seq;ok(deliver(s,seq,"depot"),"depot");ok(!deliver(s,seq,"depot"),"duplicate");let id=route("depot",p);ok(load(s,s.seq,"depot",p,4),"dispatch");ok(deliver(s,s.seq,id),"factory");seq=s.seq;ok(produce(s,seq,id,2),"produce");ok(!produce(s,seq,id),"stale production");let out=sites.find(x=>x.id===id).output;ok(s.stock[id][out]===2,"output");while(route(id,out)!=="market"){const next=route(id,out);ok(load(s,s.seq,id,out,2),"intermediate");ok(deliver(s,s.seq,next),"intermediate delivery");ok(produce(s,s.seq,next,2),"intermediate production");id=next;out=sites.find(x=>x.id===id).output;}ok(load(s,s.seq,id,out,2),"final cargo");ok(deliver(s,s.seq,"market"),"market");seq=s.seq;ok(sell(s,seq,out,2,prices[out])?.amount===2*prices[out],"invoice");ok(!sell(s,seq,out,2,1),"duplicate sale");ok(s.stock.market[out]===0,"sale deduction");}ok(s.receipts.length===4,"four invoices");ok(JSON.stringify(cleanIndustry(s))===JSON.stringify(s),"roundtrip");ok(!produce(s,s.seq,"depot"),"invalid production");}const s=cleanIndustry(null);s.stock.depot.wheat=9999;ok(load(s,0,"farm","wheat",1,{wheat:1}),"pickup");ok(!deliver(s,s.seq,"depot")&&s.cargo.qty===1,"full storage");for(const a of sites){ok(!industryBlocked(a.x,a.z+8,.4),"dock");ok(!industryBlocked(a.x,a.z+5,.4),"entry");ok(!industryBlocked(a.x,a.z-1,.4),"machine approach");ok(industryBlocked(a.x-8,a.z,.4),"wall");ok(industryBlocked(a.x,a.z-3.8,.4),"equipment");ok(industryFlat(a.x,a.z+8)===0,"flat");}return c;}
console.log(test()+' checks passed');

function extensionTest(){let c=0;const ok=(v,m)=>{if(!v)throw Error(m);c++};
 const old=cleanIndustry({stock:{mill:{wheat:7},market:{bread:3}},counts:{mill:8},seq:4,cargo:{from:'mill',to:'bakery',product:'flour',qty:2},receipts:[{id:3,product:'bread',qty:1,amount:14}]});
 ok(old.stock.mill.wheat===7&&old.stock.market.bread===3&&old.counts.mill===8&&old.cargo.qty===2&&old.receipts.length===1&&old.finance.income===0,'migration');
 for(let j=0;j<25;j++){
   const s=cleanIndustry(null);let revenue=0,expense=0;
   for(const p of Object.keys(supplier)){
     const dest=route('depot',p),r=sites.find(a=>a.id===dest),qty=r.cost*2,price=supplier[p];let seq=s.seq;
     ok(!buySupply(s,seq,p,qty,price,price*qty-1),'insufficient funds');
     ok(!buySupply(s,seq,p,0,price,10000),'zero qty');
     ok(buySupply(s,seq,p,qty,price,10000),'buy supply');
     ok(!buySupply(s,seq,p,qty,price,10000),'stale purchase');
     ok(s.stock.depot[p]===qty,'purchased quantity');
     ok(recordFinance(s,-qty*price),'expense');expense+=qty*price;
     ok(load(s,s.seq,'depot',p,qty),'load purchased material');
     ok(deliver(s,s.seq,dest),'deliver material');
     ok(!produce(s,s.seq,dest,2,r.cost+1),'configured insufficient materials');
     seq=s.seq;ok(produce(s,seq,dest,2,r.cost),'production');
     ok(!produce(s,seq,dest,2,r.cost),'duplicate production');
     ok(s.stock[dest][p]===0,'material deduction');
     let id=dest,out=r.output;
     while(route(id,out)!=='market'){
       const next=route(id,out);ok(Boolean(next),'valid route');
       ok(load(s,s.seq,id,out,2)&&deliver(s,s.seq,next),'intermediate shipment');
       ok(produce(s,s.seq,next,2),'intermediate processing');
       id=next;out=sites.find(x=>x.id===next).output;
     }
     ok(load(s,s.seq,id,out,2)&&deliver(s,s.seq,'market'),'finished goods delivery');
     seq=s.seq;const rec=sell(s,seq,out,2,prices[out]);
     ok(rec?.amount===2*prices[out],'sale receipt');
     ok(!sell(s,seq,out,2,prices[out]),'no duplicate sale');
     ok(recordFinance(s,rec.amount),'income');revenue+=rec.amount;
   }
   ok(s.finance.income===revenue&&s.finance.expense===expense,'cash flow');
   ok(JSON.stringify(cleanIndustry(s))===JSON.stringify(s),'save roundtrip');
 }
 const s=cleanIndustry(null);ok(!buySupply(s,0,'wheat',2,0,0),'no duplicate farm supplier');ok(!buySupply(s,0,'fruit',1,-1,0),'negative price');s.stock.depot.fruit=9999;ok(!buySupply(s,0,'fruit',1,1,100),'capacity');
 ok(!recordFinance(s,Infinity),'invalid finance');ok(s.seq===0,'failures leave seq');
 for(const a of sites){ok(!industryBlocked(a.x,a.z+8,.4),'dock');ok(!industryBlocked(a.x,a.z-1,.4),'work approach');for(const b of sites)if(b!==a)ok(Math.hypot(a.x-b.x,a.z-b.z)>26,'site separation');}
 return c;
}

console.log(extensionTest()+' expansion checks passed');

function shiftTest(){let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++};
 for(let j=0;j<20;j++)for(const site of sites.filter(s=>s.input)){
 const s=cleanIndustry(null);ok(!startShift(s,0,site.id,1,site.cost,5),'needs raw');s.stock[site.id][site.input]=site.cost*3;
 ok(!startShift(s,0,site.id,2,site.cost,5),'rank cap');ok(startShift(s,0,site.id,1,site.cost,5),'start');const id=s.shift.id;
 ok(!startShift(s,s.seq,site.id,1,site.cost,5),'one shift');ok(!advanceShift(s,s.seq,id,site.id,'pack'),'no skipping');
 for(const stage of shiftStages){let seq=s.seq;ok(nextShift(s)?.stage===stage,'next');ok(!advanceShift(s,seq,id+1,site.id,stage),'wrong id');ok(advanceShift(s,seq,id,site.id,stage),'step');ok(!advanceShift(s,seq,id,site.id,stage),'stale');ok(JSON.stringify(cleanIndustry(s))===JSON.stringify(s),'saved state');if(stage!=='pack')ok(s.stock[site.id][site.output]===0&&s.stock[site.id][site.input]===site.cost*3,'no early output');}
 ok(s.shift===null&&s.stock[site.id][site.output]===1&&s.stock[site.id][site.input]===site.cost*2&&s.counts[site.id]===1,'final stock and count');ok(!advanceShift(s,s.seq,id,site.id,'pack'),'no duplicate completion');
 ok(startShift(s,s.seq,site.id,1,site.cost,5),'restart');ok(cancelShift(s,s.seq,s.shift.id),'cancel');ok(s.stock[site.id][site.output]===1,'no cancel payout');
 }
 for(const p of shiftPoints){ok(!industryBlocked(p.x,p.z,.4),'station clear');for(let i=0;i<=10;i++){const a=machinePose(p.stage,i/10);ok(Object.values(a).every(Number.isFinite),'finite animation');}}
 return n;}

console.log(shiftTest()+' staged shift checks passed');

function freightTest(){let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++};
 for(let j=0;j<20;j++)for(const from of sites)for(const product of products){const to=route(from.id,product);if(!to)continue;const s=cleanIndustry(null);s.stock[from.id][product]=5;ok(load(s,0,from.id,product,5,null,true),'load');const a=freightSession(s,3);ok(a&&a.qty===5&&a.product===product,'session');ok(!deliver(s,s.seq,to),'no manual bypass');ok(JSON.stringify(cleanIndustry(s))===JSON.stringify(s),'persistent cargo');ok(!finishFreight(s,s.seq,{...a,qty:6}),'reject altered cargo');ok(!finishFreight(s,s.seq,{...a,id:a.id+1}),'reject wrong id');ok(!finishFreight(s,s.seq-1,a),'reject stale');ok(s.stock[to][product]===0,'no early goods');ok(finishFreight(s,s.seq,a),'finish');ok(s.stock[to][product]===5&&s.cargo===null,'stock');ok(!finishFreight(s,s.seq,a),'no replay');}
 for(const a of sites)for(const b of sites){if(a===b)continue;const r=freightRoute(a.id,b.id);ok(r.total>0,'distance');ok(r.pts[0].x===a.x&&r.pts.at(-1).x===b.x,'endpoints');}
 for(let i=1;i<=20;i++)ok(freightCrates(i)>=1&&freightCrates(i)<=8,'crate bound');
 return n;}

console.log(freightTest()+' freight checks passed');
