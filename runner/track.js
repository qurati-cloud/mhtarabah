const stretch = 185;
const sections = [
  {kind:'bridge', style:'harbor', length:70, trim:'#36b0bf', wall:'#2c7385'},
  {kind:'tunnel', style:'arch', length:70, trim:'#ffc57a', wall:'#725c63'},
  {kind:'tunnel', style:'glass', length:62, trim:'#9bdcff', wall:'#426979'},
  {kind:'bridge', style:'canyon', length:84, trim:'#ffa570', wall:'#a96453'},
  {kind:'tunnel', style:'metro', length:81, trim:'#a8f4a7', wall:'#415665'}
];

function feature(index) {
  return {...sections[index % sections.length], start:70 + index * stretch};
}

export function trackFeatures(distance) {
  const i = Math.max(0, Math.floor((distance - 70) / stretch));
  return [feature(i), feature(i + 1)];
}

export function overTunnel(distance) {
  return trackFeatures(distance).some(({kind,start,length}) =>
    kind === 'tunnel' && distance >= start && distance < start + length);
}

export function roadsideClear(at,config){return !trackFeatures(at-35).some(({start,length})=>at>=start-35&&at<=start+length+35)&&!forkClearance(at,config);}
export function roadSignOpacity(distance, at) {
  const ahead = at-distance;
  const camera = distance-12;
  const ramp = value => {
    const t = Math.max(0,Math.min(1,value));
    return t*t*(3-2*t);
  };
  let opacity = Math.min(ramp((180-ahead)/25),ramp((ahead-7)/9));
  for(const {kind,start,length} of trackFeatures(camera-24)) {
    if(kind!=='tunnel' || at<start) continue;
    const end = start+length;
    const clearance = Math.max(start-camera,camera-end,0);
    opacity = Math.min(opacity,ramp(clearance/24));
  }
  return opacity;
}

export function openRoadSign(distance) {
  const tunnel = trackFeatures(distance).find(({kind,start,length}) =>
    kind === 'tunnel' && distance >= start && distance < start + length);
  return tunnel ? tunnel.start+tunnel.length+8 : distance;
}

export const adLines = ['Put you add here', '+1 514 446 5664'];
// Two fixed safe slots per 925-unit terrain cycle, outside tunnel approaches.
const adPeriod=stretch*sections.length;
const adSlots=[150,650];
export function adSignOpacity(distance,at){
 const ramp=v=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
 return Math.min(ramp((180-(at-distance))/25),ramp((at+10-distance)/5));
}
export const nextSigns=distance=>{
 const cycle=Math.max(0,Math.floor(distance/adPeriod));
 const positions=[];
 for(let n=Math.max(0,cycle-1);n<=cycle+1;n++)for(const slot of adSlots){
 const at=n*adPeriod+slot;if(adSignOpacity(distance,at)>0)positions.push(at);
 }
 return positions;
};

export function railwayScene(distance) {
  const spacing = 156;
  const station = 51 + Math.max(0,Math.floor((distance-91)/spacing)+1)*spacing;
  const delta = distance-station;
  return {
    station, train:station+(delta < -37 ? (delta+37)*.48 : Math.max(0,delta-21)*1.18),
    unloading:Math.max(0,Math.min(1,(delta+35)/29))
  };
}

let lastAdConfig,adCycle=[];
export function adForDistance(distance){
 const v=window.mhRunnerAd;if(!Array.isArray(v?.ads))return v;
 if(v!==lastAdConfig){lastAdConfig=v;const active=v.ads.filter(x=>x.enabled!==false);adCycle=[];
 if(Array.isArray(v.sequence)&&v.sequence.length)adCycle=v.sequence.map(n=>v.ads[n-1]).filter(x=>x&&x.enabled!==false);
 if(!adCycle.length){const weights=active.map(x=>Math.max(1,Math.min(100,Math.floor(Number(x.weight)||1))));const total=weights.reduce((a,b)=>a+b,0),scores=weights.map(()=>0);for(let j=0;j<total;j++){for(let i=0;i<weights.length;i++)scores[i]+=weights[i];let k=0;for(let i=1;i<scores.length;i++)if(scores[i]>scores[k])k=i;adCycle.push(active[k]);scores[k]-=total;}}
 }
 return adCycle.length?adCycle[(Math.max(0,Math.floor(distance/adPeriod))*adSlots.length+(distance%adPeriod>=adSlots[1]?1:0))%adCycle.length]:{line1:'',line2:'',image:null};
}

export function climateAt(distance){const n=Math.floor(Math.max(0,distance)/1800)%5;return [{ground:0xbd9d76,sky:0xa7d9df,weather:0},{ground:0x718c68,sky:0xa8cbbd,weather:1},{ground:0xc7a16b,sky:0xe5cba0,weather:0},{ground:0xc7d8df,sky:0xc2d5e2,weather:2},{ground:0x859b86,sky:0xadc9d5,weather:1}][n];}

// A deterministic side road: outer lane bends away and rejoins the main road.
export function forkPhase(distance,config){const period=Math.max(600,Math.min(5000,Number(config?.forkDistance)||1200));return ((distance%period)+period)%period-(period-500);}
export function forkOffset(distance,lane,config){if(lane!==1||config?.fork===false)return 0;const p=forkPhase(distance,config);if(p<0||p>360)return 0;const ramp=Math.min(1,p/110,(360-p)/110);return 6*ramp*ramp*(3-2*ramp);}
export function forkClearance(distance,config){if(config?.fork===false)return false;const p=forkPhase(distance,config);return p>=-65&&p<=425;}
export function roadX(distance,lane,config){return lane*2.85+forkOffset(distance,lane,config);}
