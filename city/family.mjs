export const avatarIds=['mohammad','habiba','youngMan','youngWoman','father','mother'];
export const outfitDefaults={mohammad:['#193c83','#1c2b48'],habiba:['#d83694','#913568'],youngMan:['#3c786b','#373d42'],youngWoman:['#8c659f','#594360'],father:['#75644e','#3e342d'],mother:['#805d84','#392a43']};
export function cleanOutfit(id,value={},defaults=outfitDefaults){
  const base=defaults[id]??outfitDefaults.mohammad;
  const color=(v,fallback)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():fallback;
  return {cloth:color(value?.cloth,base[0]),shoes:color(value?.shoes,base[1]),style:['plain','trimmed','striped'].includes(value?.style)?value.style:'plain'};
}
export const familyTasks=['familyTable','familyTidy','familyReading','familyHelp'];
export function familyDone(state,day,key){return state?.[key]===day;}
export function finishFamily(state,day,key){if(!familyTasks.includes(key)||familyDone(state,day,key))return false;state[key]=day;return true;}

export const familyScale={father:1.15,mother:1.10,youngMan:1.02,youngWoman:1.01,mohammad:.83,habiba:.83};
export const playerScale=id=>id==='father'?1.15:id==='mother'?1.10:1;
export const homeStops=[{x:-12,z:-7.25},{x:-11.5,z:-8.5},{x:-9,z:-7.5},{x:-9,z:-9.7},{x:-6.4,z:-6.7},{x:-7.35,z:-9.7},{x:-12,z:-12.5},{x:-11.5,z:-14.5},{x:-6.8,z:-12.5},{x:-4.55,z:-12.9},{x:-13.35,z:-8.65,seat:{x:-13.35,z:-9.45,y:.63}}];
export function homePath(start,end,blocked){
 const step=.25,x0=-14.5,z0=-15,nx=45,nz=37;
 const point=i=>({x:x0+(i%nx)*step,z:z0+Math.floor(i/nx)*step});
 const clear=(a,b)=>[.25,.5,.75,1].every(t=>!blocked(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t));
 function nearest(a){let best=-1,d=Infinity;for(let i=0;i<nx*nz;i++){const p=point(i),n=Math.hypot(a.x-p.x,a.z-p.z);if(n<d&&n<.65&&!blocked(p.x,p.z)&&clear(a,p)){best=i;d=n;}}return best;}
 if(blocked(end.x,end.z))return null;
 const from=nearest(start),to=nearest(end);if(from<0||to<0)return null;
 const prev=new Int32Array(nx*nz).fill(-2),queue=[from];prev[from]=-1;
 for(let j=0;j<queue.length&&prev[to]===-2;j++){const a=queue[j],x=a%nx,z=Math.floor(a/nx),p=point(a);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,zz=z+dz;if(xx<0||xx>=nx||zz<0||zz>=nz)continue;const b=zz*nx+xx;if(prev[b]!==-2)continue;const q=point(b);if(!clear(p,q))continue;prev[b]=a;queue.push(b);}}
 if(prev[to]===-2)return null;const path=[end];for(let i=to;i!==-1;i=prev[i])path.push(point(i));return path.reverse();
}
export function classroomActive(session,group,position,floor){const x=group==='young'?-27:-37;return Boolean(session?.group===group&&floor===1&&position&&Math.abs(position.x-x)<4.1&&Math.abs(position.z+16)<3.25);}
export function homeStep(a,b,dt,speed,blocked,people=[]){
 const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d<.025)return {x:a.x,z:a.z,arrived:true,moved:false};
 const k=Math.min(1,Math.max(0,dt)*speed/d),x=a.x+dx*k,z=a.z+dz*k;
 if(blocked(x,z)||people.some(p=>Math.hypot(x-p.x,z-p.z)<.56&&Math.hypot(x-p.x,z-p.z)<Math.hypot(a.x-p.x,a.z-p.z)))return {x:a.x,z:a.z,arrived:false,moved:false};
 return {x,z,arrived:k===1,moved:true,angle:Math.atan2(dx,dz)};
}

export const upperHomeStops=[
 {floor:0,x:-8,z:-10.5},{floor:0,x:-5.7,z:-12},{floor:0,x:-11.2,z:-8},
 {floor:2,x:-8.5,z:-9},{floor:2,x:-11,z:-8.5},{floor:2,x:-7,z:-11},{floor:2,x:-5,z:-10.5},
 {floor:3,x:-11,z:-8},{floor:3,x:-6.5,z:-11},{floor:3,x:-5.25,z:-8.55,seat:{x:-5.25,z:-9.18,y:6.31}}
];
export function stairLanding(item){
 const f=item.flight,from=item.descending?f.end:f.start,to=item.descending?f.start:f.end;
 return {x:f.x,z:to+Math.sign(to-from)*.46,floor:item.next};
}
export function familyStairPose(item,t){
 const f=item.flight,from=item.descending?f.end:f.start,to=item.descending?f.start:f.end;
 const startY=f.base+(item.descending?f.rise:0),endY=f.base+(item.descending?0:f.rise),landing=stairLanding(item);
 const q=Math.max(0,Math.min(1,t));
 if(q<.12)return {x:f.x,z:item.z+(from-item.z)*q/.12,y:startY};
 if(q>.88)return {x:f.x,z:to+(landing.z-to)*(q-.88)/.12,y:endY};
 const p=(q-.12)/.76,steps=f.count,st=Math.min(steps-1,Math.floor(p*steps)),sub=p*steps-st;
 return {x:f.x,z:from+(to-from)*p,y:startY+(endY-startY)*(st+Math.min(1,sub*2.4))/steps};
}
export function leafHits(door,x,z,angle,margin=.32){
 const dx=x-door.pivot.position.x,dz=z-door.pivot.position.z;
 const along=dx*Math.cos(angle)-dz*Math.sin(angle),across=dx*Math.sin(angle)+dz*Math.cos(angle);
 return along>-margin&&along<door.width+margin&&Math.abs(across)<margin;
}
export function doorSweepClear(door,from,to,people){
 for(let i=0;i<=12;i++){const a=from+(to-from)*i/12;if(people.some(p=>leafHits(door,p.x,p.z,a,.40)))return false;}return true;
}
export function floorRoute(start,from,stop,stairs,blocked){
 const dest=stop.floor??1;if(from===dest){const path=homePath(start,stop,(x,z)=>blocked(x,z,from));return path?{path,stair:null}:null;}
 const next=from+Math.sign(dest-from),stair=stairs.find(a=>a.floor===from&&a.next===next);
 if(!stair)return null;
 const landing=stairLanding(stair);
 if(blocked(landing.x,landing.z,next))return null;
 const path=homePath(start,stair,(x,z)=>blocked(x,z,from));
 return path?{path,stair}:null;
}

export const activityStops=[
 {x:-13.35,z:-8.65,seat:{x:-13.35,z:-9.45,y:.63},activity:'read',angle:0},
 {x:-6.15,z:-7.22,activity:'table',angle:Math.PI},
 {x:-4.4,z:-9.05,activity:'cook',angle:Math.PI/2},
 {x:-12,z:-7.25,activity:'tidy',angle:Math.PI/2},
 {x:-4.55,z:-12.9,activity:'wash',angle:Math.PI/2},
 {floor:2,x:-13.35,z:-8.55,activity:'study',angle:Math.PI},
 {floor:0,x:-5.7,z:-12,activity:'tidy',angle:Math.PI},
 {floor:3,x:-5.25,z:-8.55,seat:{x:-5.25,z:-9.18,y:6.31},activity:'read',angle:0}
];
export function familyActivityOrder(id,minute,index,previous){
 const hour=((Math.floor(minute/60)%24)+24)%24,meal=(hour>=6&&hour<9)||(hour>=12&&hour<15)||(hour>=18&&hour<21),child=id==='mohammad'||id==='habiba';
 const stops=activityStops.filter(s=>!(child&&s.activity==='cook')&&!(id==='mother'&&(s.floor??1)!==1));
 return stops.map((s,i)=>({s,score:(meal&&['cook','table'].includes(s.activity)?5:0)+(child&&['read','study'].includes(s.activity)?3:0)+(s.activity==='wash'&&hour<9?2:0)+(s.activity===previous?-8:0)+((i+index)%stops.length)/stops.length})).sort((a,b)=>b.score-a.score).map(a=>a.s);
}
export function activityPose(kind,t){
 const s=Math.sin(t*3),c=Math.cos(t*3),base={left:-.18,right:-.18,elbow:-.25,bend:0,head:0,prop:null};
 switch(kind){
 case 'read':case 'study':return {...base,left:-.8,right:-.9,elbow:-.9,head:.22+s*.025,prop:'book'};
 case 'cook':return {...base,left:-.65,right:-.95+s*.2,elbow:-.7+c*.15,head:.12,prop:'spoon'};
 case 'table':return {...base,left:-.75,right:-.9+s*.27,elbow:-.65,head:.10,prop:'plate'};
 case 'tidy':return {...base,left:-.5,right:-.85+s*.34,elbow:-.35,bend:.23+.08*c,head:.15,prop:'cloth'};
 case 'wash':return {...base,left:-.8+s*.1,right:-.8-s*.1,elbow:-.9,head:.18};
 default:return base;
 }
}
