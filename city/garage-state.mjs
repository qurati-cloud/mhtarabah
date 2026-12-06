export function cleanGarage(saved){const data={};for(const id of ['starter','compact','sedan','utility']){const old=saved?.[id];if(id!=='starter'&&old?.owned!==true)continue;const clamp=(n,d)=>Number.isFinite(n)?Math.max(0,Math.min(100,n)):d;data[id]={owned:true,fuel:clamp(old?.fuel,100),condition:clamp(old?.condition,100),clean:clamp(old?.clean,100),park:old?.park&&[old.park.x,old.park.z,old.park.angle].every(Number.isFinite)?{x:old.park.x,z:old.park.z,angle:old.park.angle}:null};}return data;}

export function buyVehicle(garage,id,balance,price){if(!['compact','sedan','utility'].includes(id)||garage[id]||!Number.isSafeInteger(price)||price<0||balance<price)return false;garage[id]={owned:true,fuel:100,condition:100,clean:100,park:null};return true;}

export function driveVehicle(car,distance,impact=0){if(!car)return;const d=Math.max(0,Math.min(20,distance));car.fuel=Math.max(0,car.fuel-d*.05);car.clean=Math.max(0,car.clean-d*.018);car.condition=Math.max(25,car.condition-d*.002-Math.max(0,Math.min(10,impact)));}

export function serviceVehicle(car,kind){const k={fuel:'fuel',wash:'clean',repair:'condition'}[kind];if(!car||!k||car[k]>=99.99)return false;car[k]=100;return true;}

export function carSpeed(car){return !car?1:Math.max(.35,Math.min(1,.45+car.fuel*.012,car.condition*.01));}
