// Unified input for keyboard, touch joystick, camera drag and gamepad.
export function createInput({surface,stick,knob,jump,crouch,action,reset,onAction=()=>{},onReset=()=>{}}){
const keys=new Set(),listeners=[],state={x:0,z:0,jump:false,run:false,yaw:0,pitch:.35};let pointer=null,look=null,dx=0,dz=0,touchJump=false,touchCrouch=false;
const on=(el,type,fn,opts)=>{if(!el)return;el.addEventListener(type,fn,opts);listeners.push(()=>el.removeEventListener(type,fn,opts));};
const clear=()=>{keys.clear();pointer=look=null;dx=dz=0;touchJump=false;touchCrouch=false;if(knob)knob.style.transform='';};
on(window,'keydown',e=>{if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||e.target?.isContentEditable)return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight','KeyE','KeyF','KeyQ','ControlLeft','ControlRight'].includes(e.code)){e.preventDefault();keys.add(e.code);if(!e.repeat&&['KeyE','KeyF','KeyQ'].includes(e.code))onAction(e.code);}});
on(window,'keyup',e=>keys.delete(e.code));on(window,'blur',clear);
const move=e=>{const r=stick.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.4),z=(e.clientY-r.top-r.height/2)/(r.height*.4),m=Math.max(1,Math.hypot(x,z));dx=x/m;dz=-z/m;if(knob)knob.style.transform='translate('+dx*r.width*.3+'px,'+(-dz*r.height*.3)+'px)';};
on(stick,'pointerdown',e=>{if(pointer!==null)return;e.preventDefault();pointer=e.pointerId;stick.setPointerCapture(pointer);move(e);});on(stick,'pointermove',e=>{if(e.pointerId===pointer)move(e);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])on(stick,event,e=>{if(e.pointerId===pointer){pointer=null;dx=dz=0;if(knob)knob.style.transform='';}});
on(jump,'pointerdown',e=>{e.preventDefault();jump.setPointerCapture(e.pointerId);touchJump=true;});for(const event of ['pointerup','pointercancel','lostpointercapture'])on(jump,event,()=>touchJump=false);
on(crouch,'pointerdown',e=>{e.preventDefault();crouch.setPointerCapture(e.pointerId);touchCrouch=true;});for(const event of ['pointerup','pointercancel','lostpointercapture'])on(crouch,event,()=>touchCrouch=false);
on(action,'click',()=>onAction('KeyE'));on(reset,'click',()=>{state.yaw=0;state.pitch=.35;onReset();});
on(surface,'pointerdown',e=>{if(look!==null||e.target.closest('button,[data-stick]'))return;look=e.pointerId;surface.setPointerCapture(look);});
on(surface,'pointermove',e=>{if(e.pointerId!==look)return;state.yaw-=e.movementX*.006;state.pitch=Math.max(.08,Math.min(1.1,state.pitch+e.movementY*.005));});
for(const event of ['pointerup','pointercancel','lostpointercapture'])on(surface,event,e=>{if(e.pointerId===look)look=null;});
return {state,read(){let x=dx+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),z=dz+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));const pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean);const dead=v=>Math.abs(v||0)>.16?v:0;if(pad){x+=dead(pad.axes[0]);z-=dead(pad.axes[1]);state.yaw-=dead(pad.axes[2])*.035;state.pitch=Math.max(.08,Math.min(1.1,state.pitch+dead(pad.axes[3])*.025));}const m=Math.max(1,Math.hypot(x,z));return {...state,x:x/m,z:z/m,jump:touchJump||keys.has('Space')||!!pad?.buttons[0]?.pressed,run:Math.hypot(dx,dz)>.78||keys.has('ShiftLeft')||keys.has('ShiftRight')||!!pad?.buttons[10]?.pressed,crouch:touchCrouch||keys.has('ControlLeft')||keys.has('ControlRight')};},dispose(){clear();listeners.forEach(f=>f());}};
}
