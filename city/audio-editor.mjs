export const sampleRate=16000;
export const maxSeconds=15;

export async function decodeRecording(blob) {
  const context=new AudioContext();
  let audio;
  try {audio=await context.decodeAudioData(await blob.arrayBuffer());}
  finally {await context.close();}
  const length=Math.min(sampleRate*maxSeconds,Math.round(audio.duration*sampleRate));
  if(!length) throw Error('التسجيل فارغ.');
  const offline=new OfflineAudioContext(1,length,sampleRate);
  const source=offline.createBufferSource();
  source.buffer=audio;source.connect(offline.destination);source.start();
  return (await offline.startRendering()).getChannelData(0);
}

export function editSamples(original,start,end,operation,amount) {
  if(operation==='trim') return original.slice(start,end);
  if(operation==='remove') {
    const result=new Float32Array(original.length-end+start);
    result.set(original.subarray(0,start));
    result.set(original.subarray(end),start);
    return result;
  }
  const result=original.slice();
  const level=amount/100, size=end-start;
  let peak=0, low=0, envelope=0, gate=1;
  if(operation==='normalize') {
    for(let i=start;i<end;i++) peak=Math.max(peak,Math.abs(original[i]));
    if(peak<1e-7) return result;
  }
  const echoes=[[.023,.20],[.041,.17],[.067,.13],[.097,.11],[.137,.075],[.193,.05],[.267,.035]]
    .map(([delay,gain])=>[Math.round(delay*sampleRate),gain]);
  for(let i=start;i<end;i++) {
    const raw=original[i], offset=i-start;
    let sample=raw;
    switch(operation) {
      case 'gain': sample=raw*level;break;
      case 'normalize': sample=raw*level/peak;break;
      case 'fadeIn': sample=raw*(1-level*(1-offset/Math.max(1,size-1)));break;
      case 'fadeOut': sample=raw*(1-level*offset/Math.max(1,size-1));break;
      case 'reverb': {
        const wet=echoes.reduce((sum,[delay,gain])=>offset>=delay?sum+original[i-delay]*gain:sum,0);
        sample=raw+wet*level;break;
      }
      case 'voice':
        low+=(raw-low)*.08;
        sample=(raw+(raw-low)*.3*level)*(1+.18*level);break;
      case 'noise': {
        envelope+=(Math.abs(raw)-envelope)*.012;
        const target=1-level*Math.max(0,1-envelope/.025);
        gate+=(target-gate)*.015;sample=raw*gate;break;
      }
    }
    result[i]=Math.max(-1,Math.min(1,sample));
  }
  return result;
}

export function encodeWave(samples) {
  const bytes=new ArrayBuffer(44+samples.length*2), out=new DataView(bytes);
  const word=(offset,s)=>{for(let i=0;i<s.length;i++)out.setUint8(offset+i,s.charCodeAt(i));};
  word(0,'RIFF');out.setUint32(4,36+samples.length*2,true);word(8,'WAVE');word(12,'fmt ');
  out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,1,true);
  out.setUint32(24,sampleRate,true);out.setUint32(28,sampleRate*2,true);out.setUint16(32,2,true);out.setUint16(34,16,true);
  word(36,'data');out.setUint32(40,samples.length*2,true);
  samples.forEach((sample,i)=>out.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,sample))*32767),true));
  return new Blob([bytes],{type:'audio/wav'});
}

export function mountAudioEditor(container,status) {
  const editor=document.createElement('section');
  editor.className='city-audio-editor';editor.hidden=true;
  container.append(editor);
  const help=document.createElement('p');
  help.textContent='ظلّل جزءًا من الموجة بالسحب، أو حدّد بدايته ونهايته بالثواني.';
  editor.append(help);
  const canvas=document.createElement('canvas');
  canvas.width=640;canvas.height=132;canvas.setAttribute('aria-hidden','true');
  editor.append(canvas);
  const times=document.createElement('div');times.className='audio-selection';editor.append(times);
  const fields=['بداية التحديد بالثواني','نهاية التحديد بالثواني'].map(label=>{
    const row=document.createElement('label'), field=document.createElement('input');
    field.type='number';field.min=0;field.step=.001;row.append(label,field);times.append(row);
    return field;
  });
  const player=document.createElement('audio');player.controls=true;editor.append(player);
  let pcm, start=0,end=0,anchor=null, pointer=null,url=null,dirty=false;
  const history=[];
  function addButton(parent,text,action) {
    const node=document.createElement('button');
    node.type='button';node.textContent=text;node.onclick=action;parent.append(node);
    return node;
  }
  function refreshPreview(selection=false) {
    player.pause();
    if(url)URL.revokeObjectURL(url);
    url=URL.createObjectURL(encodeWave(selection?pcm.subarray(start,end):pcm));
    player.src=url;
  }
  function draw() {
    if(!pcm)return;
    const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    ctx.fillStyle='#214740';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#577b60';ctx.fillRect(start/pcm.length*w,0,(end-start)/pcm.length*w,h);
    ctx.strokeStyle='#fbebae';ctx.beginPath();
    for(let x=0;x<w;x++) {
      const from=Math.floor(x*pcm.length/w), to=Math.min(pcm.length,Math.max(from+1,Math.floor((x+1)*pcm.length/w)));
      let lo=0,hi=0;
      for(let i=from;i<to;i++){lo=Math.min(lo,pcm[i]);hi=Math.max(hi,pcm[i]);}
      ctx.moveTo(x+.5,h/2+lo*h*.46);ctx.lineTo(x+.5,h/2+hi*h*.46);
    }
    ctx.stroke();
    fields.forEach((field,i)=>{
      field.max=(pcm.length/sampleRate).toFixed(3);
      field.value=((i?end:start)/sampleRate).toFixed(3);
    });
  }
  function select(a,b) {
    start=Math.min(a,b);end=Math.max(a,b);draw();
  }
  const indexAt=event=>{
    const rect=canvas.getBoundingClientRect();
    return Math.round(Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width))*pcm.length);
  };
  canvas.onpointerdown=event=>{
    if(!pcm||pointer!==null||event.button!==0)return;
    pointer=event.pointerId;anchor=indexAt(event);canvas.setPointerCapture(pointer);select(anchor,anchor);
  };
  canvas.onpointermove=event=>{if(pointer===event.pointerId)select(anchor,indexAt(event));};
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=event=>{
    if(pointer===event.pointerId)pointer=null;
  };
  for(const field of fields)field.onchange=()=>{
    const value=input=>Math.max(0,Math.min(pcm.length,Math.round((Number(input.value)||0)*sampleRate)));
    select(...fields.map(value));
  };
  function change(operation,amount=100) {
    if(end<=start||(operation==='remove'&&end-start===pcm.length)){
      status.textContent='حدّد جزءًا صالحًا من التسجيل.';return;
    }
    history.push({pcm,start,end,dirty});
    if(history.length>12)history.shift();
    pcm=editSamples(pcm,start,end,operation,amount);dirty=true;
    if(operation==='trim')select(0,pcm.length);
    else if(operation==='remove')select(Math.min(start,pcm.length),Math.min(start,pcm.length));
    else draw();
    refreshPreview();
    status.textContent='طُبّق التعديل. استمع إلى النتيجة أو تابع التحرير.';
  }
  const tools=document.createElement('div');tools.className='audio-selection';editor.append(tools);
  addButton(tools,'حدّد الكل',()=>select(0,pcm.length));
  addButton(tools,'استمع إلى التحديد',()=>{if(end>start){refreshPreview(true);player.play().catch(()=>{});}});
  addButton(tools,'استمع إلى المقطع الكامل',()=>{refreshPreview();player.play().catch(()=>{});});
  addButton(tools,'احتفظ بالتحديد (قصّ)',()=>change('trim'));
  addButton(tools,'احذف الجزء المحدّد',()=>change('remove'));
  addButton(tools,'تراجع',()=>{
    const previous=history.pop();
    if(!previous){status.textContent='لا يوجد تعديل للتراجع عنه.';return;}
    ({pcm,start,end,dirty}=previous);draw();refreshPreview();
    status.textContent='تراجعت عن آخر تعديل.';
  });
  const effects=document.createElement('div');effects.className='audio-effects';editor.append(effects);
  for(const [key,label,max,initial] of [
    ['voice','تحسين الصوت',100,50],['noise','تخفيف الضجيج',100,50],['reverb','الصدى (Reverb)',100,25],
    ['fadeIn','تدرّج البداية (Fade in)',100,100],['fadeOut','تدرّج النهاية (Fade out)',100,100],
    ['normalize','توحيد الذروة (Normalize)',100,90],['gain','رفع أو خفض الصوت',200,100]
  ]){
    const row=document.createElement('label'),slider=document.createElement('input'),value=document.createElement('output');
    slider.type='range';slider.min=1;slider.max=max;slider.value=initial;
    value.textContent=initial+'%';slider.oninput=()=>{value.textContent=slider.value+'%';};
    row.append(label,slider,value);
    addButton(row,'طبّق على التحديد',()=>change(key,Number(slider.value)));
    effects.append(row);
  }
  return {get dirty(){return dirty;},get enabled(){return !editor.hidden;},
    load(samples,changed){pcm=samples;dirty=changed;history.length=0;editor.hidden=false;select(0,pcm.length);refreshPreview();},
    export(){return encodeWave(pcm);},
    markSaved(){dirty=false;history.length=0;},
    close(){player.pause();if(url)URL.revokeObjectURL(url);url=null;}
  };
}
