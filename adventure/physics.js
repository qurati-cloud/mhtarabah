// Pure fixed-step adventure physics. Coordinates: x/z horizontal, y vertical.
export const defaults=Object.freeze({walk:3.2,run:6.5,accel:22,gravity:19,jump:8.2,radius:.32,step:1/120});
export function createPlayer(x=0,y=0,z=0){return {x,y,z,vx:0,vy:0,vz:0,grounded:false,support:null,coyote:0,buffer:0,jumpHeld:false};}
export function platform(id,x,y,z,w,d,h=.5,motion=null){return {id,x,y,z,w,d,h,motion,dx:0,dy:0,dz:0};}
export function advancePlatforms(items,time){for(const p of items){if(!p.motion)continue;const m=p.motion;const old=[p.x,p.y,p.z];p.origin??=old.slice();const a=Math.sin(time*(m.speed||1)+(m.phase||0));p.x=p.origin[0]+a*(m.x||0);p.y=p.origin[1]+a*(m.y||0);p.z=p.origin[2]+a*(m.z||0);[p.dx,p.dy,p.dz]=[p.x-old[0],p.y-old[1],p.z-old[2]];}}
const overlap=(p,b,r)=>Math.abs(p.x-b.x)<b.w/2+r&&Math.abs(p.z-b.z)<b.d/2+r;
const approach=(a,b,d)=>a<b?Math.min(a+d,b):Math.max(a-d,b);
export function stepPlayer(p,input,items,dt,cfg=defaults){const c={...defaults,...cfg};dt=Math.min(c.step,Math.max(0,dt));if(p.support){p.x+=p.support.dx||0;p.y+=p.support.dy||0;p.z+=p.support.dz||0;}
const ladder=(c.ladders||[]).find(l=>Math.abs(p.x-l.x)<.65&&Math.abs(p.z-l.z)<.65&&p.y>=l.bottom-.25&&p.y<=l.top+.15);if(ladder&&(input.jump||input.crouch||p.climbing)){p.climbing=true;p.support=null;p.grounded=false;p.vx=p.vz=0;p.x=approach(p.x,ladder.x,3*dt);p.z=approach(p.z,ladder.z,3*dt);p.vy=input.jump?2.8:input.crouch?-2.8:0;p.y=Math.max(ladder.bottom,Math.min(ladder.top+.1,p.y+p.vy*dt));if(p.y>=ladder.top||p.y<=ladder.bottom&&input.crouch){p.climbing=false;p.z+=ladder.exit||.7;p.vy=0;}return p;}p.climbing=false;
const oldY=p.y;const water=c.water;const swimming=!!water&&p.y<water.surface&&p.y>water.bottom; p.swimming=swimming;const height=input.crouch?.85:1.7;const mag=Math.min(1,Math.hypot(input.x||0,input.z||0));const angle=Math.atan2(input.x||0,input.z||0)+(input.yaw||0);const speed=(swimming?2.8:input.crouch?c.walk*.55:input.run?c.run:c.walk)*mag;p.vx=approach(p.vx,Math.sin(angle)*speed,c.accel*dt);p.vz=approach(p.vz,Math.cos(angle)*speed,c.accel*dt);
p.coyote=p.grounded?.12:Math.max(0,p.coyote-dt);p.buffer=input.jump&&!p.jumpHeld?.14:Math.max(0,p.buffer-dt);p.jumpHeld=!!input.jump;
if(p.buffer&&p.coyote){p.vy=c.jump;p.support=null;p.grounded=false;p.coyote=p.buffer=0;}
if(!input.jump&&p.vy>3)p.vy=3;
const oldX=p.x,oldZ=p.z;for(const axis of ['x','z']){const v=axis==='x'?'vx':'vz';p[axis]+=p[v]*dt;for(const b of items){const top=b.y+b.h/2,bottom=b.y-b.h/2;if(p.y>=top-.05||p.y+height<=bottom||!overlap(p,b,c.radius))continue;p[axis]=axis==='x'?oldX:oldZ;p[v]=0;break;}}if(swimming){p.vy=approach(p.vy,input.jump?3:input.crouch?-2.4:Math.max(-1,Math.min(1,(water.surface-.65-p.y)*2)),12*dt);}else p.vy-=c.gravity*dt;p.y+=p.vy*dt;if(p.vy>0){for(const b of items){const bottom=b.y-b.h/2;if(overlap(p,b,c.radius)&&oldY+height<=bottom+.03&&p.y+height>=bottom){p.y=bottom-height;p.vy=0;break;}}}p.grounded=false;p.support=null;
let floor=null;for(const b of items){if(!overlap(p,b,c.radius))continue;const top=b.y+b.h/2;const prevTop=top-(b.dy||0);if(p.vy<=0&&oldY>=prevTop-.05&&p.y<=top&&(!floor||top>floor.y+floor.h/2))floor=b;}
if(floor){p.y=floor.y+floor.h/2;p.vy=0;p.grounded=true;p.support=floor;}
return p;}
