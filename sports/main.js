import {GAMES,LEVELS,unlockedLevel,gameStars,dayNumber,finish} from './model.js';
import {register,t,num} from './texts.js';
import {load,store,cachedSettings,loadSettings,title} from './store.js';
register();
const FILES={football:['football'],shots:['shots'],cars:['race','cars'],horses:['race','horses'],swim:['race','swim'],ski:['race','ski'],climb:['climb'],tennis:['rally','tennis'],table:['rally','table'],archery:['archery']};
const el=id=>document.getElementById(id),params=new URLSearchParams(location.search),id=GAMES.includes(params.get('game'))?params.get('game'):'football';
let save=load(),settings=cachedSettings(),level=unlockedLevel(save.games[id].stars),busy=false;
export let session=null;
const set=(k,x)=>{if(el(k).textContent!==x)el(k).textContent=x;};
function render(){
 const g=save.games[id],open=unlockedLevel(g.stars),off=settings.hidden.includes(id);
 set('title',title(id));document.title=title(id);set('how',off?t('missing'):t('how_'+id));set('keys',off?'':t('keys_'+id));document.querySelectorAll('[data-who]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.who===save.who)));el('play').disabled=off;set('best',t('best')+' '+num(g.best));set('star-count','★ '+num(gameStars(g))+'/'+num(LEVELS*3));
 el('levels').replaceChildren(...g.stars.map((s,i)=>{const b=document.createElement('button'),n=document.createElement('b'),m=document.createElement('small');b.type='button';n.textContent=num(i+1);m.textContent=i<open?'★'.repeat(s)+'☆'.repeat(3-s):'🔒';b.append(n,m);b.setAttribute('aria-pressed',String(level===i+1));b.setAttribute('aria-label',t('level')+' '+num(i+1)+' '+t('stars')+' '+num(s));b.classList.toggle('locked',i>=open);b.disabled=off;b.onclick=()=>{if(i>=open){el('lobby-status').textContent=t('locked');return;}level=i+1;play();};return b;}));
}
document.querySelectorAll('[data-who]').forEach(b=>b.onclick=()=>{save.who=b.dataset.who;store(save);render();});
el('art').src='sports/cards/'+id+'.webp';el('art').onerror=e=>e.target.hidden=true;
render();let texts=window.mhGameTextValues;setInterval(()=>{if(window.mhGameTextValues!==texts){texts=window.mhGameTextValues;render();}},700);
loadSettings().then(s=>{settings=s;render();}).catch(e=>console.warn('Sports settings unavailable',e));
function close(){session?.destroy();session=null;el('screen').replaceChildren();el('stage').hidden=true;el('result').hidden=true;document.body.classList.remove('sp-playing');if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});level=unlockedLevel(save.games[id].stars);render();}
const leave=()=>{if(history.state?.sports)history.back();else close();};
addEventListener('popstate',()=>{if(!el('stage').hidden)close();});
export async function play(){
 if(busy||settings.hidden.includes(id))return;busy=true;el('lobby-status').textContent='';el('result').hidden=true;
 try{
  const [{createSession},{default:make}]=await Promise.all([import('./core.js'),import('./games/'+FILES[id][0]+'.js')]);
  session?.destroy();session=null;const canvas=document.createElement('canvas');el('screen').replaceChildren(canvas);el('stage').hidden=false;document.body.classList.add('sp-playing');
  if(!history.state?.sports)history.pushState({sports:true},'');
  session=createSession({canvas,stage:el('stage'),ui:el('ui'),id,level,save,settings,onExit:leave,onEnd});
  session.onmute=m=>{save.mute=m;store(save);};
  session.begin(FILES[id][1]?make(FILES[id][1]):make);
 }catch(e){console.error(e);close();el('lobby-status').textContent=t('noscene');}
 finally{busy=false;}
}
function onEnd(r){
 const done=finish(save,id,level,r,dayNumber(),settings);save=done.save;store(save);
 set('result-title',t(r.stars?'win':'try'));el('result-stars').replaceChildren(...[0,1,2].map(i=>{const s=document.createElement('span');s.textContent='★';if(i<r.stars)s.className='on';s.style.animationDelay=i*.22+'s';return s;}));
 set('result-score',t('score')+': '+num(r.score)+(done.record?' · '+t('record'):''));set('result-extra',t('earned')+': '+num(done.earned)+(done.daily?' · '+t('daily'):''));
 const more=r.stars>0&&level<LEVELS;el('next').hidden=!more;set('next',t('next'));set('again',t('again'));set('leave',t('exit'));el('again').className=more?'':'sp-main';el('result').hidden=false;setTimeout(()=>{if(!el('result').hidden)(more?el('next'):el('again')).focus();},900);
}
el('play').onclick=()=>play();el('next').onclick=()=>{level++;play();};el('again').onclick=()=>play();el('leave').onclick=leave;
