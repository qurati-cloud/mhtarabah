export const sites=[{"id":"depot","input":null,"output":null,"cost":0,"wage":0,"x":-540,"z":180,"color":7900318},{"id":"mill","input":"wheat","output":"flour","cost":2,"wage":4,"x":-500,"z":180,"color":12886378},{"id":"bakery","input":"flour","output":"bread","cost":1,"wage":5,"x":-460,"z":180,"color":12684649},{"id":"dairy","input":"milkFarm","output":"cheese","cost":2,"wage":5,"x":-420,"z":180,"color":7974588},{"id":"textile","input":"wool","output":"fabric","cost":2,"wage":4,"x":-380,"z":180,"color":9865906},{"id":"tailor","input":"fabric","output":"garment","cost":1,"wage":5,"x":-340,"z":180,"color":7510920},{"id":"cannery","input":"tomato","output":"sauce","cost":2,"wage":5,"x":-300,"z":180,"color":12158820},{"id":"market","input":null,"output":null,"cost":0,"wage":0,"x":-260,"z":180,"color":10006135},{"id":"juice","input":"fruit","output":"juiceBottle","cost":2,"wage":5,"x":-540,"z":228,"color":15115358},{"id":"chocolate","input":"cocoa","output":"chocolateBar","cost":2,"wage":6,"x":-500,"z":228,"color":10384989},{"id":"furniture","input":"timber","output":"furnitureSet","cost":3,"wage":8,"x":-460,"z":228,"color":12163694},{"id":"paper","input":"pulp","output":"notebook","cost":2,"wage":5,"x":-420,"z":228,"color":12109513},{"id":"recycle","input":"plasticScrap","output":"recycledPellets","cost":2,"wage":5,"x":-380,"z":228,"color":7971719},{"id":"toys","input":"recycledPellets","output":"toy","cost":1,"wage":6,"x":-340,"z":228,"color":13673672},{"id":"construction","input":"aggregate","output":"buildingBlock","cost":3,"wage":7,"x":-300,"z":228,"color":10132892},{"id":"auto","input":"carParts","output":"assembledCar","cost":3,"wage":10,"x":-260,"z":228,"color":7442086},{"id":"glass","input":"silica","output":"glassware","cost":2,"wage":6,"x":-220,"z":228,"color":7976382},{"id":"water","input":"waterRaw","output":"waterBottle","cost":2,"wage":4,"x":-180,"z":228,"color":6924500}];
export const raw=["wheat","milkFarm","wool","tomato"];
export const prices={"bread":14,"cheese":16,"garment":19,"sauce":13,"juiceBottle":14,"chocolateBar":19,"furnitureSet":32,"notebook":12,"toy":19,"buildingBlock":17,"assembledCar":65,"glassware":16,"waterBottle":8};
export const supplier={"fruit":3,"cocoa":4,"timber":5,"pulp":2,"plasticScrap":1,"aggregate":2,"carParts":12,"silica":3,"waterRaw":1};
export const products=["wheat","milkFarm","wool","tomato","flour","bread","cheese","fabric","garment","sauce","fruit","juiceBottle","cocoa","chocolateBar","timber","furnitureSet","pulp","notebook","plasticScrap","recycledPellets","toy","aggregate","buildingBlock","carParts","assembledCar","silica","glassware","waterRaw","waterBottle"];
export function route(from,p){if(!products.includes(p))return null;if(from==="farm"||from==="animals")return raw.includes(p)?"depot":null;if(from==="depot")return (raw.includes(p)||Object.hasOwn(supplier,p))?sites.find(s=>s.input===p)?.id??null:null;if(!sites.some(s=>s.id===from&&s.output===p))return null;return sites.find(s=>s.input===p)?.id??(Object.hasOwn(prices,p)?"market":null);}
function bounded(v,max=9999){return Number.isSafeInteger(v)&&v>=0?Math.min(v,max):0;}
export function cleanIndustry(o){const stock={},counts={};for(const s of sites){stock[s.id]={};for(const p of products)stock[s.id][p]=bounded(o?.stock?.[s.id]?.[p]);counts[s.id]=bounded(o?.counts?.[s.id],1000000);}const c=o?.cargo,cargo=c&&c.to&&route(c.from,c.product)===c.to&&Number.isSafeInteger(c.qty)&&c.qty>0&&c.qty<=20?{from:c.from,to:c.to,product:c.product,qty:c.qty,...(Number.isSafeInteger(c.truckId)&&c.truckId>0&&c.truckId<=o.seq&&freightRoute(c.from,c.to)?{truckId:c.truckId}:{})}:null;const seq=bounded(o?.seq,Number.MAX_SAFE_INTEGER-1);const receipts=(Array.isArray(o?.receipts)?o.receipts:[]).filter(r=>r&&Object.hasOwn(prices,r.product)&&Number.isSafeInteger(r.id)&&r.id>0&&r.id<=seq&&Number.isSafeInteger(r.qty)&&r.qty>0&&r.qty<=20&&Number.isSafeInteger(r.amount)&&r.amount>=0&&r.amount<=200000).slice(-40).map(r=>({id:r.id,product:r.product,qty:r.qty,amount:r.amount}));return {stock,counts,cargo,seq,receipts,deliveries:bounded(o?.deliveries,1000000),finance:{income:bounded(o?.finance?.income,Number.MAX_SAFE_INTEGER),expense:bounded(o?.finance?.expense,Number.MAX_SAFE_INTEGER)},shift:cleanShift(o?.shift)?.id<=seq?cleanShift(o.shift):null};}
function valid(s,seq){return Number.isSafeInteger(seq)&&s.seq===seq&&seq<Number.MAX_SAFE_INTEGER-2;}
export function load(s,seq,from,p,qty,source,truck=false){const to=route(from,p),inv=from==="farm"||from==="animals"?source:s.stock[from];if(!valid(s,seq)||s.cargo||!to||!inv||!Object.hasOwn(inv,p)||!Number.isSafeInteger(qty)||qty<1||qty>20||!Number.isSafeInteger(inv[p])||inv[p]<qty)return false;if(truck&&!freightRoute(from,to))return false;inv[p]-=qty;s.seq++;s.cargo={from,to,product:p,qty,...(truck?{truckId:s.seq}:{})};return true;}
export function deliver(s,seq,to,truckId=null){const c=s.cargo;if(!valid(s,seq)||!c||(c.truckId&&truckId!==c.truckId)||c.to!==to||route(c.from,c.product)!==to||s.stock[to][c.product]+c.qty>9999)return false;s.stock[to][c.product]+=c.qty;s.cargo=null;s.seq++;s.deliveries=Math.min(1000000,s.deliveries+1);return true;}
export function produce(s,seq,id,n=1,unitCost=null){const r=sites.find(x=>x.id===id&&x.input);const cost=unitCost??r?.cost;if(!valid(s,seq)||!r||!Number.isSafeInteger(cost)||cost<1||cost>20||!Number.isInteger(n)||n<1||n>3||s.stock[id][r.input]<cost*n||s.stock[id][r.output]+n>9999)return false;s.stock[id][r.input]-=cost*n;s.stock[id][r.output]+=n;s.seq++;s.counts[id]=Math.min(1000000,s.counts[id]+n);return true;}
export function sell(s,seq,p,n,price){if(!valid(s,seq)||!Object.hasOwn(prices,p)||!Number.isSafeInteger(n)||n<1||n>20||s.stock.market[p]<n||!Number.isSafeInteger(price)||price<0||price>10000)return null;s.stock.market[p]-=n;s.seq++;const r={id:s.seq,product:p,qty:n,amount:n*price};s.receipts.push(r);s.receipts=s.receipts.slice(-40);return r;}
export function rank(n){return n>=30?3:n>=12?2:n>=4?1:0;}
export function blocks(s){return [[-8,0,.35,12],[8,0,.35,12],[0,-6,16,.35],[-5.5,6,5,.35],[5.5,6,5,.35],[0,-3.8,5,1.7],[-6,-.5,2,4],[6,-.5,2,4]].map(([x,z,w,d])=>({x:s.x+x,z:s.z+z,w,d}));}
export function industryBlocked(x,z,m=0){return sites.some(s=>Math.abs(x-s.x)<10+m&&Math.abs(z-s.z)<8+m&&blocks(s).some(b=>Math.abs(x-b.x)<b.w/2+m&&Math.abs(z-b.z)<b.d/2+m));}
export function industryFlat(x,z){let d=Infinity;for(const s of sites)d=Math.min(d,Math.hypot(x-s.x,z-s.z));const t=Math.max(0,Math.min(1,(d-15)/12));return t*t*(3-2*t);}
export const industryPlaces=sites.map(s=>({title:'industry_'+s.id,x:s.x,z:s.z+8,outer:true,travel:true}));
export const industryPoints=sites.flatMap(s=>[{kind:'industryDock',siteId:s.id,x:s.x,z:s.z+8,range:2.3,life:true},...(s.id==='depot'?[]:[{kind:'industryMachine',siteId:s.id,x:s.x,z:s.z-1,range:1.7,life:true}])]);

export function buySupply(s,seq,p,n,unitPrice,balance){
 if(!valid(s,seq)||!Object.hasOwn(supplier,p)||!Number.isSafeInteger(n)||n<1||n>20||!Number.isSafeInteger(unitPrice)||unitPrice<0||unitPrice>10000||!Number.isSafeInteger(balance)||balance<unitPrice*n||s.stock.depot[p]+n>9999)return false;
 s.stock.depot[p]+=n;s.seq++;return true;
}
// Finance is the industrial cash-flow since V355, not a reconstruction of earlier earnings.
export function recordFinance(s,amount){
 if(!Number.isSafeInteger(amount)||!s.finance)return false;
 const key=amount<0?'expense':'income',next=s.finance[key]+Math.abs(amount);
 if(!Number.isSafeInteger(next))return false;s.finance[key]=next;return true;
}

export const machineKinds={"mill":"grind","bakery":"bake","dairy":"mix","textile":"weave","tailor":"sew","cannery":"fill","juice":"press","chocolate":"mix","furniture":"assemble","paper":"press","recycle":"sort","toys":"assemble","construction":"press","auto":"assemble","glass":"shape","water":"fill"};
export const shiftStages=['prepare','process','inspect','pack'];
export const shiftOffsets={prepare:[-3.3,1.8],process:[0,-1],inspect:[3.3,-1],pack:[3.3,1.8]};
export function cleanShift(a){
 if(!a||!Object.hasOwn(machineKinds,a.site)||!Number.isSafeInteger(a.id)||a.id<1||!Number.isInteger(a.step)||a.step<0||a.step>3||!Number.isInteger(a.qty)||a.qty<1||a.qty>3||!Number.isInteger(a.cost)||a.cost<1||a.cost>20||!Number.isSafeInteger(a.wage)||a.wage<0||a.wage>3000)return null;
 return {id:a.id,site:a.site,step:a.step,qty:a.qty,cost:a.cost,wage:a.wage};
}
export function startShift(s,seq,site,qty,cost,wage){
 const r=sites.find(a=>a.id===site&&a.input);
 if(!valid(s,seq)||s.shift||!r||!Number.isInteger(qty)||qty<1||qty>Math.min(3,1+rank(s.counts[site]))||!Number.isInteger(cost)||cost<1||cost>20||!Number.isSafeInteger(wage)||wage<0||wage>3000||s.stock[site][r.input]<cost*qty||s.stock[site][r.output]+qty>9999)return false;
 s.seq++;s.shift={id:s.seq,site,step:0,qty,cost,wage};return true;
}
export function advanceShift(s,seq,id,site,stage){
 const a=s.shift;if(!valid(s,seq)||!a||a.id!==id||a.site!==site||shiftStages[a.step]!==stage)return false;
 if(a.step<3){s.seq++;a.step++;return true;}
 if(!produce(s,seq,site,a.qty,a.cost))return false;s.shift=null;return true;
}
export function cancelShift(s,seq,id){if(!valid(s,seq)||s.shift?.id!==id)return false;s.shift=null;s.seq++;return true;}
export function nextShift(s){const a=s?.shift;return a?{site:a.site,stage:shiftStages[a.step]}:null;}
export const shiftPoints=sites.filter(s=>s.input).flatMap(s=>shiftStages.map(stage=>({kind:'industryWork',siteId:s.id,stage,x:s.x+shiftOffsets[stage][0],z:s.z+shiftOffsets[stage][1],range:1.15,life:true})));
export function machinePose(kind,phase){
 const p=Math.max(0,Math.min(1,phase)),pulse=Math.sin(p*Math.PI),wave=Math.sin(p*Math.PI*6)*pulse;
 return {left:-.72*pulse,right:-1.1*pulse+.22*wave,elbow:-.65*pulse,bend:kind==='prepare'?.25*pulse:0,spin:p*8*Math.PI,lift:.38*pulse,travel:p};
}

export function freightDock(id){const s=sites.find(s=>s.id===id);return s?{x:s.x,z:s.z+8,title:'industry_'+id}:null;}
const freightRows={180:202,228:248};
export function freightRoute(from,to){
 const a=sites.find(s=>s.id===from),b=sites.find(s=>s.id===to);if(!a||!b||a===b)return null;
 const az=freightRows[a.z],bz=freightRows[b.z],pts=[freightDock(from),{x:a.x,z:az}];
 if(az!==bz){const edge=Math.abs(a.x+560)+Math.abs(b.x+560)<=Math.abs(a.x+160)+Math.abs(b.x+160)?-560:-160;pts.push({x:edge,z:az},{x:edge,z:bz});}
 pts.push({x:b.x,z:bz},freightDock(to));const clean=pts.filter((p,i)=>!i||p.x!==pts[i-1].x||p.z!==pts[i-1].z);
 let total=0;const segments=[];for(let i=1;i<clean.length;i++){const u=clean[i-1],v=clean[i],length=Math.hypot(v.x-u.x,v.z-u.z);segments.push({u,v,length,start:total});total+=length;}
 return {from,to,pts:clean,segments,total};
}
const freightRoads=[{x0:-564,x1:-156,z0:198,z1:206},{x0:-564,x1:-156,z0:244,z1:252},...[-560,-160].map(x=>({x0:x-4,x1:x+4,z0:198,z1:252})),...sites.map(s=>({x0:s.x-3.4,x1:s.x+3.4,z0:s.z+5,z1:freightRows[s.z]+4}))];
export function freightRoadRects(rect){
 return freightRoads.map(r=>({x0:Math.max(r.x0,rect.x0),x1:Math.min(r.x1,rect.x1),z0:Math.max(r.z0,rect.z0),z1:Math.min(r.z1,rect.z1)})).filter(r=>r.x1>r.x0&&r.z1>r.z0);
}
export function freightFlat(x,z){
 let d=Infinity;for(const r of freightRoads)d=Math.min(d,Math.hypot(Math.max(0,r.x0-x,x-r.x1),Math.max(0,r.z0-z,z-r.z1)));const t=Math.min(1,d/7);return t*t*(3-2*t);
}
export function freightSession(state,wage){
 const c=state?.cargo;if(!c?.truckId||!freightRoute(c.from,c.to)||!Number.isSafeInteger(wage)||wage<0||wage>1000)return null;
 return {id:c.truckId,mode:'truck',freight:true,from:c.from,to:c.to,product:c.product,qty:c.qty,wage};
}
export function finishFreight(s,seq,a){
 const c=s.cargo;if(!a?.freight||!c||c.truckId!==a.id||c.from!==a.from||c.to!==a.to||c.product!==a.product||c.qty!==a.qty)return false;
 return deliver(s,seq,a.to,a.id);
}
export function freightCrates(qty){return Number.isInteger(qty)&&qty>0?Math.min(8,Math.ceil(qty*8/20)):0;}
