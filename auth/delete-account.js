import {connect} from './firebase.js';
const el=id=>document.getElementById(id);
const status=text=>el('deletionStatus').textContent=text;
try {
 const {auth,authApi,data,db}=await connect();
 const user=auth.currentUser;
 if(user?.emailVerified){
  const ref=data.doc(db,'accountDeletionRequests',user.uid);
  const previous=await data.getDocFromServer(ref);
  if(previous.exists())status('لقد سُجّل طلب حذف حسابك سابقًا. الحذف قيد المعالجة، ويمكنك متابعة الطلب عبر البريد الإلكتروني.');
  else{
   el('authenticatedRequest').hidden=false;
   el('deletionForm').onsubmit=async e=>{
    e.preventDefault();const btn=el('submitDeletion');btn.disabled=true;
    try{
     if(auth.currentUser?.uid!==user.uid||!el('confirmDeletion').checked)throw Error('session');
     await authApi.reauthenticateWithCredential(user,authApi.EmailAuthProvider.credential(user.email,el('confirmPassword').value));
     await authApi.getIdToken(user,true);
     await data.setDoc(ref,{requestedAt:data.serverTimestamp(),status:'pending'});
     el('authenticatedRequest').hidden=true;
     status('لقد سُجّل طلب حذف حسابك بنجاح. حسابك لم يُحذف بعد؛ ستتم معالجته تلقائيًا عند تشغيل خدمة الحذف.');
    }catch{status('تعذّر تسجيل الطلب. تحقّق من كلمة المرور أو أرسل الطلب بالبريد الإلكتروني.');}
    finally{el('confirmPassword').value='';btn.disabled=false;}
   };
  }
 }
}catch{status('يمكنك إرسال طلب الحذف بالبريد الإلكتروني أدناه.');}
