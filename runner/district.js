import {openRoadSign, overTunnel, roadSignOpacity, roadsideClear} from './track.js';

const buildings = [
  ['modest', 2.35, 5.5, 0xc5aa87, 0x8a6657],
  ['tower', 14.2, 8.4, 0x9fc3ca, 0x496b82],
  ['villa', 3.7, 8.8, 0xf5dfb1, 0xb97859],
  ['mosque', 3.4, 8.7, 0xe8d7b6, 0x277d5d],
  ['school', 3.9, 10, 0xecc686, 0x455f84],
  ['small', 2.95, 6.9, 0xeac5a2, 0x8c6d68],
  ['restaurant', 3, 7.7, 0xe9a174, 0x9d4752],
  ['palace', 5.1, 12, 0xf5dcb4, 0xbc8a57],
  ['hospital', 5.7, 10.7, 0xe7eee7, 0x349077],
  ['mosque', 3.2, 9.6, 0xceac8e, 0x528baf],
  ['cemetery', .66, 12.8, 0xcfc1a6, 0x8e9a8f],
  ['modest', 2.1, 4.9, 0xc4ae9a, 0x877767],
  ['mosque', 4.55, 10.3, 0xead0aa, 0xb06c4c],
  ['tower', 10.2, 8.3, 0xc7d7ce, 0x5e848b],
  ['villa', 4.2, 9.3, 0xf4e5ca, 0x828863]
];

export const districtCount = buildings.length;

export function districtModel(index) {
  const [kind,height,length,wall,trim] = buildings[((index%buildings.length)+buildings.length)%buildings.length];
  const shapes = [];
  const add = (type,color,x,y,z,w,h,d) => shapes.push({type,color,x,y,z,w,h,d});
  const box = (...args)=>add('box',...args);
  const label = (text,x,y,z,w,h)=>shapes.push({type:'label',text,x,y,z,w,h});
  const window = (y,z,w)=>box(0x64848d,7.66,y,z,.11,.66,w);
  if(kind==='cemetery') {
    box(0x87916e,10,.04,0,5.2,.09,length);
    box(wall,7.3,.36,0,.2,.7,length);
    for(const z of [-4.1,-1.8,1.1,4.4]) {
      for(const x of [8.5,10.2,11.9]) {
        box(0xa7a18d,x,.13,z,.9,.25,1.35);
        add('dome',0xc7bba7,x,.38,z-.45,.51,.39,.25);
      }
    }
    return shapes;
  }

  box(wall,10.12,height/2,0,4.9,height,length);
  box(trim,10.12,height,0,5.08,.19,length+.3);
  if(kind==='mosque') {
    const size=index%3===0?2.1:1.65;
    add('dome',trim,10.1,height+.57,-.4,2.53,size,2.66);
    box(trim,10.1,height+size+.58,-.4,.08,.39,.08);
    label('☾',10.1,height+size+1.12,-.36,.77,.85);
    for(const z of (height>4 ? [-length*.41,length*.41]:[index%2?length*.42:-length*.42])) {
      add('column',wall,8,height*.84,z,.43,height*1.68,.43);
      add('column',trim,8,height*1.59,z,.63,.21,.63);
      add('spire',trim,8,height*1.82,z,.42,height*.43,.42);
    }
    for(const z of [-2.7,0,2.7]) {
      box(trim,7.63,1.15,z,.12,1.85,.78);
      add('dome',trim,7.63,2.08,z,.14,.44,.4);
    }
    return shapes;
  }
  if(kind==='small'||kind==='villa'||kind==='modest') {
    add('roof',trim,10.13,height+.49,0,2.7,kind==='villa'?1.24:.83,length*.54);
    for(const z of (kind==='modest'?[1.4]:[-2.3,1.4]))window(1.48,z,.88);
    if(kind==='villa') {
      box(0xc8a278,8.1,.19,length/2+.7,2.2,.38,1.65);
      box(wall,9.05,1.2,length/2+.35,.22,2.4,.22);
      box(wall,7.35,1.2,length/2+.35,.22,2.4,.22);
    }
    return shapes;
  }
  if(kind==='palace') {
    for(const z of [-length*.43,0,length*.43]) {
      box(trim,8.35,height*.53,z,1.17,height*1.07,1.15);
      add('dome',trim,8.35,height*1.07,z,.82,.7,.82);
    }
  }
  for(const z of [-length*.34,-length*.11,length*.12,length*.35]) {
    for(let y=1.63;y<height-.32;y+=1.17)window(y,z,kind==='tower'?1.16:.74);
  }
  if(kind==='school'||kind==='restaurant'||kind==='hospital') {
    box(trim,9.18,1.35,length/2+.06,1.16,2.7,.16);
    if(kind==='restaurant') {
      for(let i=0;i<8;i++)box(i%2?trim:0xffe7bf,7.65+i*.48,2.32,length/2+.58,.49,.19,1.25);
    }
    if(kind==='restaurant') label('مطعم',9.65,height-.54,length/2+.14,3,1);
    if(kind==='hospital') label('☾',11.75,height-1.48,length/2+.16,1.15,1.25);
  }
  return shapes;
}

export const roadsideBoard = {offset:7.0, width:6.2, height:2.98, centerY:4.65};
export const advertisingBoard = {width:13.2, height:3.3, centerY:12.5};

export function advertisingHeight() { return advertisingBoard.centerY; }

// Suppress advertising during flight and around flight pickups / launch ramps.
export function advertisingAllowed(run, at) {
  if(run.players.some(p=>!p.out&&(p.glide||p.flight>0)))return false;
  if(!roadsideClear(at,run.challengeConfig))return false;
  return !run.objects.some(o=>((o.kind==='flight'&&!o.taken)||o.kind==='launcher')&&at>=o.distance-35&&at<=o.distance+180);
}

function districtGap(distance) {
  const nextGap = at=>1+Math.ceil((at-1)/24)*24;
  const candidate = nextGap(distance);
  return overTunnel(candidate) ? nextGap(openRoadSign(candidate)) : candidate;
}

let lastRoadConfig,roadCycle=[];
function customRoadCycle(){const v=window.mhRunnerRoad;if(!Array.isArray(v?.ads))return null;if(v===lastRoadConfig)return roadCycle;lastRoadConfig=v;const a=v.ads.filter(x=>x.enabled!==false);roadCycle=(v.sequence||[]).map(n=>v.ads[n-1]).filter(x=>x&&x.enabled!==false);if(!roadCycle.length&&a.length){const w=a.map(x=>Math.max(1,Math.min(100,Math.floor(Number(x.weight)||1)))),s=w.map(()=>0),total=w.reduce((a,b)=>a+b,0);for(let j=0;j<total;j++){for(let i=0;i<w.length;i++)s[i]+=w[i];const k=s.indexOf(Math.max(...s));roadCycle.push(a[k]);s[k]-=total;}}return roadCycle;}
export function roadsidePhrases(distance, phrases) {
  const custom=customRoadCycle();if(custom){phrases=custom;}
  if (!phrases?.length || overTunnel(distance)) return [];
  const spacing = 296;
  const first = Math.max(0,Math.floor((distance-32)/spacing));
  return [first,first+1].map(index=>({
    at:index%2 ? openRoadSign(51+index*spacing) : districtGap(51+index*spacing),
    x:roadsideBoard.offset*(index%2?-1:1), text:custom?[phrases[index%phrases.length].line1,phrases[index%phrases.length].line2].filter(Boolean).join(' '):phrases[index%phrases.length], image:custom?phrases[index%phrases.length].image:null
  })).filter(sign=>roadSignOpacity(distance,sign.at)>0);
}

export function makeTextPanel(text, roadside = true) {
  const canvas = document.createElement('canvas');
  const width = 768;
  const height = roadside?370:256;
  const scale = roadside?2:1;
  canvas.width = width*scale;
  canvas.height = height*scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale,scale);
  const background = ctx.createLinearGradient(0,0,0,height);
  background.addColorStop(0,roadside?'#173f48':'#255a5d');
  background.addColorStop(1,roadside?'#0c272f':'#173c3e');
  ctx.fillStyle = background;
  ctx.fillRect(0,0,width,height);
  ctx.strokeStyle = '#e8c889';
  ctx.lineWidth = 10;
  ctx.strokeRect(9,9,width-18,height-18);
  ctx.strokeStyle = '#a77c48';
  ctx.lineWidth = 2;
  ctx.strokeRect(19,19,width-38,height-38);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  const words = text.trim().split(/\s+/);
  let lines = [];
  let size = text.length<9&&!roadside ? 155 : 116;
  for (;size>=29;size-=4) {
    ctx.font = '700 '+size+'px '+(roadside?'Tahoma, Arial, sans-serif':'Tahoma, Arial, sans-serif');
    lines = [''];
    for (const word of words) {
      const last = lines.length-1;
      const joined = lines[last] ? lines[last]+' '+word : word;
      if (lines[last] && ctx.measureText(joined).width>683) lines.push(word);
      else lines[last] = joined;
    }
    if (lines.length*size*1.2 <= height-48) break;
  }
  ctx.fillStyle = '#fffdf3';
  if (roadside) {ctx.shadowColor='#071b22';ctx.shadowBlur=2;ctx.shadowOffsetY=1;}
  const dy = size*1.2;
  lines.forEach((line,i)=>ctx.fillText(line,width/2,
    height/2+(i-(lines.length-1)/2)*dy,683));
  return canvas;
}
