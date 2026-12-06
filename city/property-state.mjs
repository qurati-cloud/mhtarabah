export function cleanProperty(saved){const ids=['a2','a3','b2','b3'],types=['sofa','table','bed','tv','shelf'];const owned={},stock={};for(const id of ids){if(!saved?.owned?.[id])continue;owned[id]={};for(const k of types)if(saved.owned[id][k]===true)owned[id][k]=true;}for(const k of types)stock[k]=Number.isSafeInteger(saved?.stock?.[k])?Math.max(0,Math.min(99,saved.stock[k])):0;return {owned,stock,home:ids.includes(saved?.home)&&owned[saved.home]?saved.home:null};}

export function buyApartment(s,id,balance,price){if(!['a2','a3','b2','b3'].includes(id)||s.owned[id]||!Number.isSafeInteger(price)||price<0||balance<price)return false;s.owned[id]={};return true;}

export function buyFurniture(s,key,balance,price){if(!Object.hasOwn(s.stock,key)||s.stock[key]>=99||!Number.isSafeInteger(price)||price<0||balance<price)return false;s.stock[key]++;return true;}

export function placeFurniture(s,id,key){if(!s.owned[id]||!Object.hasOwn(s.stock,key)||s.stock[key]<1||s.owned[id][key])return false;s.stock[key]--;s.owned[id][key]=true;return true;}

export function removeFurniture(s,id,key){if(!s.owned[id]?.[key]||s.stock[key]>=99)return false;delete s.owned[id][key];s.stock[key]++;return true;}

export function moveHome(s,id){if(!s.owned[id])return false;s.home=id;return true;}
