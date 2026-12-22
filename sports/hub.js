import {GAMES,OUTFITS,RANKS,LEVELS,totalStars,gameStars,rankIndex,dayNumber,dailyGame,buy} from './model.js';
import {register,t,num} from './texts.js';
import {load,store,cachedSettings,loadSettings,saveSettings,watchManager,title} from './store.js';
register();
const el=id=>document.getElementById(id);let save=load(),settings=cachedSettings();
const set=(id,x)=>{if(el(id).textContent!==x)el(id).textContent=x;};
function render(){
 const stars=totalStars(save),daily=dailyGame(dayNumber(),settings);
 set('rank-label',t('rank'));set('rank',t('rank'+rankIndex(stars)));set('stars-label',t('stars'));set('stars','★ '+num(stars)+'/'+num(GAMES.length*LEVELS*3));set('points-label',t('balance'));set('points',num(save.points));
 el('daily').hidden=!daily;if(daily){el('daily').href='sports-play.html?game='+daily;set('daily-text',t(save.daily===dayNumber()?'daily_done':'daily'));set('daily-name',title(daily));}
 for(const card of document.querySelectorAll('[data-game]')){const id=card.dataset.game,g=save.games[id];card.hidden=settings.hidden.includes(id);card.style.order=settings.order.indexOf(id);const m=card.querySelector('.sp-card-meta'),x='★ '+num(gameStars(g))+'/'+num(LEVELS*3)+(g.best?' · '+t('best')+' '+num(g.best):'');if(m.textContent!==x)m.textContent=x;}
 document.querySelectorAll('[data-who]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.who===save.who)));
 el('outfits').replaceChildren(...OUTFITS.map(o=>{const b=document.createElement('button'),own=save.owned.includes(o.id);b.type='button';b.setAttribute('aria-pressed',String(save.outfit===o.id));const s=document.createElement('i');s.style.background=o.cloth||(save.who==='habiba'?'#d83694':'#193c83');const n=document.createElement('b');n.textContent=t('outfit_'+o.id);const p=document.createElement('small');p.textContent=save.outfit===o.id?t('selected'):own?t('choose'):t('price')+' '+num(settings.prices[o.id]);b.append(s,n,p);b.onclick=()=>{const next=buy(save,o.id,settings);if(!next){el('shop-status').textContent=t('poor');return;}save=next;store(save);el('shop-status').textContent='';render();};return b;}));
}
document.querySelectorAll('[data-who]').forEach(b=>b.onclick=()=>{save.who=b.dataset.who;store(save);render();});
render();addEventListener('pageshow',()=>{save=load();render();});
// Pick up wording saved in the shared text editor.
let texts=window.mhGameTextValues;setInterval(()=>{if(window.mhGameTextValues!==texts){texts=window.mhGameTextValues;render();}},700);
loadSettings().then(s=>{settings=s;render();}).catch(e=>console.warn('Sports settings unavailable',e));
watchManager(ok=>{el('manage').hidden=!ok;}).catch(()=>{});
let draft;
function rows(){
 el('settings-games').replaceChildren(...draft.order.map((id,i)=>{const li=document.createElement('li'),label=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=!draft.hidden.includes(id);c.onchange=()=>{draft.hidden=draft.hidden.filter(x=>x!==id);if(!c.checked)draft.hidden.push(id);};label.append(c,' '+title(id));li.append(label);for(const [k,s] of [[-1,'↑'],[1,'↓']]){const b=document.createElement('button');b.type='button';b.textContent=s;b.disabled=!draft.order[i+k];b.onclick=()=>{[draft.order[i],draft.order[i+k]]=[draft.order[i+k],draft.order[i]];rows();};li.append(b);}return li;}));
}
el('manage').onclick=()=>{draft=structuredClone(settings);const f=el('settings-form');for(const k of ['time','difficulty','reward'])f.elements[k].value=draft[k];rows();el('settings-prices').replaceChildren(...OUTFITS.filter(o=>o.id!=='classic').map(o=>{const l=document.createElement('label'),i=document.createElement('input');i.type='number';i.min=0;i.max=1e6;i.value=draft.prices[o.id];i.oninput=()=>draft.prices[o.id]=Number(i.value);l.append(t('outfit_'+o.id),i);return l;}));el('settings-status').textContent='';el('settings').showModal();};
el('settings-close').onclick=()=>el('settings').close();
el('settings-form').onsubmit=async e=>{e.preventDefault();const f=e.target.elements;for(const k of ['time','difficulty','reward'])draft[k]=Number(f[k].value);const say=k=>el('settings-status').textContent=document.querySelector('[data-text-key="sports:manage:'+k+'"]').textContent;try{await saveSettings(draft);settings=await loadSettings();render();say('saved');}catch(err){console.warn(err);say('error');}};
