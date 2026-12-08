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
