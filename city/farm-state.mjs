export function cleanFarm(saved){const crops=['wheat','tomato','carrot'];const farm={plots:Array.from({length:8},(_,i)=>{const p=saved?.plots?.[i];return p&&crops.includes(p.crop)&&Number.isFinite(p.planted)?{crop:p.crop,planted:Math.max(0,p.planted),watered:Number.isFinite(p.watered)?Math.max(p.planted,p.watered):null}:null;}),stock:{},animals:{}};for(const k of [...crops,'eggs','milkFarm','wool']){const n=saved?.stock?.[k];farm.stock[k]=Number.isSafeInteger(n)?Math.max(0,Math.min(9999,n)):0;}for(const k of ['chicken','cow','sheep']){const a=saved?.animals?.[k];farm.animals[k]={fed:Number.isFinite(a?.fed)?Math.max(0,a.fed):null,collected:Number.isFinite(a?.collected)?Math.max(0,a.collected):null};}return farm;}

export function cropStage(p,now,growth){if(!p)return 0;if(p.watered===null)return 1;return now-p.watered>=growth?3:2;}

export function plant(f,i,c,now){if(!Number.isInteger(i)||i<0||i>=f.plots.length||f.plots[i]||!['wheat','tomato','carrot'].includes(c))return false;f.plots[i]={crop:c,planted:now,watered:null};return true;}

export function water(f,i,now){const p=f.plots[i];if(!p||p.watered!==null)return false;p.watered=Math.max(now,p.planted);return true;}

export function harvest(f,i,now,growth,yieldCount){const p=f.plots[i];if(cropStage(p,now,growth)!==3)return false;f.stock[p.crop]=Math.min(9999,f.stock[p.crop]+yieldCount);f.plots[i]=null;return true;}

export function feed(f,k,now){const a=f.animals[k];if(!a||a.fed!==null&&a.collected!==a.fed)return false;a.fed=now;a.collected=null;return true;}

export function collect(f,k,now,delay){const a=f.animals[k],product={chicken:'eggs',cow:'milkFarm',sheep:'wool'}[k];if(!a||a.fed===null||a.collected===a.fed||now-a.fed<delay)return false;a.collected=a.fed;f.stock[product]=Math.min(9999,f.stock[product]+1);return true;}

export function sellStock(f,k,qty,price){if(!Object.hasOwn(f.stock,k)||!Number.isSafeInteger(qty)||qty<1||f.stock[k]<qty||!Number.isSafeInteger(price)||price<0)return 0;f.stock[k]-=qty;return qty*price;}
