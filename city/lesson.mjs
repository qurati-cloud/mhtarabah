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
  let api,admin=false,items=starterItems, audio=null, studio=null, view=0;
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
    async function checkAdmin(user) {
      admin=false;
      if(!user?.emailVerified) return;
      if(user.email==='quraaty@gmail.com') {admin=true;return;}
      try {
        const role=await api.data.getDoc(api.data.doc(api.db,'roles',user.uid));
        if(api.auth.currentUser?.uid===user.uid) admin=role.data()?.role==='admin';
      } catch {}
    }
    await checkAdmin(api.auth.currentUser);
    api.authApi.onAuthStateChanged(api.auth,checkAdmin);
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
      if(admin) {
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
        if(!admin||!api)return;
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
      let media=null, recorder=null, chunks=[],timer,recorded=null,url=null;
      const preview=document.createElement('audio');preview.controls=true;preview.hidden=true;
      const status=p('يمكن تسجيل مقطع حتى ١٥ ثانية للعبارة.');
      const trim={};
      for(const [key,label] of [['start','بداية المقطع بالثواني'],['end','نهاية المقطع بالثواني (اختياري)']]) {
        const l=document.createElement('label'),field=document.createElement('input');
        field.type='number';field.min=0;field.max=15;field.step=.1;
        l.append(label,field);content.append(l);trim[key]=field;
      }
      const strength={};
      for (const [key,label] of [['voice','تحسين الصوت'],['noise','تخفيف الضجيج']]) {
        const l=document.createElement('label'), range=document.createElement('input');
        range.type='range';range.min=1;range.max=100;range.value=50;
        const output=document.createElement('output');output.textContent='50%';
        range.oninput=()=>{output.textContent=range.value+'%';};
        l.append(label,range,output);content.append(l);strength[key]=range;
      }
      const stopMic=()=>{clearTimeout(timer);if(recorder?.state==='recording')recorder.stop();media?.getTracks().forEach(t=>t.stop());};
      studio={stop(){stopMic();if(url)URL.revokeObjectURL(url);}};
      const start=button('سجّل صوتي',async()=>{
        try {
          start.disabled=true;
          const current=studio;
          media=await navigator.mediaDevices.getUserMedia({audio:{noiseSuppression:false,autoGainControl:false}});
          if(studio!==current){media.getTracks().forEach(t=>t.stop());return;}
          recorder=new MediaRecorder(media);chunks=[];
          recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
          recorder.onstop=()=>{
            if(studio!==current)return;
            recorded=new Blob(chunks,{type:recorder.mimeType});
            if(url)URL.revokeObjectURL(url);
            preview.src=url=URL.createObjectURL(recorded);preview.hidden=false;start.disabled=false;
            status.textContent='التسجيل جاهز. جرّب التحسين قبل الحفظ.';
          };
          recorder.start();timer=setTimeout(stopMic,15000);
          status.textContent='التسجيل جارٍ…';
        } catch {start.disabled=false;status.textContent='تعذّر بدء التسجيل. راجع إذن الميكروفون.';}
      });
      button('أوقف التسجيل',stopMic);
      content.append(preview);
      const process=()=>cleanRecording(recorded,Number(strength.voice.value)/100,Number(strength.noise.value)/100,Number(trim.start.value),trim.end.value===''?15:Number(trim.end.value));
      button('عاين بعد المعالجة',async()=>{
        try {
          if(!recorded) throw Error('سجّل العبارة أولًا.');
          const blob=await process();
          if(preview.isConnected) {if(url)URL.revokeObjectURL(url);preview.src=url=URL.createObjectURL(blob);preview.hidden=false;await preview.play();}
        } catch(e){status.textContent=e.message;}
      });
      const save=button('احفظ وانشر',async()=>{
        if(!admin||!api)return;
        const value=Object.fromEntries(Object.entries(fields).map(([k,input])=>[k,input.value.trim()]));
        if(!value.phrase){status.textContent='أدخل نص العبارة.';return;}
        value.phrase=withoutAllahMarks(value.phrase);
        save.disabled=true;start.disabled=true;
        try {
          const id=item.id??crypto.randomUUID();
          const audioKey=recorded?'city-lesson-audio-'+id+'-'+crypto.randomUUID():item.audio;
          const updated={id,...(item.source?{source:item.source}:{}),...value,...(audioKey?{audio:audioKey}:{})};
          const encoded=recorded?await asDataURL(await process()):null;
          const batch=api.data.writeBatch(api.db);
          if(encoded){if(encoded.length>700000)throw Error('المقطع كبير. سجّل مقطعًا أقصر.');batch.set(doc(audioKey),{audio:encoded});}
          const next=items.some(x=>x.id===id)?items.map(x=>x.id===id?updated:x):[...items.filter(x=>!x.id.startsWith('demo-')),updated];
          batch.set(doc('city-lesson-order-v1'),{items:next});
          if(recorded&&item.audio) batch.delete(doc(item.audio));
          await batch.commit();items=next;
          if(status.isConnected) status.textContent='حُفظت العبارة ونُشرت.';
        }catch(e){status.textContent='تعذّر الحفظ. '+e.message;}finally{save.disabled=false;start.disabled=false;}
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
async function cleanRecording(blob,voice,noise,from,to) {
  const context=new AudioContext();
  let decoded;
  try {decoded=await context.decodeAudioData(await blob.arrayBuffer());} finally {await context.close();}
  const start=Math.max(0,from), end=Math.min(decoded.duration,15,to);
  if(!Number.isFinite(start)||!Number.isFinite(end)||end-start<.12) throw Error('حدّد بداية ونهاية صالحتين للمقطع.');
  const rate=16000,length=Math.ceil((end-start)*rate);
  const offline=new OfflineAudioContext(1,length,rate);
  const source=offline.createBufferSource();source.buffer=decoded;
  const high=offline.createBiquadFilter();high.type='highpass';high.frequency.value=65+voice*90;
  const presence=offline.createBiquadFilter();presence.type='peaking';presence.frequency.value=2350;presence.gain.value=voice*5;
  const compressor=offline.createDynamicsCompressor();compressor.threshold.value=-10-voice*18;compressor.ratio.value=1+voice*3;
  source.connect(high).connect(presence).connect(compressor).connect(offline.destination);source.start(0,start,end-start);
  const pcm=(await offline.startRendering()).getChannelData(0);
  const window=160,energies=[];
  for(let i=0;i<length;i+=window) {
    let sum=0;for(let j=i;j<Math.min(i+window,length);j++)sum+=pcm[j]**2;
    energies.push(Math.sqrt(sum/window));
  }
  const sorted=[...energies].sort((a,b)=>a-b);
  const floor=Math.min(.024,sorted[Math.floor(sorted.length*.23)]*2.6+0.001);
  const bytes=new ArrayBuffer(44+length*2), out=new DataView(bytes);
  const word=(offset,s)=>{for(let i=0;i<s.length;i++)out.setUint8(offset+i,s.charCodeAt(i));};
  word(0,'RIFF');out.setUint32(4,36+length*2,true);word(8,'WAVE');word(12,'fmt ');
  out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,1,true);
  out.setUint32(24,rate,true);out.setUint32(28,rate*2,true);out.setUint16(32,2,true);out.setUint16(34,16,true);
  word(36,'data');out.setUint32(40,length*2,true);
  let gain=1;
  for(let i=0;i<length;i++){
    const target=1-noise*.94*Math.max(0,1-energies[Math.floor(i/window)]/floor);
    gain+=(target-gain)*.006;
    const sample=Math.max(-1,Math.min(1,pcm[i]*gain*(1+voice*.42)));
    out.setInt16(44+i*2,Math.round(sample*32767),true);
  }
  return new Blob([bytes],{type:'audio/wav'});
}
