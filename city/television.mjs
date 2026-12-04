const sources = {
  nidaa:'https://nidaa.fm:8443/stream.mp3',
  nm:'https://stream.nmradio.dk/stream',
  '2mfm':'https://live.2mfm.org.au/'
};

export function bindTelevision(panel) {
  const output=panel.querySelector('.tv-output');
  const choices=[...panel.querySelectorAll('[data-channel]')];
  const reception=panel.querySelector('.tv-reception');
  let index=0, screen=null, previousFocus;
  const litScreens=new WeakSet();
  function tune(next) {
    index=(next+choices.length)%choices.length;
    const select=choices[index];
    for(const button of choices) button.setAttribute('aria-pressed',String(button===select));
    output.replaceChildren();
    reception.hidden=true;
    const channel=select.dataset.channel;
    if(channel==='tv') {
      const frame=document.createElement('iframe');
      frame.src='radio.html?embed=1';
      frame.title=select.textContent;
      frame.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';
      frame.allowFullscreen=true;
      output.append(frame);
    } else {
      const audio=new Audio(sources[channel]);
      audio.controls=true;
      audio.addEventListener('error',()=>{if(audio.isConnected) reception.hidden=false;});
      output.append(audio);
      audio.play().catch(()=>{});
    }
  }
  function stop() {
    output.querySelector('audio')?.pause();
    output.replaceChildren();
  }
  choices.forEach((button,i)=>button.onclick=()=>{stop();tune(i);});
  for(const button of panel.querySelectorAll('[data-channel-step]')) {
    button.onclick=()=>{stop();tune(index+Number(button.dataset.channelStep));};
  }
  panel.querySelector('[data-close-tv]').onclick=()=>panel.close();
  panel.addEventListener('close',()=>{
    stop();
    screen?.material.color.setHex(0x4b6667);
    screen=null;
    previousFocus?.focus();
  });
  return {get open() { return panel.open; }, show(mesh) {
    if(panel.open) return;
    previousFocus=document.activeElement;
    screen=mesh;
    if(!litScreens.has(screen)) {
      screen.material=screen.material.clone();
      litScreens.add(screen);
    }
    screen.material.color.setHex(0x79aeb1);
    panel.showModal();
    tune(index);
  }};
}
