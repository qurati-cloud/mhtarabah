import {roadX, forkOffset, forkClearance, overTunnel, trackFeatures} from './track.js';
export const laneWidth = 2.85;
const gravity = 27;
const jumpSpeed = 14.6;
const slideSeconds = 0.78;
const kinds = ['car', 'bus', 'longBus', 'truck', 'bar', 'roadworks'];
export const obstacles = {
  roadworks: {height: .92, length: 1.4, halfWidth: 1.14},
  car: {height: 1.12, length: 2.8, halfWidth: 0.88},
  bus: {height: 2.15, length: 5.2, halfWidth: 0.98, roof: true},
  liftBridge: {height:1.25,length:8,halfWidth:1.12,roof:true},
  lowTunnel: {height:1.72,opening:1.04,length:3.2,halfWidth:1.15},
  roofBar: {height: 1.72, opening: 1.04, length: .5, halfWidth: 1.05},
  pit: {height: .65, length: 2.8, halfWidth: 1.15},
  launcher: {height: 1.15, length: 14, halfWidth: 1.05, roof: true},
  truck: {height: 2.35, length: 34.5, halfWidth: 1.05, roof: true},
  longBus: {height: 2.35, length: 11.5, halfWidth: 0.98, roof: true},
  bar: {height: 1.72, opening: 1.04, length: 0.5, halfWidth: 1.15}
};

export const powerDuration = 10;
export const flightHeight = 9;
export const powerups = {
  flight: {color: 0x5bdaef, symbol: '✈'},
  magnet: {color: 0xf57183, symbol: '🧲'},
  shield: {color: 0x84e8af, symbol: '⬡'},
  golden: {color: 0xbc75ff, symbol: '★'},
  shoes: {color: 0xbfa5fa, symbol: '↑↑'}
};
const powerKinds = Object.keys(powerups);
export function attractedPlayer(run, star) {
  if (star.kind !== 'star' || star.taken) return null;
  return run.players.find((player, index) => !player.out && player.magnet > 0 &&
    !(star.taken & (1 << index)) &&
    Math.abs(star.distance - run.distance) < 11 &&
    Math.abs(star.y - (player.y + 1)) < 3.8);
}
export const runningSpeed = (time,config=globalThis.mhRunnerSpeed) => {const max=Math.max(3,Math.min(7,Number(config?.max)||6)),seconds=Math.max(60,Math.min(600,Number(config?.seconds)||300));const t=Math.max(0,Math.min(1,time/seconds));return 12*(1+(max-1)*(1-Math.pow(1-t,2)));};
export const difficultyAt = distance => -Math.expm1(-distance / 675);

export function makeRun(avatars, random = Math.random) {
  const firstLane = Math.floor(random()*3)-1;
  const firstDistance = 13 + random()*10;
  const firstPower = powerKinds[Math.floor(random()*powerKinds.length)];
  const run = {
    distance: 0, time: 0, speedConfig:avatars.length===1?{...globalThis.mhRunnerSpeed}:{max:6,seconds:300}, challengeConfig:avatars.length===1?{...globalThis.mhRunnerChallenges}:{}, players: avatars.map((avatar, index) => {
      const lane = avatars.length === 1 ? 0 : index * 2 - 1;
      return {avatar, lane, x: lane * laneWidth, y: 0, vy: 0, slide: 0,
        support: null, flight: 0, magnet: 0, shield: 0, golden: 0, shoes: 0, combo: 0, comboLane: null, comboTime: 0, airJump: false, glide: false, protection: 0, ignored: null, diving: false, stars: 0, distance: 0, out: false};
    }),
    objects: [], nextWave: 33, wave: 0,
    nextReward: 4 + Math.floor(random()*7), rewardBag: [...powerKinds], random
  };
  if (random() < .30) {
    placeReward(run, firstPower, firstLane, firstDistance);
  }
  return run;
}

function placeReward(run, kind, lane, distance) {
  run.objects.push({kind,lane,distance,y:1.05,taken:0});
  run.rewardBag = run.rewardBag.filter(reward=>reward!==kind);
}

export function move(player, command) {
  if (!player || player.out) return;
  if (command === 'left' || command === 'right') {
    const previous = player.lane;
    if(player.forkLocked&&((previous===1&&command==='left')||(previous===0&&command==='right'))){player.pendingForkMove=command;return;}
    player.lane = Math.max(-1, Math.min(1, player.lane + (command === 'left' ? -1 : 1)));
    if (previous !== player.lane) player.combo = 0;
  } else if (player.flight || player.glide) {
    return;
  } else if (command === 'jump' && (player.y === 0 || player.support)) {
    player.slide = 0;
    player.vy = jumpSpeed;
    player.support = null;
    player.y += 0.001;
  } else if (command === 'jump' && player.shoes && !player.airJump) {
    player.airJump = true;
    player.vy = jumpSpeed * .88;
    player.diving = false;
  } else if (command === 'down') {
    if (player.y > 0 && !player.support) {
      player.vy = 0;
      player.diving = true;
    } else player.slide = slideSeconds;
  }
}

function spawn(run) {
  if(forkClearance(run.nextWave,run.challengeConfig)&&forkOffset(run.nextWave,1,run.challengeConfig)<4.5){for(let z=-4;z<=4;z+=2)run.objects.push({kind:'star',lane:1,distance:run.nextWave+z,y:1.05,value:2,taken:0});run.wave++;run.nextWave+=22;return;}
  const enabled=k=>run.challengeConfig?.[k]!==false;
  const every=(k,n)=>run.wave%Math.max(2,Math.min(50,Number(run.challengeConfig?.[k+'Every'])||n))===0;
  const feature = trackFeatures(run.nextWave)[0];
  const onBridge = feature.kind === 'bridge' && run.nextWave >= feature.start &&
    run.nextWave < feature.start + feature.length;
  const first = Math.floor(run.random() * 3) - 1;
  const other = [-1, 0, 1].filter(lane => lane !== first);
  const choices = onBridge ? ['roadworks','bar','bus'] : kinds.filter(k=>k!=='truck');
  const launchSafe=()=>{const end=run.nextWave+obstacles.launcher.length/2+90;for(let at=run.nextWave-10;at<=end;at+=2)if(overTunnel(at)||forkClearance(at,run.challengeConfig))return false;return true;};
  const kind = enabled('bridge')&&onBridge&&run.wave>12&&every('bridge',5)?'liftBridge':enabled('tunnel')&&run.wave>10&&every('tunnel',13)?'lowTunnel':enabled('pit')&&run.wave>7&&every('pit',8)?'pit':enabled('launcher')&&!onBridge&&launchSafe()&&run.wave>8&&every('launcher',11)?'launcher':enabled('truck')&&!onBridge&&run.wave>5&&every('truck',7)?'truck':run.wave>2 && run.wave%4===0 ? 'bar' : choices[Math.floor(run.random() * choices.length)];
  run.objects.push({kind, lane: first, distance: run.nextWave, taken: 0, moving:enabled('moving')&&kind==='car'&&run.wave>12&&every('moving',5), baseLane:first});
  const difficulty = difficultyAt(run.nextWave);
  if(enabled('roof')&&kind==='truck'&&run.wave>14)run.objects.push({kind:'roofBar',lane:first,distance:run.nextWave+5,y:obstacles.truck.height,taken:0});
  if(kind==='truck'&&run.wave%14===0){run.objects.push({kind:'truck',lane:first,distance:run.nextWave+39,taken:0});for(let z=23;z<55;z+=2.5)run.objects.push({kind:'star',lane:first,distance:run.nextWave+z,y:3.25,taken:0});}
  if (!run.objects.find(o=>o.distance===run.nextWave&&o.moving) && kind!=='truck' && kind!=='launcher' && kind!=='pit' && kind!=='liftBridge' && kind!=='lowTunnel' && run.wave > 1 && run.random() < Math.min(.9,(.20 + .55*difficulty + (onBridge ? .06 : 0))*(Number(run.challengeConfig?.density)||100)/100)) {
    const second = other.splice(Math.floor(run.random() * 2), 1)[0];
    run.objects.push({kind: choices.filter(k=>k!=='truck')[Math.floor(run.random() * choices.filter(k=>k!=='truck').length)], lane: second, distance: run.nextWave, taken: 0});
  }
  const route = other[Math.floor(run.random() * other.length)];
  if(run.wave>12&&run.wave%10===0&&other.length===2&&!run.objects.some(o=>o.distance===run.nextWave&&o.moving)){const bonusLane=other.find(l=>l!==route);run.objects.push({kind:'bar',lane:bonusLane,distance:run.nextWave+6,taken:0});for(let z=9;z<=15;z+=2)run.objects.push({kind:'star',lane:bonusLane,distance:run.nextWave+z,y:1.05,value:2,taken:0});}
  if(forkOffset(run.nextWave,1,run.challengeConfig)>3.8&&first!==1){for(let z=-4;z<=4;z+=2)run.objects.push({kind:'star',lane:1,distance:run.nextWave+z,y:1.05,value:2,taken:0});}
  if(kind==='launcher'){const speed=runningSpeed(run.time,run.speedConfig);for(let t=.2;t<=1.2;t+=.2){run.objects.push({kind:'star',lane:first,distance:run.nextWave+obstacles.launcher.length/2+.5+speed*t,y:2.15+19*t-13.5*t*t,value:2,taken:0});}}
  const jumpStars=run.wave>1&&run.wave%3===0;
  for (const offset of [-5, -2.5, 0, 2.5, 5]) {
    run.objects.push({kind: 'star', lane: route, distance: run.nextWave + offset, y: jumpStars?2.85:1.05, value:jumpStars&&offset===0&&run.wave%9===0?10:1, taken: 0});
  }
  if (obstacles[kind].roof) {
    const roof = obstacles[kind];
    for (let offset = -roof.length / 2 + 1; offset < roof.length / 2; offset += 1.8) {
      run.objects.push({kind: 'star', lane: first, distance: run.nextWave + offset, y: roof.height + .9, taken: 0});
    }
  } else if (kind === 'car') {
    run.objects.push({kind: 'star', lane: first, distance: run.nextWave, y: obstacles.car.height + 1, taken: 0});
  }
  if (run.wave >= run.nextReward) {
    if (!run.rewardBag.length) run.rewardBag = [...powerKinds];
    const position = run.nextWave - 9 + run.random()*3;
    const power = run.rewardBag[Math.floor(run.random()*run.rewardBag.length)];
    placeReward(run,power,route,position);
    run.nextReward = run.wave + 7 + Math.floor(run.random()*7.5);
  }
  const airLane = Math.floor(run.random()*3)-1;
  for (const offset of [-5,-2,1,4]) {
    run.objects.push({kind: 'star', lane: airLane, distance: run.nextWave + offset,
      y: flightHeight + .85, taken: 0});
  }
  if(kind==='liftBridge')for(const o of run.objects)if(o.kind==='star'&&o.lane===first&&Math.abs(o.distance-run.nextWave)<4&&o.y<4){o.bridgeAt=run.nextWave;o.baseY=o.y;}
  run.wave++;
  run.nextWave += (kind==='truck'?(run.wave%14===1?60:18):0)+Math.max(18, runningSpeed(run.time,run.speedConfig)*.69 + 7) + run.random()*4;
}

export function step(run, dt) {
  run.time += dt;
  run.distance += dt * runningSpeed(run.time,run.speedConfig);
  while (run.nextWave < run.distance + 105) spawn(run);
  run.objects=run.objects.filter(o=>!obstacles[o.kind]||![-1,0,1].some(k=>{const at=o.distance+k*(obstacles[o.kind].length/2+3);return forkClearance(at,run.challengeConfig)&&(forkOffset(at,1,run.challengeConfig)<4.5||o.lane===1||o.moving);}));
  for(const o of run.objects)if(o.kind==='liftBridge'){o.previousY=o.y??(.65*(1+Math.sin((run.time-dt)*1.5+o.distance*.03)));o.y=.65*(1+Math.sin(run.time*1.5+o.distance*.03));}
  for(const o of run.objects)if(o.bridgeAt!==undefined)o.y=o.baseY+.65*(1+Math.sin(run.time*1.5+o.bridgeAt*.03));
  for(const o of run.objects)if(o.moving){const progress=Math.max(0,Math.min(1,(65-(o.distance-run.distance))/40));o.lane=o.baseLane+(o.baseLane===1?-1:o.baseLane===0?-1:1)*(.5-.5*Math.cos(progress*Math.PI));}
  for (let index = 0; index < run.players.length; index++) {
    const player = run.players[index];
    if (player.out) continue;
    player.distance = run.distance;
    player.forkLocked=forkOffset(run.distance,1,run.challengeConfig)>4.5;if(!player.forkLocked&&player.pendingForkMove){const command=player.pendingForkMove;player.pendingForkMove=null;move(player,command);}
    const milestone=Math.floor(run.distance/1000);if(milestone>(player.milestone||0)){player.stars+=(milestone-(player.milestone||0))*10;player.milestone=milestone;}
    if (player.combo && run.time - player.comboTime > 2.6) player.combo = 0;
    player.x += (roadX(run.distance,player.lane,run.challengeConfig) - player.x) * (1 - Math.exp(-22 * dt));
    player.slide = Math.max(0, player.slide - dt);
    for (const kind of powerKinds) player[kind] = Math.max(0, player[kind] - dt);
    player.protection = Math.max(0, player.protection - dt);
    const glideStartY=player.y;
    if (player.flight > 0 || (player.glide && overTunnel(run.distance + 3) && player.y > 6.9)) {
      player.y = Math.min(flightHeight, player.y + 22 * dt);
      player.vy = 0;
    } else if (player.glide) {
      player.y = Math.max(0, player.y - 9 * dt);
      if (!player.y) {
        player.glide = false;
        player.protection = .8;
      }
    }
    const onRoof = object => Math.abs(run.distance - object.distance) <= obstacles[object.kind].length / 2 + .31 &&
      Math.abs(player.x - roadX(object.distance,object.lane,run.challengeConfig)) <= obstacles[object.kind].halfWidth + .23;
    if(player.glide && player.flight<=0 && player.y<=glideStartY){
      const roof=run.objects.filter(o=>obstacles[o.kind]?.roof&&onRoof(o)&&glideStartY>=obstacles[o.kind].height+(o.previousY??o.y??0)-.03&&player.y<=obstacles[o.kind].height+(o.y||0)).sort((a,b)=>(obstacles[b.kind].height+(b.y||0))-(obstacles[a.kind].height+(a.y||0)))[0];
      if(roof){player.support=roof;player.y=obstacles[roof.kind].height+(roof.y||0);player.glide=false;player.vy=0;player.diving=false;player.protection=.25;}
    }
    if (player.support && !onRoof(player.support)) {const roof=player.support;player.support=null;if(roof.kind==='launcher'&&run.distance>=roof.distance+obstacles.launcher.length/2){player.vy=19;player.slide=0;player.protection=1.55;player.y=obstacles.launcher.height+.02;}}
    if(player.support)player.y=obstacles[player.support.kind].height+(player.support.y||0);
    const previousY = player.y;
    if (!player.glide && !player.support && player.y > 0) {
      player.vy -= gravity * dt;
      player.y = player.diving ? 0 : player.y + player.vy * dt;
      if (player.y <= 0) {
        player.y = 0;
        player.vy = 0;
        if (player.diving) player.slide = slideSeconds;
        player.diving = false;
      }
    }
    if (!player.glide && !player.support && player.vy <= 0) {
      const roof = run.objects.find(object => obstacles[object.kind]?.roof && onRoof(object) &&
        previousY >= obstacles[object.kind].height+(object.previousY??object.y??0)-.03 && player.y <= obstacles[object.kind].height+(object.y||0));
      if (roof) {
        player.support = roof;
        player.y = obstacles[roof.kind].height+(roof.y||0);
        player.vy = 0;
        if (player.diving) player.slide = slideSeconds;
        player.diving = false;
      }
    }
    if (player.y === 0 || player.support) player.airJump = false;
    const height = player.slide > 0 ? 0.72 : 1.65;
    for (const object of run.objects) {
      const depth = Math.abs(run.distance - object.distance);
      const side = Math.abs(player.x - roadX(object.distance,object.lane,run.challengeConfig));
      if (object.kind === 'star' || Object.hasOwn(powerups, object.kind)) {
        const touch = depth < 1.35 && side < 1.05 &&
          object.y >= player.y - .25 && object.y <= player.y + height + .45;
        const pull = object.kind === 'star' && player.magnet > 0 && depth < 2.4 &&
          Math.abs(object.y - (player.y + 1)) < 3.8;
        if ((object.kind === 'star' ? !object.taken : !(object.taken & (1 << index))) && (touch || pull)) {
          object.taken |= 1 << index;
          if (object.kind === 'star') {
            player.stars += (object.value||1)*(player.golden ? 2 : 1);
            player.combo = player.comboLane === object.lane ? player.combo + 1 : 1;
            player.comboLane = object.lane;
            player.comboTime = run.time;
            if (player.combo === 10) {
              player.stars += 5;
              player.combo = 0;
            }
          } else player[object.kind] = powerDuration;
          if (object.kind === 'flight') {
            player.flight = powerDuration;
            player.glide = true;
            player.support = null;
            player.diving = false;
            player.slide = 0;
            player.vy = 0;
          }
        }
        continue;
      }
      if (player.glide || player.protection || player.ignored === object) continue;
      const hazard = obstacles[object.kind];
      if (depth > hazard.length / 2 + 0.31 || side > hazard.halfWidth + 0.23) continue;
      const base=object.y||0;if((object.kind==='roofBar'||object.kind==='liftBridge')&&player.y+height<base)continue;
      const clears = hazard.opening ? (player.slide>0 && player.y+height<base+hazard.opening) : player.y >= base+hazard.height;
      if (!clears && player.shield) {
        player.shield = 0;
        player.ignored = object;
        player.protection = .65;
        continue;
      }
      if (!clears) {
        player.out = true;
        break;
      }
    }
  }
  run.objects = run.objects.filter(object => object.distance + (obstacles[object.kind]?.length||0)/2 > run.distance - 19);
}
