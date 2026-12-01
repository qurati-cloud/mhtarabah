// Trusted worker only. Never load this module in the browser.
import {initializeApp, cert, deleteApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore, Timestamp} from 'firebase-admin/firestore';
import {getDatabase} from 'firebase-admin/database';
const projectId='mhtarabah-8e07e';
const credential=JSON.parse(process.env.FIREBASE_DELETION_CREDENTIAL||'{}');
if(credential.project_id!==projectId)throw Error('Missing or incorrect project credential');
const app=initializeApp({credential:cert(credential),projectId,databaseURL:'https://mhtarabah-8e07e-default-rtdb.europe-west1.firebasedatabase.app'});
const auth=getAuth(app),db=getFirestore(app),rt=getDatabase(app);
const wait=65*60*1000;
const protectedEmail='quraaty@gmail.com';
async function userFor(uid){
 try{return await auth.getUser(uid);}catch(e){if(e.code==='auth/user-not-found')return null;throw e;}
}
async function matchingRoomIds(path,guestField,uid){
 const rooms=rt.ref(path);
 const snapshots=await Promise.all(['host',guestField].map(field=>
  rooms.orderByChild(field).equalTo(uid).once('value')));
 const ids=new Set();
 for(const snapshot of snapshots)snapshot.forEach(child=>{ids.add(child.key);});
 return ids;
}
async function processRequest(doc){
 const uid=doc.id,request=doc.data();
 if(!/^[A-Za-z0-9_-]{1,128}$/.test(uid)||!request.requestedAt?.toMillis||!['pending','processing'].includes(request.status))throw Error('Invalid request');
 const user=await userFor(uid);
 const [dir,family,role]=await Promise.all(['directory','families','roles'].map(c=>db.doc(c+'/'+uid).get()));
 if([user?.email,dir.data()?.email,family.data()?.email].some(e=>e?.toLowerCase()===protectedEmail)||role.data()?.role==='admin')throw Error('Protected account: manual review required');
 // Stop new sessions and wait for previously issued ID tokens to expire before removal.
 if(request.status==='pending'||!request.quiescentAfter?.toMillis||user&&!user.disabled){
  if(user){await auth.updateUser(uid,{disabled:true});await auth.revokeRefreshTokens(uid);}
  await doc.ref.update({status:'processing',quiescentAfter:Timestamp.fromMillis(Date.now()+wait)});
  return 'waiting';
 }
 if(Date.now()<request.quiescentAfter.toMillis())return 'waiting';
 // All queries and deletions run in a privileged, non-browser context.
 // Query both sides; indexes are declared in database.rules.json.
 const [races,adventures]=await Promise.all([
  matchingRoomIds('races','guest/uid',uid),
  matchingRoomIds('adventureRooms','guest',uid)
 ]);
 for(const id of races){
  await rt.ref().update({['races/'+id]:null,['raceLobby/'+id]:null});
 }
 for(const id of adventures)await rt.ref('adventureRooms/'+id).remove();
 await rt.ref('parentalSettings/'+uid).remove();
 // Includes all nested profiles, progress, portraits and deletion markers.
 await db.recursiveDelete(db.doc('families/'+uid));
 await Promise.all(['directory','roles'].map(c=>db.doc(c+'/'+uid).delete()));
 if(user)await auth.deleteUser(uid);
 // Remove the request only after data and authentication are removed.
 await doc.ref.delete();
 return 'deleted';
}
async function main(){
 let failed=0,deleted=0,waiting=0;
 const seen=new Set();
 // Process pending and processing in separate queries to avoid starvation.
 for(const status of ['pending','processing']){
  const page=await db.collection('accountDeletionRequests').where('status','==',status).limit(50).get();
  for(const doc of page.docs){
   if(seen.has(doc.id))continue;
   seen.add(doc.id);
   try{const result=await processRequest(doc);if(result==='deleted')deleted++;else waiting++;}
   catch(e){failed++;console.error('Deletion not completed:',String(e.code||'worker-error').replace(/[^a-zA-Z0-9_/-]/g,''));}
  }
 }
 console.log('Deleted:',deleted,'Waiting:',waiting,'Failed:',failed);
 if(failed)process.exitCode=1;
}
try{await main();}finally{await deleteApp(app);}
