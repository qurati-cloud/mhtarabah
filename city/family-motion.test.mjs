import {familyScale,playerScale,homePath,homeStep,classroomActive} from './family.mjs';

function test(){let n=0;const ok=(v,msg)=>{if(!v)throw Error(msg);n++};
 ok(familyScale.father>familyScale.mohammad*1.3,'adult family scale');ok(playerScale('father')>playerScale('mohammad'),'adult player scale');
 for(const group of ['young','adult']){const x=group==='young'?-27:-37;ok(classroomActive({group},group,{x,z:-16},1),'active classroom');ok(!classroomActive({group},group,{x,z:-11},1),'leave room');ok(!classroomActive(null,group,{x,z:-16},1),'no session');ok(!classroomActive({group},group,{x,z:-16},2),'other floor');}
 const wall=(x,z)=>Math.abs(x+9)<.25&&z<-8&&z>-13;
 for(let i=0;i<20;i++){const start={x:-12,z:-10+i*.03},end={x:-6,z:-10},p=homePath(start,end,wall);ok(p?.length,'route around wall');let last=start;for(const a of p){ok(!wall(a.x,a.z),'clear point');for(const t of [.25,.5,.75,1])ok(!wall(last.x+(a.x-last.x)*t,last.z+(a.z-last.z)*t),'clear segment');last=a;}ok(last.x===end.x&&last.z===end.z,'reached');}
 const a={x:-10,z:-7},b={x:-9,z:-7};ok(!homeStep(a,b,.05,1,()=>true).moved,'collision');ok(!homeStep(a,b,.05,1,()=>false,[{x:-9.5,z:-7}]).moved,'personal space');ok(homeStep(a,b,.05,1,()=>false).moved,'walk');ok(!homePath(a,b,()=>true),'unreachable');
 return n;
}

console.log(test()+' checks passed');
