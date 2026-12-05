import {decodeRecording,maxSeconds,mountAudioEditor} from './audio-editor.mjs?v=318';
import {connect} from '../auth/firebase.js';

import {loadCultureBook,withoutAllahMarks} from './culture-book.mjs?v=312';

const openingLesson=[
  'أُحِبُّ الله خَالِقِي',
  'وَأُحِبُّ مُحَمَّدًا نَبِيِّي',
  'وَأُحِبُّ الْقُرْآنَ كِتَابِي',
  'وَأُحِبُّ الْكَعْبَةَ قِبْلَتِي',
  'وَأُحِبُّ الْإِسْلَامَ دِينِي',
  'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا الله',
  'وَأَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ الله',
  'رَضِيتُ بِالله رَبًّا وَبِالْإِسْلَامِ دِينًا وَبِمُحَمَّدٍ نَبِيًّا'
];
const starterItems=openingLesson.map((phrase,index)=>({
  id:'culture1-beliefs-01-'+(index+1), phrase,
  source:'سلسلة الثقافة الإسلامية · الجزء الأول · العقائد · أنا مسلم صغير'
}));
const dateFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Beirut',year:'numeric',month:'2-digit',day:'2-digit'});
const progressKey='mh-city-lesson-progress';
function progress() {
  try { return JSON.parse(localStorage.getItem(progressKey)) ?? {}; } catch { return {}; }
}
export function mountLessons(panel,done) {
  const content=panel.querySelector('#life-content');
  let api,canEdit=false,items=starterItems, audio=null, studio=null, view=0;
  const doc=(key)=>api.data.doc(api.db,'siteContent',key);
  function p(text) {const node=document.createElement('p');node.textContent=text;content.append(node);return node;}
  function button(text,handler) {const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=handler;content.append(b);return b;}
  function stop() {
    audio?.pause();
    if('speechSynthesis' in window) speechSynthesis.cancel();
    studio?.stop();
    studio=null;
  }
  panel.addEventListener('close',()=>{view++;stop();});
  let fullBook=false, sourceRequest;
  const ready=connect().then(async result=>{
    if(!result) return;
    api=result;
    const loaded=await api.data.getDoc(doc('city-lesson-order-v1')).catch(()=>null);
    const saved=Array.isArray(loaded?.data()?.items)?loaded.data().items.filter(x=>typeof x?.id==='string'&&typeof x.phrase==='string'&&!x.id.startsWith('demo-')):[];
    function merge(sourceItems) {
      const edits=new Map(saved.map(item=>[item.id,item]));
      items=sourceItems.map(item=>{
        const edit=edits.get(item.id);
        edits.delete(item.id);
        return {...item,...edit};
      }).concat([...edits.values()].filter(item=>!item.id.startsWith('culture1-')));
    }
    merge(starterItems);
    sourceRequest=()=>loadCultureBook(api).then(book=>{
      const first=book.findIndex(item=>item.id==='culture1-beliefs-01-1');
      const following=book.filter(item=>!item.id.startsWith('culture1-beliefs-01-'));
      if(first<0||!following.length) throw Error('تعذّر العثور على الدرس الأول.');
      merge([...starterItems,...following]);
      fullBook=true;
    });
    async function checkEditor(user) {
      canEdit=false;
      if(!user?.emailVerified) return;
      if(user.email==='quraaty@gmail.com') {canEdit=true;return;}
      try {
        const role=await api.data.getDoc(api.data.doc(api.db,'roles',user.uid));
        if(api.auth.currentUser?.uid===user.uid) canEdit=['admin','editor'].includes(role.data()?.role);
      } catch {}
    }
    await checkEditor(api.auth.currentUser);
    api.authApi.onAuthStateChanged(api.auth,checkEditor);
  }).catch(()=>{});
  let loadingBook=null;
  function ensureBook() {
    if(fullBook||!sourceRequest) return Promise.resolve();
    loadingBook??=sourceRequest().catch(()=>{}).finally(()=>{loadingBook=null;});
    return loadingBook;
  }
  function daily() {
    const history=progress();
    const pending=items.find(x=>!history.done?.includes(x.id));
    return history.date===dateFormat.format(new Date()) ? items.find(x=>x.id===history.last) ?? pending : pending;
  }
  async function show(open, lesson=null) {
    const token=++view;
    open('lessonCircle',()=>p('جارٍ تجهيز الحلقة…'));
    await Promise.race([ready.then(ensureBook),new Promise(resolve=>setTimeout(resolve,4500))]);
    if(!panel.open||token!==view) return;
    const selected=lesson??daily();
    open('lessonCircle',()=>{
      if(canEdit) {
        button('إدارة العبارات والاستديو',()=>manage(open));
      }
      if(!selected) {
        p(fullBook?'أتممت عبارات الجزء الأول.':'بقية العبارات تحتاج إلى تحميل الكتاب من المكتبة.');
        if(!fullBook) button('أعد تحميل الكتاب',()=>show(open));
        return;
      }
      if(selected.source) p(selected.source);
      else if(!selected.page) p('عبارة إضافية للحلقة');
      else p('سلسلة الثقافة الإسلامية، الجزء الأول، صفحة '+selected.page);
      p('اِسْتَمِعْ إِلَى الشَّيْخِ، ثُمَّ رَدِّدْ مَعَهُ:');
      const phrase=withoutAllahMarks(selected.phrase);
      p(phrase).className='culture-phrase';
      const state=progress();
      const feedback=p(state.last===selected.id?'أكملت عبارة اليوم. يمكنك سماعها مجددًا.':'');
      const listen=button('اِسْتَمِعْ',async()=>{
        try {
          if(selected.audio && api) {
            const recording=(await api.data.getDoc(doc(selected.audio))).data()?.audio;
            if(!panel.open || token!==view) return;
            if(!recording?.startsWith('data:audio/')) throw Error();
            audio?.pause();
            audio=new Audio(recording);
            await audio.play();
          } else {
            const utterance=new SpeechSynthesisUtterance(phrase);
            utterance.lang='ar';utterance.rate=.78;
            utterance.onerror=()=>{if(token===view)feedback.textContent='الصوت غير متاح على هذا الجهاز. يمكنك قراءة العبارة وترديدها.';};
            speechSynthesis.cancel();speechSynthesis.speak(utterance);
          }
          listen.textContent='اِسْتَمِعْ مَرَّةً أُخْرَى';
          feedback.textContent='';
        } catch {feedback.textContent='الصوت غير متاح. يمكنك قراءة العبارة وترديدها.';}
      });
      button('رَدَّدْتُ الْعِبَارَةَ',()=>{
        const current=progress(), today=dateFormat.format(new Date());
        if((current.date!==today||!items.some(x=>x.id===current.last))&&!current.done?.includes(selected.id)) {
          try {
            localStorage.setItem(progressKey,JSON.stringify({date:today,last:selected.id,done:[...(current.done??[]),selected.id]}));
            done();
          } catch {}
        }
        feedback.textContent='اكتملت عبارة اليوم. يمكنك مراجعتها الآن. تُتاح العبارة التالية غدًا بتوقيت بيروت.';
      });

    });
  }
  function manage(open) {
    view++;
    stop();
    open('lessonStudio',()=>{
      button('عبارة جديدة',()=>edit(open,{}));
      button('إدخال عبارات بالترتيب',()=>bulk(open));
      if(!fullBook) button('تحميل بقية الكتاب',async()=>{await ensureBook();if(panel.open)manage(open);});
      items.forEach(item=>button(withoutAllahMarks(item.phrase),()=>edit(open,item)));
      button('رجوع إلى الحلقة',()=>show(open));
    });
  }
  function bulk(open) {
    open('lessonStudio',()=>{
      p('ألصق العبارات بالترتيب، عبارة في كل سطر. يمكنك كتابة رقم الصفحة ثم علامة | ثم العبارة.');
      const input=document.createElement('textarea');
      input.rows=8;input.setAttribute('aria-label','عبارات الكتاب');
      content.append(input);
      const feedback=p('');
      const upload=button('احفظ القائمة بالترتيب',async()=>{
        if(!canEdit||!api)return;
        const lines=input.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
        if(lines.length<2){feedback.textContent='أدخل سطرين على الأقل.';return;}
        upload.disabled=true;
        try {
          const next=items.filter(x=>!x.id.startsWith('demo-'));
          const existing=new Set(next.map(x=>x.phrase));
          const entries=lines.map(line=>{
            const match=line.match(/^([0-9٠-٩]+)\s*\|\s*(.+)$/);
            return {page:match?.[1]??'',phrase:match?.[2]??line};
          });
          for(let i=0;i<entries.length;i++) {
            const {phrase,page}=entries[i];
            if(existing.has(phrase)) continue;
            existing.add(phrase);
            next.push({id:crypto.randomUUID(),phrase:withoutAllahMarks(phrase),page});
          }
          if(new TextEncoder().encode(JSON.stringify(next)).length>750000) throw Error('قائمة العبارات أكبر من الحد المتاح.');
          await api.data.setDoc(doc('city-lesson-order-v1'),{items:next});
          items=next;
          manage(open);
        }catch(e){feedback.textContent=e.message;}finally{upload.disabled=false;}
      });
      button('رجوع',()=>manage(open));
    });
  }
  function edit(open,item) {
    stop();
    open('lessonStudio',()=>{
      const fields={};
      for(const [key,label] of [['phrase','العبارة'],['page','رقم الصفحة']]) {
        const l=document.createElement('label'),input=document.createElement(key==='phrase'?'textarea':'input');
        input.value=key==='phrase'?withoutAllahMarks(item[key]??''):item[key]??'';l.textContent=label; l.append(input);content.append(l);fields[key]=input;
      }
      let media=null,recorder=null,chunks=[],timer,busy=false;
      const status=p('سجّل مقطعًا حتى ١٥ ثانية، ثم ظلّل الجزء الذي تريد تعديله.');
      const controls=document.createElement('div');
      controls.className='audio-selection';
      content.append(controls);
      function control(label,handler) {
        const node=document.createElement('button');node.type='button';node.textContent=label;
        node.onclick=handler;controls.append(node);return node;
      }
      const editor=mountAudioEditor(content,status);
      function stopMic() {
        clearTimeout(timer);
        if(recorder?.state==='recording') recorder.stop();
        media?.getTracks().forEach(track=>track.stop());
        media=null;
      }
      studio={stop(){stopMic();editor.close();}};
      const activeStudio=studio;
      function setBusy(value) {
        busy=value;
        start.disabled=value;save.disabled=value;
        if(load)load.disabled=value;
      }
      async function loadAudio(blob,changed) {
        const pcm=await decodeRecording(blob);
        if(studio!==activeStudio)return;
        editor.load(pcm,changed);
        status.textContent='التسجيل جاهز. ظلّل الجزء الذي تريد العمل عليه.';
      }
      const start=control('سجّل صوتي',async()=>{
        if(busy)return;
        try {
          setBusy(true);
          media=await navigator.mediaDevices.getUserMedia({audio:{noiseSuppression:false,autoGainControl:false}});
          if(studio!==activeStudio){stopMic();return;}
          recorder=new MediaRecorder(media);chunks=[];
          recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
          recorder.onstop=async()=>{
            if(studio!==activeStudio)return;
            stopRecording.disabled=true;
            try {await loadAudio(new Blob(chunks,{type:recorder.mimeType}),true);}
            catch(e){status.textContent='تعذّر فتح التسجيل. '+e.message;}
            finally {if(studio===activeStudio)setBusy(false);}
          };
          recorder.onerror=()=>{stopMic();stopRecording.disabled=true;setBusy(false);status.textContent='تعذّر تسجيل الصوت.';};
          recorder.start();stopRecording.disabled=false;timer=setTimeout(stopMic,maxSeconds*1000);
          status.textContent='التسجيل جارٍ…';
        } catch {
          stopMic();setBusy(false);
          status.textContent='تعذّر بدء التسجيل. راجع إذن الميكروفون.';
        }
      });
      const stopRecording=control('أوقف التسجيل',stopMic);
      stopRecording.disabled=true;
      const load=item.audio?control('حرّر التسجيل المنشور',async()=>{
        if(busy)return;
        try {
          setBusy(true);
          const stored=(await api.data.getDoc(doc(item.audio))).data()?.audio;
          if(!stored?.startsWith('data:audio/'))throw Error('التسجيل غير متاح.');
          await loadAudio(await (await fetch(stored)).blob(),false);
        }catch(e){status.textContent=e.message;}
        finally{if(studio===activeStudio)setBusy(false);}
      }):null;
      const save=button('احفظ وانشر',async()=>{
        if(!canEdit||!api)return;
        const value=Object.fromEntries(Object.entries(fields).map(([k,input])=>[k,input.value.trim()]));
        if(!value.phrase){status.textContent='أدخل نص العبارة.';return;}
        value.phrase=withoutAllahMarks(value.phrase);
        if(busy)return;
        setBusy(true);
        try {
          const id=item.id??crypto.randomUUID();
          const audioKey=editor.dirty?'city-lesson-audio-'+id+'-'+crypto.randomUUID():item.audio;
          const updated={id,...(item.source?{source:item.source}:{}),...value,...(audioKey?{audio:audioKey}:{})};
          const encoded=editor.dirty?await asDataURL(editor.export()):null;
          const batch=api.data.writeBatch(api.db);
          if(encoded){if(encoded.length>700000)throw Error('المقطع كبير. سجّل مقطعًا أقصر.');batch.set(doc(audioKey),{audio:encoded});}
          const next=items.some(x=>x.id===id)?items.map(x=>x.id===id?updated:x):[...items.filter(x=>!x.id.startsWith('demo-')),updated];
          batch.set(doc('city-lesson-order-v1'),{items:next});
          if(encoded&&item.audio) batch.delete(doc(item.audio));
          await batch.commit();items=next;
          item=updated;
          editor.markSaved();
          if(status.isConnected) status.textContent='حُفظت العبارة ونُشرت.';
        }catch(e){status.textContent='تعذّر الحفظ. '+e.message;}finally{if(studio===activeStudio)setBusy(false);}
      });
      button('رجوع',()=>manage(open));
    });
  }
  return {show,stop,completedToday(){
    const state=progress();
    return state.date===dateFormat.format(new Date())&&items.some(item=>item.id===state.last);
  }};
}

function asDataURL(blob) {
  return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=reject;reader.onload=()=>resolve(reader.result);reader.readAsDataURL(blob);});
}
