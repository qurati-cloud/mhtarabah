import {familyScale,playerScale,homePath,homeStep,classroomActive,stairLanding,familyStairPose,leafHits,doorSweepClear,activityStops,familyActivityOrder,activityPose} from './family.mjs';

function test(){let n=0;const ok=(v,msg)=>{if(!v)throw Error(msg);n++};
 ok(familyScale.father>familyScale.mohammad*1.3,'adult family scale');ok(playerScale('father')>playerScale('mohammad'),'adult player scale');
 for(const group of ['young','adult']){const x=group==='young'?-27:-37;ok(classroomActive({group},group,{x,z:-16},1),'active classroom');ok(!classroomActive({group},group,{x,z:-11},1),'leave room');ok(!classroomActive(null,group,{x,z:-16},1),'no session');ok(!classroomActive({group},group,{x,z:-16},2),'other floor');}
 const wall=(x,z)=>Math.abs(x+9)<.25&&z<-8&&z>-13;
 for(let i=0;i<20;i++){const start={x:-12,z:-10+i*.03},end={x:-6,z:-10},p=homePath(start,end,wall);ok(p?.length,'route around wall');let last=start;for(const a of p){ok(!wall(a.x,a.z),'clear point');for(const t of [.25,.5,.75,1])ok(!wall(last.x+(a.x-last.x)*t,last.z+(a.z-last.z)*t),'clear segment');last=a;}ok(last.x===end.x&&last.z===end.z,'reached');}
 const a={x:-10,z:-7},b={x:-9,z:-7};ok(!homeStep(a,b,.05,1,()=>true).moved,'collision');ok(!homeStep(a,b,.05,1,()=>false,[{x:-9.5,z:-7}]).moved,'personal space');ok(homeStep(a,b,.05,1,()=>false).moved,'walk');ok(!homePath(a,b,()=>true),'unreachable');
 return n;
}

console.log(test()+' checks passed');

function extended(){let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++};
 for(let floor=0;floor<3;floor++){const f={x:floor===1?-8.48:-9.52,start:floor===1?-11.2:-14.4,end:floor===1?-14.4:-11.2,base:floor*2.8-2.8,rise:2.8,count:16};
 for(const descending of [false,true]){const from=descending?f.end:f.start,item={flight:f,descending,z:from+(from===-11.2?.46:-.46),next:descending?floor:floor+1};let prev=null;
 for(let i=0;i<=100;i++){const p=familyStairPose(item,i/100);ok(Number.isFinite(p.y)&&p.x===f.x,'finite stairs');if(prev)ok(descending?p.y<=prev.y+1e-9:p.y>=prev.y-1e-9,'monotonic height');prev=p;}
 ok(Math.abs(prev.z-stairLanding(item).z)<1e-9,'landing');}}
 const d={pivot:{position:{x:0,z:0}},width:1.48};ok(leafHits(d,.8,0,0),'leaf');ok(!doorSweepClear(d,0,Math.PI/2,[{x:.5,z:-.5}]),'sweep blocked');ok(doorSweepClear(d,0,Math.PI/2,[{x:4,z:4}]),'sweep clear');
 return n;}

console.log(extended()+' stairs and door checks passed');

function routineTests(){let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++};
 for(const id of ['father','mother','mohammad','habiba','youngMan','youngWoman'])for(let hour=0;hour<24;hour++)for(let i=0;i<4;i++){
 const a=familyActivityOrder(id,hour*60,i,'read');ok(a.length>3,'enough activities');ok(new Set(a).size===a.length,'unique order');ok(a[0].activity!=='read','avoid previous');if(id==='mother')ok(a.every(s=>(s.floor??1)===1),'escort floor');if(['mohammad','habiba'].includes(id))ok(!a.some(s=>s.activity==='cook'),'no child cooking');
 if(['father','mother'].includes(id)&&[7,13,19].includes(hour))ok(['cook','table'].includes(a[0].activity),'meal schedule');
 for(const spot of a){const p=activityPose(spot.activity,hour+i);ok(['left','right','elbow','bend','head'].every(k=>Number.isFinite(p[k])),'finite pose');ok(p.bend>=0&&p.bend<1,'bend bound');}
 }
 for(const a of activityStops)ok(typeof a.activity==='string','defined stop');
 return n;}

console.log(routineTests()+' routine checks passed');
