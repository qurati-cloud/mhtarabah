import {connect} from '../auth/firebase.js';
export async function openRoom(code,mode,level,host,onPeer,onStatus){
 const conn=await connect();if(!conn?.auth.currentUser?.emailVerified)throw Error('login');
 const uid=conn.auth.currentUser.uid,api=await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js'),db=api.getDatabase(conn.auth.app);
 const room=api.ref(db,'adventureRooms/'+code),side=host?'host':'guest',other=host?'guest':'host';
 if(host)await api.set(room,{host:uid,mode,level,created:api.serverTimestamp()});
 else await api.set(api.child(room,'guest'),uid);
 const state=api.child(room,'state/'+side),left=api.child(room,'left/'+side);
 await api.onDisconnect(left).set(true);
 let closed=false,last=0;
 const off=api.onValue(room,s=>{const v=s.val();if(!v)return;onStatus(v.left?.[other]?'left':v.guest?'ready':'waiting',v.level,v.mode);if(v.state?.[other])onPeer(v.state[other]);});
 return {send(p){if(closed||performance.now()-last<120)return;last=performance.now();api.set(state,{x:p.x,y:p.y,z:p.z,yaw:p.yaw,stars:p.stars,done:!!p.done,at:api.serverTimestamp()}).catch(()=>onStatus('error'));},async close(){closed=true;off();await api.set(left,true);}};
}
export function roomCode(){return Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');}
