import {connect} from './firebase.js';
import {activeProfiles, reconcileProfileSelection} from './profiles.js';
const home=new URL('../index.html',import.meta.url), login=new URL('../login.html',import.meta.url);
const nav=document.createElement('nav');nav.dir='rtl';nav.style.cssText='display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px;padding:10px;background:#fff5e3;color:#463426;font: bold 15px Tahoma,Arial;position:relative;z-index:10';
function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='width:auto;min-height:42px;margin:0;padding:10px 16px;border:1px solid #e6ad65;border-radius:12px;background:#ffdfa9;color:#463426;font:inherit;cursor:pointer';b.onclick=fn;return b}
const isHome=location.pathname===home.pathname||location.pathname===home.pathname.replace('index.html','');
if(!isHome)nav.append(button('الصفحة الرئيسية',()=>location.href=home.href));
const back=button('→',()=>{try{const prev=new URL(document.referrer);if(prev.origin===home.origin&&prev.pathname.startsWith(home.pathname.replace('index.html',''))&&prev.pathname!==location.pathname){history.back();return}}catch{}location.href=home.href});
back.setAttribute('aria-label','الرجوع إلى الصفحة السابقة');
// Share this page: its title and address only (query strings are left out so nothing private travels).
const noShare=/(^|\/)(login|admin|library-admin|parental|delete-account)\.html$/.test(location.pathname);
if(!noShare){const share=button('📤 مشاركة',async()=>{const url=location.origin+location.pathname+location.hash,title=document.title;try{if(navigator.share){await navigator.share({title,url});return}}catch(e){if(e?.name==='AbortError')return}let ok=false;try{await navigator.clipboard.writeText(url);ok=true}catch{try{const t=document.createElement('textarea');t.value=url;document.body.append(t);t.select();ok=document.execCommand('copy');t.remove()}catch{}}share.textContent=ok?'✓ نُسخ الرابط':'تعذرت المشاركة';setTimeout(()=>{share.textContent='📤 مشاركة'},2500)});share.id='mh-share';share.setAttribute('aria-label','مشاركة هذه الصفحة');nav.append(share);}
const account=button('تسجيل الدخول',()=>location.href=login.href);nav.append(account);
const family=button('العائلة',()=>{panel.hidden=!panel.hidden});family.hidden=true;nav.append(family);
const panel=document.createElement('div');panel.hidden=true;panel.style.cssText='flex-basis:100%;max-width:650px;text-align:center';nav.append(panel);
const style=document.createElement('style');
style.textContent=`body > #mh-brand-header{box-sizing:border-box!important;display:block!important;position:relative!important;width:100%!important;max-width:none!important;margin:0!important;padding:18px 12px 22px!important;background:linear-gradient(135deg,#ffac53,#ffe1a0)!important;text-align:center!important;border:0!important;border-radius:0 0 32px 32px!important;box-shadow:0 5px 15px #8a531a20!important;flex-shrink:0!important}#mh-brand-header > a{display:block!important;margin:auto!important;padding:0!important;background:none!important;border:0!important;width:fit-content!important}#mh-brand-header > a > img{display:block!important;width:min(320px,85vw)!important;height:auto!important;max-width:none!important;max-height:none!important;object-fit:contain!important;margin:auto!important}@media(max-width:600px){#mh-brand-header > a > img{width:min(230px,80vw)!important}}`;
document.head.append(style);
const oldHeaders=[...document.querySelectorAll('header')];
for(const old of oldHeaders){
 const title=old.querySelector('h1');const desc=old.querySelector('p');
 if(!isHome && title && !/^محمد وحبيبة$/.test(title.textContent.trim())){
 const section=document.createElement('section');section.style.cssText='text-align:center;padding:12px;color:inherit';section.append(title);if(desc)section.append(desc);old.replaceWith(section);
 }else old.remove();
}
for(const a of document.querySelectorAll('a[href="index.html"],a[href="./index.html"]')){if(/الرئيسية|العودة إلى الألعاب/.test(a.textContent))a.remove()}
document.querySelectorAll('img[src*="mohammad-habiba.png"],img[src*="mohammad-habiba-logo"]').forEach(img=>{const p=img.parentElement;if(p?.tagName==='A'&&p.children.length===1)p.remove();else img.remove()});
const brand=document.createElement('header');brand.id='mh-brand-header';
const link=document.createElement('a');link.href=home.href;link.setAttribute('aria-label','الصفحة الرئيسية');
const logo=document.createElement('img');logo.src=new URL('../mohammad-habiba-logo.png?v=50',import.meta.url).href;logo.alt='محمد وحبيبة';link.append(logo);brand.append(link);
document.body.prepend(brand,nav);
if(!isHome){const row=document.createElement('div');row.id='mh-back-row';row.dir='rtl';row.append(back);document.body.insertBefore(row,nav.nextSibling);}
style.textContent+=' #mh-back-row{box-sizing:border-box;width:min(920px,100%);margin:0 auto;padding:12px 16px 0;flex-shrink:0;text-align:right} #mh-back-row button{background:none!important;border:0!important;box-shadow:none!important;color:#463426!important;font:bold 24px Tahoma,Arial!important;padding:0 8px!important;min-height:32px!important;width:auto!important;cursor:pointer}';
nav.id='mh-shared-nav';
style.textContent+=' #mh-shared-nav{box-sizing:border-box!important;width:100%!important;max-width:none!important;margin:0!important;flex-shrink:0!important} #mh-shared-nav button{font:bold 15px Tahoma,Arial!important;min-height:42px!important;width:auto!important;margin:0!important;padding:10px 16px!important;border:1px solid #e6ad65!important;border-radius:12px!important;background:#ffdfa9!important;color:#463426!important}';

// Shared compact game layout; deliberately scoped to games only.
const compactGamePages=new Set(['jump.html','runner.html','runner-online.html','colors.html','neighborhood.html','flight.html','math.html','word-problems.html','submarine.html','games.html','sports.html','sports-play.html']);
if(compactGamePages.has(location.pathname.split('/').pop())){
 document.body.classList.add('mh-compact-game');
 const compact=document.createElement('style');
 compact.textContent=`
 body.mh-compact-game > main{margin-top:0!important;margin-bottom:0!important;padding-top:4px!important}
 body.mh-compact-game h1{font-size:clamp(22px,4vw,30px)!important;line-height:1.25!important;margin:0!important;padding:0!important;min-height:0!important}
 body.mh-compact-game .runner-heading,body.mh-compact-game .harbor-title,body.mh-compact-game .town-heading{margin:0 0 8px!important;padding:4px 8px!important;gap:8px!important;min-height:0!important}
 body.mh-compact-game > div:has(> h1){padding:4px 10px!important;margin:0!important;min-height:0!important}
 body.mh-compact-game #character-picker,body.mh-compact-game #sub-characters{margin:8px 0 10px!important;gap:10px!important}
 body.mh-compact-game #character-picker button,body.mh-compact-game #sub-characters button{font-size:16px!important;min-height:36px!important;padding:7px 20px!important;margin:0!important}
 body.mh-compact-game #mh-back-row{padding:0 12px!important;margin:0 auto!important}
 body.mh-compact-game #mh-back-row button{min-height:28px!important;line-height:1!important;color:inherit!important}
 @media(max-width:620px){
 body.mh-compact-game #mh-brand-header{padding:5px 10px 7px!important;border-radius:0 0 18px 18px!important}
 body.mh-compact-game #mh-brand-header img{max-height:85px!important;width:auto!important;object-fit:contain!important}
 body.mh-compact-game #mh-shared-nav{padding:5px 6px!important;gap:5px!important}
 body.mh-compact-game #mh-shared-nav button{font-size:12px!important;min-height:32px!important;padding:5px 9px!important}
 body.mh-compact-game #mh-back-row{position:relative!important;inset:auto!important;width:100%!important;max-height:28px!important}
 body.mh-compact-game .quiz-panel{margin-top:0!important;padding-top:12px!important}
 body.mh-compact-game .quiz-panel .progress{margin:10px 0!important}
 body.mh-compact-game .quiz-panel #question{margin:12px 0!important}
 body.mh-compact-game #avatars{gap:8px!important;margin:6px 0!important}
 body.mh-compact-game #avatars button{padding:5px 9px!important;min-height:36px!important}
 body.mh-compact-game #avatars .portrait{max-width:72px!important;max-height:72px!important}
 body.mh-compact-game #lobby.online-panel{margin-top:6px!important;padding-top:8px!important}
 body.mh-compact-game .adventure-heading{padding:4px 10px!important}
 }
 `;
 document.head.append(compact);
}


/* Full-screen game surfaces, without moving game DOM or replacing controls. */
const gameSurfaceSelectors={'runner.html':'#track','runner-online.html':'main.runner','colors.html':'main.harbor-game','neighborhood.html':'main.town','math.html':'.quiz-panel','word-problems.html':'.quiz-panel','games.html':'#play'};
const gameSurface=document.querySelector(gameSurfaceSelectors[location.pathname.split('/').pop()]||'#mh-no-game-surface');
if(gameSurface){
 const css=document.createElement('style');
 css.textContent=`
 .mh-game-surface{position:relative}
 .mh-game-full-toggle{position:absolute!important;top:8px!important;right:8px!important;left:auto!important;z-index:80!important;width:36px!important;height:36px!important;min-height:36px!important;display:grid!important;place-items:center;padding:0!important;margin:0!important;border:1px solid #94b6bf!important;border-radius:10px!important;background:#12394e!important;color:white!important;font:bold 22px Arial!important;cursor:pointer;touch-action:manipulation}
 .mh-game-surface:not(#track){padding-top:48px!important}
 .mh-game-surface.mh-game-expanded,.mh-game-surface:fullscreen{position:fixed!important;inset:0!important;width:100%!important;max-width:none!important;height:100dvh!important;max-height:none!important;min-height:0!important;margin:0!important;border-radius:0!important;box-sizing:border-box!important;z-index:2147483000!important;overflow:auto!important;overscroll-behavior:contain;background-color:#fffaf0}
 .mh-game-surface#track.mh-game-expanded,.mh-game-surface#track:fullscreen{overflow:hidden!important;background:#174650!important}
 .mh-game-surface.harbor-game.mh-game-expanded,.mh-game-surface.harbor-game:fullscreen{background:#0d2731!important;padding-inline:10px!important}
 .mh-game-surface.town.mh-game-expanded,.mh-game-surface.town:fullscreen{background:#faf4e6!important;padding-inline:10px!important}
 .mh-game-surface.runner.mh-game-expanded,.mh-game-surface.runner:fullscreen{background:#faf4e6!important;padding-inline:8px!important}
 .mh-game-surface.quiz-panel.mh-game-expanded,.mh-game-surface.quiz-panel:fullscreen{padding:48px 12px 16px!important}
 body.mh-game-lock{overflow:hidden!important}
 `;
 document.head.append(css);
 gameSurface.classList.add('mh-game-surface');
 const toggle=document.createElement('button');toggle.type='button';toggle.className='mh-game-full-toggle';toggle.textContent='⛶';toggle.title='ملء الشاشة';toggle.setAttribute('aria-label','ملء الشاشة');gameSurface.append(toggle);
 let active=false;
 function refreshFull(){toggle.textContent=active?'✕':'⛶';toggle.title=active?'الخروج من ملء الشاشة':'ملء الشاشة';toggle.setAttribute('aria-label',toggle.title);toggle.setAttribute('aria-pressed',String(active));gameSurface.classList.toggle('mh-game-expanded',active);document.body.classList.toggle('mh-game-lock',active);requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')));}
 async function closeFull(){active=false;refreshFull();if(document.fullscreenElement===gameSurface)try{await document.exitFullscreen();}catch{}}
 toggle.addEventListener('click',async()=>{if(active){await closeFull();return;}active=true;refreshFull();try{if(gameSurface.requestFullscreen)await gameSurface.requestFullscreen();}catch{}});
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&active){active=false;refreshFull();}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active)closeFull();});
 new MutationObserver(()=>{if(active&&(gameSurface.hidden||gameSurface.classList.contains('hidden')))closeFull();}).observe(gameSurface,{attributes:true,attributeFilter:['hidden','class']});
}

if(location.pathname===login.pathname){document.body.style.flexDirection='column';document.body.style.justifyContent='flex-start';}
document.querySelectorAll('img').forEach(img=>{if(/mohammad-habiba-logo/i.test(img.getAttribute('src')||'')){img.style.cursor='pointer';img.tabIndex=0;img.setAttribute('role','link');img.onclick=()=>location.href=home.href;img.onkeydown=e=>{if(e.key==='Enter')location.href=home.href}}});
// Start account setup without delaying cached public text rendering.
void (async()=>{try {
  const {auth, authApi, data, db} = await connect();
  const {mountFamilyAvatar}=await import('./family-avatar.js');
  mountFamilyAvatar({brand,nav,panel,button,auth,authApi,data,db});
  let stopProfiles;
  authApi.onAuthStateChanged(auth, async user => {
    stopProfiles?.();
    nav.querySelector('#mh-admin-link')?.remove();
    const tvAdmin = document.getElementById('mh-tv-admin');
    if (tvAdmin) tvAdmin.hidden = true;
    account.textContent = user ? 'تسجيل الخروج' : 'تسجيل الدخول';
    account.onclick = async () => {
      if (!user) { location.href = login.href; return; }
      try {
        await authApi.signOut(auth);
        localStorage.removeItem('mh-selected-owner');
        localStorage.removeItem('mh-selected-profile');
        location.href = home.href;
      } catch { alert('تعذر تسجيل الخروج'); }
    };
    family.hidden = !user?.emailVerified;
    family.textContent = 'العائلة';
    panel.hidden = true;
    panel.replaceChildren();
    if (!user?.emailVerified) return;

    const onManagementPage = location.pathname === login.pathname;
    const profilesRef = data.collection(db, 'families', user.uid, 'profiles');
    stopProfiles = data.onSnapshot(profilesRef, {includeMetadataChanges: true}, snapshot => {
      // The management page owns its selection so interrupted deletions can be resumed there.
      const result = onManagementPage
        ? {profiles: activeProfiles(snapshot), changed: false}
        : reconcileProfileSelection(snapshot, user.uid);
      if (result.changed) {
        location.replace(result.profiles.length ? location.href : login.href);
        return;
      }
      family.textContent = 'العائلة';
      panel.replaceChildren();
      for (const profile of result.profiles) {
        const p = profile.data();
        const prefix = p.gender === 'female' ? '👧 ' : p.gender === 'male' ? '👦 ' : '👤 ';
        const b = button(prefix + p.name, () => {
          localStorage.setItem('mh-selected-owner', user.uid);
          localStorage.setItem('mh-selected-profile', profile.id);
          if (onManagementPage) location.href = home.href;
          else location.reload();
        });
        b.style.margin = '5px';
        if (localStorage.getItem('mh-selected-owner') === user.uid &&
            profile.id === localStorage.getItem('mh-selected-profile')) {
          b.style.outline = '2px solid #77522f';
          family.textContent = 'العائلة · ' + p.name;
        }
        panel.append(b);
      }
      panel.append(button('إدارة ملفات الأولاد', () => location.href = login.href));
    }, () => { panel.textContent = 'تعذر تحميل العائلة'; });

    try {
      const role = user.email === 'quraaty@gmail.com' ? 'admin'
        : (await data.getDoc(data.doc(db, 'roles', user.uid))).data()?.role;
      if (tvAdmin && auth.currentUser?.uid === user.uid && role === 'admin') tvAdmin.hidden = false;
      if (auth.currentUser?.uid === user.uid && isHome && ['admin', 'editor'].includes(role)) {
        const b = button(role === 'admin' ? 'لوحة المدير' : 'لوحة المحرر',
          () => location.href = new URL('../admin.html', import.meta.url).href);
        b.id = 'mh-admin-link';
        nav.insertBefore(b, panel);
      }
    } catch (error) { console.warn('Role lookup failed', error); }
  });
} catch { account.title = 'تعذر الاتصال بخدمة الحسابات'; }})();

/* Keep positional keys for existing headings. Home cards have explicit keys. */
const textCacheKey='mh-public-site-texts-v1';
try {
 const page = location.pathname.split('/').pop() || 'index.html';
 const headings = [...document.querySelectorAll('h1,h2,.hero p,.menu-card strong,.menu-card span')]
  .filter(node => !node.closest('#mh-shared-nav,#mh-brand-header,#daily-editor,#question-editor,#users,#content')
   && !node.dataset.textKey && node.children.length === 0 && node.textContent.trim());
 const fields = headings.map((node, index) => ({node, key: page + ':' + index}));
 const cardFields = isHome
  ? [...document.querySelectorAll('#home .home-card strong[data-text-key]')]
   .map(node => ({node, key: node.dataset.textKey}))
  : [];
 const explicit = [...document.querySelectorAll('[data-text-key]')]
  .filter(node => !cardFields.some(field => field.node === node))
  .map(node => ({node, key: node.dataset.textKey, label: node.dataset.editorLabel}));
 fields.push(...cardFields, ...explicit);
 // Game message templates are registered before this module runs.
 for(const [id, defaultText] of Object.entries(window.mhGameTextDefaults||{})){
  const node=document.createElement('span');
  node.textContent=defaultText;
  fields.push({node,key:page+':message:'+id});
 }

 // Additional fixed labels: never capture changing scores, user information or quiz answers.
 if(page==='runner.html'&&!new URLSearchParams(location.search).has('safe')){try{await import('../runner/shop.js')}catch(e){console.warn(e)}}
 for(const [id, defaultText] of Object.entries(window.mhPageTextDefaults||{})){const node=document.createElement('span');node.textContent=defaultText;fields.push({node,key:page+':dynamic:'+id});}
 const fixedSelectors='main button,main summary,main .note,main .stat small,main .top strong,main label,main h3,main h4,main legend,main [data-static-text]';
 const additional=[...document.querySelectorAll(fixedSelectors)].filter(node=>
  !node.dataset.textKey && !node.id && !node.closest('#mh-shared-nav,#mh-brand-header,#daily-editor,#question-editor,#users,#content,#choices,#question,#message,#stats,#offers,#messages,#phrases,#editor,#rankEditor,#playerCard,dialog') &&
  node.children.length===0 && /[\u0600-\u06ff]/.test(node.textContent) && !fields.some(f=>f.node===node));
 const occurrences=new Map();
 for(const node of additional){
  const base=node.tagName+':'+node.textContent.trim();
  const n=(occurrences.get(base)||0)+1;occurrences.set(base,n);
  fields.push({node,key:page+':fixed:'+base+':'+n});
 }

 // Capture additional static UI text without replacing controls or dynamic values.
 const excluded='#mh-shared-nav,#mh-brand-header,#daily-editor,#question-editor,#users,#content,#choices,#question,#message,#stats,#offers,#messages,#phrases,#editor,#rankEditor,#playerCard,#tasks,#personalTasks,#mhOrder,dialog,script,style,template';
 const staticNodes=[...document.querySelectorAll('h1,h2,h3,h4,h5,h6,p,summary,legend,label,button,a,option,th,small,caption,dt,figcaption,[data-static-text]')];
 const seenStatic=new Map();
 for(const host of staticNodes){
  if(host.closest(excluded)||host.closest('[data-text-key]')||fields.some(f=>f.node===host||f.node.contains?.(host)))continue;
  // Only original literal text nodes; never replace descendants or user data.
  for(const child of [...host.childNodes]){
   if(child.nodeType!==3||!/[\u0600-\u06ff]/.test(child.nodeValue||''))continue;
   const raw=child.nodeValue.trim();if(!raw||raw.length>500)continue;
   const base=host.tagName+':'+(host.id||raw);
   const n=(seenStatic.get(base)||0)+1;seenStatic.set(base,n);
   const proxy=document.createElement('span');proxy.textContent=raw;
   const leading=child.nodeValue.match(/^\s*/)[0],trailing=child.nodeValue.match(/\s*$/)[0];
   fields.push({node:proxy,key:page+':ui:'+base+':'+n,apply:value=>{if(child.parentNode===host)child.nodeValue=leading+value+trailing}});
  }
 }
 for(const host of document.querySelectorAll('input[placeholder],textarea[placeholder]')){
  if(host.closest(excluded))continue;
  const raw=host.getAttribute('placeholder');if(!/[\u0600-\u06ff]/.test(raw||''))continue;
  const proxy=document.createElement('span');proxy.textContent=raw;
  fields.push({node:proxy,key:page+':placeholder:'+(host.id||raw),apply:value=>host.setAttribute('placeholder',value)});
 }
 for(const host of document.querySelectorAll('[aria-label],[title]')){
  if(host.closest(excluded))continue;
  for(const attr of ['aria-label','title']){
   const raw=host.getAttribute(attr);if(!raw||raw.length>500||!/[\u0600-\u06ff]/.test(raw))continue;
   const base=attr+':'+host.tagName+':'+(host.id||raw);
   const n=(seenStatic.get(base)||0)+1;seenStatic.set(base,n);
   const proxy=document.createElement('span');proxy.textContent=raw;
   fields.push({node:proxy,key:page+':attribute:'+base+':'+n,apply:value=>host.setAttribute(attr,value)});
  }
 }
 for (const field of fields) field.defaultText = field.node.textContent;

 function applyTexts(values) {
  window.mhGameTextValues=values;
  for (const {node, key, defaultText, apply} of fields) {
   const next = typeof values[key] === 'string' ? values[key] : defaultText;
   if(node.textContent !== next) node.textContent = next;
   if(apply)apply(next);
  }
 }
 let cachedTexts;
 try { cachedTexts=JSON.parse(localStorage.getItem(textCacheKey)||'null'); } catch {}
 if(cachedTexts && typeof cachedTexts==='object' && !Array.isArray(cachedTexts)) applyTexts(cachedTexts);
 // Card images are stored individually, keeping the text document small.
 const imageCardSelector = isHome || page==='games.html' ? '#home .game' : '[data-editable-card]';
 const imageCards = [...document.querySelectorAll(imageCardSelector)].map(card=>{
  const title=card.querySelector('strong[data-text-key]');
  const art=card.querySelector('.runner-art,.icon');
  if(!title||!art)return null;
  const key='card-image-'+title.dataset.textKey.replace(/[^a-zA-Z0-9_-]/g,'-');
  const img=document.createElement('img');
  img.alt='';img.hidden=true;
  img.style.cssText='display:none;width:min(100%,130px);height:110px;object-fit:contain;flex-shrink:0';
  if(card.classList.contains('runner-feature'))img.style.cssText='display:none;width:min(100%,440px);height:auto;max-height:290px;object-fit:contain';
  card.insertBefore(img,art);
  const cacheKey='mh-card-art-v1:'+key;
  const item={title,art,img,key,cacheKey,current:null,ready:false};
  item.apply=value=>{
   item.current=typeof value==='string'&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(value)?value:null;
   if(item.current){img.src=item.current;img.hidden=false;img.style.display='block';art.hidden=true;art.style.setProperty('display','none','important');}
   else{img.hidden=true;img.style.display='none';img.removeAttribute('src');art.hidden=false;art.style.removeProperty('display');}
  };
  let cached;
  try {const raw=localStorage.getItem(cacheKey);if(raw!==null)cached=JSON.parse(raw);} catch {}
  if(cached!==undefined){item.apply(cached);item.ready=true;}
  else if (!card.hasAttribute('data-editable-card')) {art.style.visibility='hidden';}
  item.resolve=value=>{
   item.apply(value);
   art.style.removeProperty('visibility');
   item.ready=true;
   try{localStorage.setItem(cacheKey,JSON.stringify(item.current));}catch{}
  };
  return item;
 }).filter(Boolean);
 
 const {auth, authApi, data, db} = await connect();
 for(const item of imageCards){
  item.ref=data.doc(db,'siteContent',item.key);
  const fallback=setTimeout(()=>{if(!item.ready){item.art.style.removeProperty('visibility');}},4500);
  data.onSnapshot(item.ref,{includeMetadataChanges:true},snapshot=>{
   if(snapshot.metadata.fromCache&&!snapshot.exists())return;
   clearTimeout(fallback);item.resolve(snapshot.data()?.value);
  },error=>{clearTimeout(fallback);item.art.style.removeProperty('visibility');console.warn('Card image loading failed',error);});
 }
 const adRef=data.doc(db,'siteContent','runner-ad-board');
 const adPage=['runner.html','runner-online.html'].includes(page);
 if(adPage)data.onSnapshot(adRef,s=>{window.mhRunnerAd=s.data()?.value||null;},()=>{});
 const roadRef=data.doc(db,'siteContent','runner-road-boards');
 if(adPage)data.onSnapshot(roadRef,s=>{window.mhRunnerRoad=s.data()?.value||null;},()=>{});
 function openAdEditor(road=false){
 const target=road?roadRef:adRef;
 const d=document.createElement('dialog');d.dir='rtl';d.style.cssText='width:min(92vw,600px);max-height:85vh;overflow:auto;border:1px solid #e6ad65;border-radius:15px';
 const original={line1:'Put you add here',line2:'+1 514 446 5664',image:null,enabled:true};
 const current=road?window.mhRunnerRoad:window.mhRunnerAd;const defaults=()=>road?fields.filter(f=>f.label).map(f=>({line1:f.node.textContent,line2:'',image:null,enabled:true})): [{...original,...current}];let list=Array.isArray(current?.ads)?current.ads.map(x=>({...x})):defaults();
 const rows=document.createElement('div'),status=document.createElement('p');let busy=0;
 const sequence=document.createElement('textarea');sequence.placeholder='١ ١ ١ ٢ ٢ ٢ ٢ ٣ ١ ١';sequence.value=Array.isArray(current?.sequence)?current.sequence.join(' '):'';sequence.rows=3;sequence.dir='ltr';sequence.style.cssText='width:100%;box-sizing:border-box;font-size:18px';
 const mode=document.createElement('select');mode.style.cssText='width:100%;font-size:18px;padding:8px';for(const [value,label] of [['auto','ترتيب تلقائي'],['manual','ترتيب يدوي']]){const o=document.createElement('option');o.value=value;o.textContent=label;mode.append(o)}mode.value=sequence.value?'manual':'auto';
 const sequenceLabel=document.createElement('div');sequenceLabel.textContent='اكتب أرقام اللافتات بالترتيب المطلوب، مفصولة بمسافات. يتكرر التسلسل طوال اللعب.';sequenceLabel.append(sequence);
 const top=document.createElement('section');top.style.cssText='padding:12px;background:#fff1d5;border-radius:10px;display:grid;gap:8px';const heading=document.createElement('strong');heading.textContent='طريقة ترتيب الظهور';top.append(heading,mode,sequenceLabel);
 function refreshMode(){sequenceLabel.hidden=mode.value!=='manual';rows.querySelectorAll('[data-ad-weight]').forEach(x=>x.hidden=mode.value==='manual');}mode.onchange=refreshMode;
 function parseOrder(){return sequence.value.trim().replace(/[٠-٩۰-۹]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.includes(d)?'٠١٢٣٤٥٦٧٨٩'.indexOf(d):'۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).split(/[،,\\s]+/).filter(Boolean).map(Number)}
 function draw(){rows.replaceChildren();list.forEach((item,i)=>{
 const row=document.createElement('section');row.style.cssText='display:grid;gap:8px;padding:12px 0;border-bottom:1px solid #ddd';
 const title=document.createElement('strong');title.textContent='إعلان '+(i+1);
 const a=document.createElement('input'),b=document.createElement('input'),f=document.createElement('input'),img=document.createElement('img'),enabled=document.createElement('label'),check=document.createElement('input');
 a.value=item.line1||'';b.value=item.line2||'';a.maxLength=b.maxLength=100;a.placeholder='السطر الأول';b.placeholder='السطر الثاني';a.oninput=()=>item.line1=a.value;b.oninput=()=>item.line2=b.value;
 const weight=document.createElement('input');weight.type='number';weight.min=1;weight.max=100;weight.value=item.weight||1;weight.oninput=()=>item.weight=Math.max(1,Math.min(100,Math.floor(Number(weight.value)||1)));const weightLabel=document.createElement('label');weightLabel.textContent='عدد مرات الظهور في كل دورة';weightLabel.append(weight);weightLabel.dataset.adWeight='1';weightLabel.hidden=mode.value==='manual';
 check.type='checkbox';check.checked=item.enabled!==false;check.onchange=()=>item.enabled=check.checked;enabled.append(check,' تفعيل الإعلان');
 f.type='file';f.accept='image/png,image/jpeg,image/webp';img.style.cssText='width:100%;max-height:110px;object-fit:contain';img.hidden=!item.image;if(item.image)img.src=item.image;
 f.onchange=async()=>{if(!f.files.length)return;busy++;try{const value=await prepareCardImage(f.files[0]);const source=new Image();source.src=value;await source.decode();const cv=document.createElement('canvas');const k=Math.min(1,800/source.width,200/source.height);cv.width=Math.max(1,Math.round(source.width*k));cv.height=Math.max(1,Math.round(source.height*k));cv.getContext('2d').drawImage(source,0,0,cv.width,cv.height);item.image=cv.toDataURL('image/webp',.75);img.src=item.image;img.hidden=false}catch(e){status.textContent=e.message}finally{busy--}};
 const move=step=>{const j=i+step;if(j<0||j>=list.length)return;[list[i],list[j]]=[list[j],list[i]];draw()};
 row.append(title,a,b,enabled,weightLabel,f,img,button('استخدام النص',()=>{item.image=null;img.hidden=true;f.value=''}),button('↑',()=>move(-1)),button('↓',()=>move(1)),button('حذف',()=>{if(confirm('حذف الإعلان؟')){list.splice(i,1);draw()}}));rows.append(row);
 })}
 const save=button('حفظ الإعلانات',async()=>{if(busy)return;const order=mode.value==='manual'?parseOrder():[];if(mode.value==='manual'&&!order.length){status.textContent='أدخل ترتيب الظهور اليدوي';top.scrollIntoView();return}if(order.length>1000||order.some(x=>!Number.isInteger(x)||x<1||x>list.length)){status.textContent='تحقق من أرقام ترتيب الإعلانات';return}const value={ads:list,sequence:order};if(JSON.stringify(value).length>900000){status.textContent='حجم الصور كبير؛ قلل حجمها أو عددها';return}save.disabled=true;try{await data.setDoc(target,{value});if(road)window.mhRunnerRoad=value;else window.mhRunnerAd=value;d.close()}catch(e){status.textContent='تعذر الحفظ';save.disabled=false}});
 d.append(top,rows,button('إضافة إعلان',()=>{list.push({line1:'',line2:'',image:null,enabled:true});draw()}),button('استعادة الأصل',()=>{list=road?defaults():[{...original}];sequence.value='';mode.value='auto';refreshMode();draw()}),save,button('إلغاء',()=>d.close()),status);draw();refreshMode();document.body.append(d);d.onclose=()=>d.remove();d.showModal();
 }
 const ref = data.doc(db, 'siteContent', 'texts');
 function showTexts(snapshot) {
  const values = snapshot.data()?.value || {};
  applyTexts(values);
  if(!snapshot.metadata?.fromCache) {
   try { localStorage.setItem(textCacheKey,JSON.stringify(values)); } catch {}
  }
 }

 if (fields.length) {
  data.onSnapshot(ref, {includeMetadataChanges:true}, snapshot=>{
   if(snapshot.metadata.fromCache && !snapshot.exists() && cachedTexts)return;
   showTexts(snapshot);
  }, error => console.warn('Text loading failed', error));
 }


 async function prepareCardImage(file){
  if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('اختر صورة PNG أو JPG أو WebP لا تتجاوز ٢٠ ميغابايت.');
  const url=URL.createObjectURL(file);
  try{
   const source=new Image();source.src=url;await source.decode();
   const canvas=document.createElement('canvas');const ctx=canvas.getContext('2d');
   for(const size of [900,720,560,420,320]){
    const scale=Math.min(1,size/Math.max(source.naturalWidth,source.naturalHeight));
    canvas.width=Math.max(1,Math.round(source.naturalWidth*scale));canvas.height=Math.max(1,Math.round(source.naturalHeight*scale));
    ctx.drawImage(source,0,0,canvas.width,canvas.height);
    const value=canvas.toDataURL('image/webp',.87);
    if(value.length<850000)return value;
   }
   throw Error('تعذّر ضغط الصورة إلى الحجم المناسب.');
  }finally{URL.revokeObjectURL(url);}
 }
 function openCardEditor(){
  const dialog=document.createElement('dialog');dialog.dir='rtl';dialog.style.cssText='width:min(90vw,680px);max-height:85vh;overflow:auto;border:1px solid #e6ad65;border-radius:16px;padding:18px';
  const heading=document.createElement('h2');heading.textContent='تحرير البطاقات';dialog.append(heading);
  const note=document.createElement('p');note.textContent='اختر صورة لكل بطاقة واحفظها بصورة مستقلة. تدعم الصور الشفافة.';dialog.append(note);
  for(const item of imageCards){
   const row=document.createElement('section');row.style.cssText='border-bottom:1px solid #ddd;padding:14px 0;display:grid;gap:8px';
   const label=document.createElement('strong');label.textContent=item.title.textContent;
   const preview=document.createElement('img');preview.alt='معاينة الصورة';preview.style.cssText='max-width:100%;max-height:150px;object-fit:contain;margin:auto';
   const original=item.art.querySelector('img');const initial=item.current||original?.getAttribute('src');if(initial)preview.src=initial;else preview.hidden=true;
   const file=document.createElement('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';
   const status=document.createElement('p');status.setAttribute('role','status');status.style.margin='0';
   let pending=null,version=0;
   const save=button('حفظ الصورة',async()=>{if(!pending)return;save.disabled=file.disabled=reset.disabled=true;try{await data.setDoc(item.ref,{value:pending});item.resolve(pending);pending=null;status.textContent='حُفظت الصورة.';}catch(error){status.textContent='تعذّر الحفظ. تحقق من الصلاحيات والاتصال.';}finally{file.disabled=reset.disabled=false;save.disabled=!pending;}});
   const reset=button('استعادة الصورة الأصلية',async()=>{if(!confirm('استعادة الصورة الأصلية؟'))return;++version;pending=null;save.disabled=file.disabled=reset.disabled=true;try{await data.deleteDoc(item.ref);item.resolve(null);file.value='';if(original?.getAttribute('src')){preview.src=original.src;preview.hidden=false;}else{preview.removeAttribute('src');preview.hidden=true;}status.textContent='استُعيدت الصورة الأصلية.';}catch{status.textContent='تعذّرت الاستعادة.';}finally{file.disabled=reset.disabled=false;}});
   save.disabled=true;
   file.onchange=async()=>{const token=++version;pending=null;save.disabled=true;if(!file.files.length)return;status.textContent='جارٍ تجهيز الصورة…';try{const value=await prepareCardImage(file.files[0]);if(token!==version)return;pending=value;preview.src=value;preview.hidden=false;save.disabled=false;status.textContent='الصورة جاهزة للحفظ.';}catch(error){if(token===version)status.textContent=error.message;}};
const ai=button('إزالة الخلفية بـ AI',()=>{}),undo=button('تراجع عن إزالة الخلفية',()=>{});
   ai.type=undo.type='button';ai.textContent='إزالة الخلفية بـ AI';undo.textContent='تراجع عن إزالة الخلفية';undo.hidden=true;
   let beforeAI=null;
   file.addEventListener('change',()=>{beforeAI=null;undo.hidden=true;});
   ai.onclick=async()=>{
    if(!pending){status.textContent='اختر صورة أولًا قبل إزالة الخلفية.';return;}
    const source=pending;const token=++version;ai.disabled=save.disabled=file.disabled=undo.disabled=true;reset.disabled=true;
    try{
     const {removeImageBackground}=await import('./background-removal.js');
     const result=await removeImageBackground(source,t=>{status.textContent=t;});
     if(token!==version)return;
     beforeAI=source;pending=result;preview.src=result;preview.hidden=false;undo.hidden=false;
     status.textContent='أُزيلت الخلفية. عاين النتيجة ثم احفظ الصورة.';
    }catch(e){status.textContent='تعذّرت إزالة الخلفية. تحقق من الاتصال وحاول مجددًا.';console.warn(e);}
    finally{ai.disabled=file.disabled=undo.disabled=false;reset.disabled=false;save.disabled=!pending;}
   };
   undo.onclick=()=>{if(!beforeAI||!pending)return;pending=beforeAI;preview.src=pending;beforeAI=null;undo.hidden=true;save.disabled=false;status.textContent='استُعيدت الصورة قبل المعالجة.';};
      row.append(label,preview,file,ai,undo,save,reset,status);dialog.append(row);
  }
  dialog.append(button('إغلاق',()=>dialog.close()));document.body.append(dialog);activeDialog=dialog;dialog.onclose=()=>{dialog.remove();if(activeDialog===dialog)activeDialog=undefined;};dialog.showModal();
 }
 let controls = [];
 let activeDialog;
 let authChange = 0;

 function openTextEditor(selection) {
  const dialog = document.createElement('dialog');
  dialog.dir = 'rtl';
  dialog.style.cssText = 'width:min(85vw,520px);border:1px solid #e6ad65;border-radius:12px';
  const form = document.createElement('form');
  const search=document.createElement('input');search.type='search';search.placeholder='ابحث عن نص';search.style.cssText='width:100%;padding:10px;box-sizing:border-box;margin-bottom:12px';form.append(search);
  const entries = selection.map(({node, key, label: fieldLabel}) => {
   const label = document.createElement('label');
   label.textContent = fieldLabel || node.textContent;
   const input = document.createElement('textarea');
   input.value = node.textContent;
   input.required = !fieldLabel;
   if (fieldLabel) input.maxLength = 110;
   else input.maxLength = 500;
   input.style.cssText = 'display:block;width:100%;box-sizing:border-box;margin:8px 0';
   input.oninput = () => input.setCustomValidity('');
   label.append(input);
   form.append(label);
   return {key, node, input, label, original: input.value};
  });
  search.oninput=()=>{const q=search.value.trim();for(const e of entries)e.label.hidden=!!q&&!e.input.value.includes(q)&&!e.label.textContent.includes(q)};
  const save = button('حفظ', () => {});
  save.type = 'submit';
  const cancel = button('إلغاء', () => dialog.close());
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  form.append(save, cancel, status);
  form.onsubmit = async event => {
   event.preventDefault();
   const blank = entries.find(({input}) => input.required && !input.value.trim());
   if (blank) {
    blank.input.setCustomValidity('أدخل نصًا قبل الحفظ');
    blank.input.reportValidity();
    return;
   }
   const changed = entries.filter(({input, original}) => input.value.trim() !== original);
   if (!changed.length) {
    dialog.close();
    return;
   }
   const updates = Object.fromEntries(changed.map(({key, input}) => [key, input.value.trim()]));
   save.disabled = true;
   status.textContent = 'جارٍ الحفظ…';
   try {
    await data.runTransaction(db, async transaction => {
     const previous = (await transaction.get(ref)).data()?.value || {};
     transaction.set(ref, {value: {...previous, ...updates}}, {merge: true});
    });
    window.mhGameTextValues={...(window.mhGameTextValues||{}),...updates};
    if (!isHome) {
     for (const {key, node, apply} of fields) if (Object.hasOwn(updates, key)) {node.textContent = updates[key];if(apply)apply(updates[key]);}
    }
    dialog.close();
   } catch (error) {
    console.warn('Text saving failed', error);
    status.textContent = 'تعذّر الحفظ. حاول مرة أخرى.';
    save.disabled = false;
   }
  };
  dialog.append(form);
  document.body.append(dialog);
  activeDialog = dialog;
  dialog.onclose = () => {
   dialog.remove();
   if (activeDialog === dialog) activeDialog = undefined;
  };
  dialog.showModal();
 }

 authApi.onAuthStateChanged(auth, async user => {
  const change = ++authChange;
  controls.forEach(control => control.remove());
  controls = [];
  activeDialog?.close();
  if (!user?.emailVerified || page === 'admin.html' || page === 'login.html' || !fields.length) return;

  try {
   const role = user.email === 'quraaty@gmail.com' ? 'admin'
    : (await data.getDoc(data.doc(db, 'roles', user.uid))).data()?.role;
   if (change !== authChange || !['admin', 'editor'].includes(role)) return;

   const editable = [...new Map(fields.filter(field=>!field.label).map(field => [field.key, field])).values()];
   const signs = fields.filter(field=>field.label);
   if (signs.length) {
    const signEditor = button('تحرير لافتات الطريق', () => openAdEditor(true));
    nav.insertBefore(signEditor,panel);
    controls.push(signEditor);
   }
   const editor = button('تحرير النصوص',
     () => openTextEditor(editable));
   editor.id = 'mh-text-editor';
   nav.insertBefore(editor, panel);
   controls.push(editor);
   if(adPage){const ad=button('تحرير اللافتة الإعلانية',()=>openAdEditor(false));nav.insertBefore(ad,panel);controls.push(ad);}
   if(page==='adventure-preview.html'&&role==='admin'){const config=button('إعدادات مغامرات',async()=>{const {openSettings}=await import('../adventure/settings.js');await openSettings();});nav.insertBefore(config,panel);controls.push(config);}
   if(page==='runner.html'){const garageImages=button('تحرير صور الكاراج',async()=>{try{const {openShop}=await import('../runner/shop.js');await openShop('mohammad',null,true)}catch(e){alert('تعذر فتح محرر صور الكاراج')}});nav.insertBefore(garageImages,panel);controls.push(garageImages);}
   if(imageCards.length){const cardsEditor=button('تحرير البطاقات',openCardEditor);nav.insertBefore(cardsEditor,panel);controls.push(cardsEditor);}

   for (const field of cardFields) {
    const card = field.node.closest('.home-card');
    const pencil = document.createElement('button');
    pencil.type = 'button';
    pencil.className = 'home-card-edit';
    pencil.textContent = '✎';
    pencil.setAttribute('aria-label', 'تحرير عنوان بطاقة ' + field.defaultText);
    pencil.onclick = () => openTextEditor([field]);
    card.append(pencil);
    controls.push(pencil);
   }
  } catch (error) {
   console.warn('Text editor role lookup failed', error);
  }
 });
} catch (error) {
 console.warn('Text editor initialization failed', error);
}
