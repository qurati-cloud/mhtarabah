export function cleanFarm(saved){const crops=['wheat','tomato','carrot'];const farm={plots:Array.from({length:8},(_,i)=>{const p=saved?.plots?.[i];return p&&crops.includes(p.crop)&&Number.isFinite(p.planted)?{crop:p.crop,planted:Math.max(0,p.planted),watered:Number.isFinite(p.watered)?Math.max(p.planted,p.watered):null}:null;}),stock:{},animals:{},contracts:cleanFarmContracts(saved?.contracts)};for(const k of [...crops,'eggs','milkFarm','wool']){const n=saved?.stock?.[k];farm.stock[k]=Number.isSafeInteger(n)?Math.max(0,Math.min(9999,n)):0;}for(const k of ['chicken','cow','sheep']){const a=saved?.animals?.[k];farm.animals[k]={fed:Number.isFinite(a?.fed)?Math.max(0,a.fed):null,collected:Number.isFinite(a?.collected)?Math.max(0,a.collected):null};}return farm;}

export function cropStage(p,now,growth){if(!p)return 0;if(p.watered===null)return 1;return now-p.watered>=growth?3:2;}

export function plant(f,i,c,now){if(!Number.isInteger(i)||i<0||i>=f.plots.length||f.plots[i]||!['wheat','tomato','carrot'].includes(c))return false;f.plots[i]={crop:c,planted:now,watered:null};return true;}

export function water(f,i,now){const p=f.plots[i];if(!p||p.watered!==null)return false;p.watered=Math.max(now,p.planted);return true;}

export function harvest(f,i,now,growth,yieldCount){const p=f.plots[i];if(cropStage(p,now,growth)!==3)return false;f.stock[p.crop]=Math.min(9999,f.stock[p.crop]+yieldCount);f.plots[i]=null;return true;}

export function feed(f,k,now){const a=f.animals[k];if(!a||a.fed!==null&&a.collected!==a.fed)return false;a.fed=now;a.collected=null;return true;}

export function collect(f,k,now,delay){const a=f.animals[k],product={chicken:'eggs',cow:'milkFarm',sheep:'wool'}[k];if(!a||a.fed===null||a.collected===a.fed||now-a.fed<delay)return false;a.collected=a.fed;f.stock[product]=Math.min(9999,f.stock[product]+1);return true;}

export function sellStock(f,k,qty,price){if(!Object.hasOwn(f.stock,k)||!Number.isSafeInteger(qty)||qty<1||f.stock[k]<qty||!Number.isSafeInteger(price)||price<0)return 0;f.stock[k]-=qty;return qty*price;}

const validFarmContractId=id=>typeof id==='string'&&id.trim().length>0&&id.length<=100&&!/[\u0000-\u001f\u007f]/.test(id);
export function cleanFarmContracts(saved){
  const out={counts:{grower:0,keeper:0},active:null};
  for(const k of ['grower','keeper'])if(Number.isSafeInteger(saved?.counts?.[k])&&saved.counts[k]>=0)out.counts[k]=saved.counts[k];
  const a=saved?.active,products={grower:['wheat','tomato','carrot'],keeper:['eggs','milkFarm','wool']};
  if(a&&validFarmContractId(a.id)&&products[a.kind]?.includes(a.product)&&Number.isSafeInteger(a.qty)&&a.qty>=1&&a.qty<=100&&Number.isSafeInteger(a.reward)&&a.reward>=0&&a.reward<=100000)out.active={id:a.id,kind:a.kind,product:a.product,qty:a.qty,reward:a.reward};
  return out;
}
export function farmContractOffer(f,kind,rank,baseQty,unitPrice,bonus,id){
  const products={grower:['wheat','tomato','carrot'],keeper:['eggs','milkFarm','wool']}[kind];
  if(!products||!Number.isInteger(rank)||rank<0||rank>3||!Number.isSafeInteger(baseQty)||baseQty<1||baseQty>20||!Number.isSafeInteger(unitPrice)||unitPrice<0||unitPrice>1000||!Number.isSafeInteger(bonus)||bonus<0||bonus>1000||!validFarmContractId(id))return null;
  const product=products[f.contracts.counts[kind]%products.length],qty=baseQty+rank;
  return {id,kind,product,qty,reward:qty*unitPrice+bonus};
}
export function acceptFarmContract(f,offer){
  if(f.contracts.active||!offer)return false;
  const checked=cleanFarmContracts({active:offer}).active;if(!checked)return false;
  f.contracts.active=checked;return true;
}
export function fulfillFarmContract(f,id){
  const a=f.contracts.active;
  if(!a||a.id!==id||f.stock[a.product]<a.qty)return null;
  f.stock[a.product]-=a.qty;f.contracts.counts[a.kind]++;f.contracts.active=null;return a;
}
