export function rect(x,z,a,hx,hz){const c=Math.cos(a),s=Math.sin(a);return {x,z,hx,hz,ux:c,uz:-s,vx:s,vz:c};}

export function overlaps(a,b){const dx=b.x-a.x,dz=b.z-a.z;if(Math.abs(dx)>a.hx+a.hz+b.hx+b.hz||Math.abs(dz)>a.hx+a.hz+b.hx+b.hz)return false;for(const [x,z] of [[a.ux,a.uz],[a.vx,a.vz],[b.ux,b.uz],[b.vx,b.vz]]){const ra=a.hx*Math.abs(a.ux*x+a.uz*z)+a.hz*Math.abs(a.vx*x+a.vz*z),rb=b.hx*Math.abs(b.ux*x+b.uz*z)+b.hz*Math.abs(b.vx*x+b.vz*z);if(Math.abs(dx*x+dz*z)>=ra+rb)return false;}return true;}

export function sweep(p,dx,dz,a,blocked){const turn=Math.atan2(Math.sin(a-p.angle),Math.cos(a-p.angle)),n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.09),Math.ceil(Math.abs(turn)/.045));let last={...p};for(let i=1;i<=n;i++){const next={x:p.x+dx*i/n,z:p.z+dz*i/n,angle:p.angle+turn*i/n};if(blocked(next))return {...last,hit:true};last=next;}return {...last,hit:false};}
