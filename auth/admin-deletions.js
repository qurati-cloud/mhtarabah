export function mountDeletionAdmin({auth,data,db},user){
 const section=document.getElementById('deletionRequests'),list=document.getElementById('deletionList'),status=document.getElementById('deletionAdminStatus');
 let active=true,revision=0;
 const current=()=>active&&auth.currentUser?.uid===user.uid;
 section.hidden=false;status.textContent='جارٍ تحميل الطلبات…';
 const stop=data.onSnapshot(data.collection(db,'accountDeletionRequests'),async snap=>{
  const version=++revision;
  try{
   const rows=await Promise.all(snap.docs.map(async doc=>{
    const directory=await data.getDoc(data.doc(db,'directory',doc.id));
    const family=directory.exists()?directory:await data.getDoc(data.doc(db,'families',doc.id));
    return {uid:doc.id,email:family.data()?.email||'البريد غير متاح',...doc.data()};
   }));
   if(!current()||version!==revision)return;
   rows.sort((a,b)=>(b.requestedAt?.toMillis()||0)-(a.requestedAt?.toMillis()||0));
   list.replaceChildren();
   for(const row of rows){
    const item=document.createElement('article');
    for(const value of [row.email,'معرّف الحساب: '+row.uid,'تاريخ الطلب: '+(row.requestedAt?.toDate().toLocaleString('ar')||'غير متاح'),'الحالة: '+(row.status==='pending'?'بانتظار المعالجة':row.status==='processing'?'جارٍ تجهيز الحذف الآمن':row.status)]){
     const p=document.createElement('p');p.textContent=value;item.append(p);
    }
    list.append(item);
   }
   status.textContent=rows.length?'عدد الطلبات: '+rows.length:'لا توجد طلبات حذف.';
  }catch{if(current())status.textContent='تعذّر تحميل تفاصيل الطلبات.';}
 },()=>{if(current())status.textContent='تعذّر تحميل الطلبات. تحقق من الصلاحيات والاتصال.';});
 return ()=>{active=false;stop();section.hidden=true;list.replaceChildren();status.textContent='';};
}
