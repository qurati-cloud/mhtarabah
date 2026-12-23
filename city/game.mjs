import {sportSites,startSport,tickSport,sportStep,sportHeight,roadHandling} from './sport.mjs?v=352-rahhala';
import {stations,transportRoute,transportPose,transportSpeed} from './transport.mjs?v=351-rahhala';
import {ports,modes,marineStep,marineAllowed,canDock,findSpecies,seaWater,coast} from './marine.mjs?v=370-rahhala';
import {biomeAt} from './nature.mjs?v=370-rahhala';
import {safePosition,regionAt,outerRoads,coreBounds} from './atlas.mjs?v=347-rahhala';
import {openCityStorage} from './save.mjs?v=347-rahhala';
import {bindEnvironment} from './environment.mjs?v=342-city';
import {airports,routePose,cabinOrders,flightSpeed} from './aviation.mjs?v=351-rahhala';
import {workPose,taxiDropReady} from './jobs.mjs?v=348-rahhala';
import {machinePose,freightRoute,freightDock} from './industry.mjs?v=360-rahhala';
import {avatarIds,playerScale,classroomActive} from './family.mjs?v=358-rahhala';
import {districtLabels} from './districts.mjs?v=331-city';
import * as THREE from '../runner/vendor/three.module.min.js';
import {mountCityCharacter} from './character.mjs?v=335-city';
import {createWorld} from './world.mjs?v=370-rahhala';
import {sweep} from './vehicle-physics.mjs?v=325-city';

import {bindLife} from './life.mjs?v=370-rahhala';
import {stairPoint} from './floors.mjs?v=335-city';
import {bindTelevision} from './television.mjs?v=304';

const byId = id => document.getElementById(id);
const messages = Object.assign(window.mhPageTextDefaults,districtLabels);
const text = key => window.mhGameTextValues?.['city.html:dynamic:' + key] ?? messages[key];
const viewport = byId('viewport');
const status = byId('status');
const action = byId('action');
const audio = byId('recitation');
const mission = byId('mission');
status.textContent = text('loading');

async function initialize() {
  const storage=await openCityStorage(text);
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: false});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  renderer.setClearColor(0xc3e6ef);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  viewport.replaceChildren(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc3e6ef, 29, 68);
  const camera = new THREE.PerspectiveCamera(49, 1, .12, 90);
  const ambient=new THREE.HemisphereLight(0xfff4d6, 0x879da6, 2.2);scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xffeed0, 2);
  sun.position.set(-8, 16, 10);
  scene.add(sun);
  const world = createWorld(scene);
  const environment=bindEnvironment(scene,renderer,text,resize);
  const clock=byId('city-clock');
  let minute=480, day=1, clockTick=-1;
  try {const saved=JSON.parse(storage.getItem('mh-city-clock-v1'));if(Number.isFinite(saved?.minute)&&saved.minute>=0&&saved.minute<1440)minute=saved.minute;if(Number.isSafeInteger(saved?.day)&&saved.day>0)day=saved.day;}catch{}
  const daylight=new THREE.Color(0xc3e6ef),night=new THREE.Color(0x172844),sky=new THREE.Color(),overcast=new THREE.Color(0x879aaa);
  function updateClock(dt,sleeping) {
    const speed=Number(text('clockSpeed'))||2;
    const elapsed=dt*(sleeping?180:Math.max(.5,Math.min(10,speed)));
    minute+=elapsed;
    if(minute>=1440){day+=Math.floor(minute/1440);minute%=1440;}
    const m=Math.floor(minute);
    if(m===clockTick)return elapsed;
    clockTick=m;
    const light=THREE.MathUtils.clamp(Math.min((m-300)/120,(1200-m)/120),0,1);
    const weather=environment.sample(day,minute);
    sky.copy(night).lerp(daylight,light).lerp(overcast,weather.cover*light*.65);
    renderer.setClearColor(sky);scene.fog.color.copy(sky);
    scene.fog.near=29-weather.cover*10;scene.fog.far=68-weather.cover*23;
    ambient.intensity=.55+1.65*light*(1-weather.cover*.20);sun.intensity=.12+1.88*light*(1-weather.cover*.65);
    byId('city-weather').textContent=text('weather_'+weather.kind);
    clock.textContent=text('cityDay')+' '+day+' · '+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
    if(m%5===0)try{storage.setItem('mh-city-clock-v1',JSON.stringify({minute,day}));}catch{}
    world.updateLamps?.(light);
    return elapsed;
  }
  const position = new THREE.Vector3(-9, 0, -2.6);
  let savedPosition=null;try{savedPosition=safePosition(JSON.parse(storage.getItem('mh-city-position-v1')),(x,z)=>world.obstructed(x,z,1)||world.vehicleAt(x,z));}catch{}
  if(savedPosition)position.set(savedPosition.x,0,savedPosition.z);
  world.outerWorld.update(position,1);
  const mother=world.mother;
  const homeMother=mother.avatar.position.clone();
  const trail=[];
  let motherStage=0,motherStep=0,motherFollowing=false,teachingSeat=null;
  const life=bindLife(byId('city-life'),{text,locations:world.locations,bounds:world.bounds,position:()=>position,
    isDrivingTaxi:()=>mounted?.kind==='taxi',recitationAudio:audio,cityTime:()=>({day,minute}),environment,storage,animateWork(item,done,kind=item?.jobPoint,seconds=null){if(!item||mounted||animation||storage.writable?.()===false)return;keys.clear();stick.set(0,0);facing=Math.atan2(item.x-position.x,item.z-position.z);const duration=Number(seconds??text('workDuration'));animation={item,start:time,duration:Number.isFinite(duration)&&duration>=.5&&duration<=5?duration:1.5,work:true,workKind:kind,done,from:position.clone()};},onCarPurchase(id){const item=world.items.find(i=>i.carId===id);if(item)item.sale=false;},serviceCar(kind){return world.items.find(i=>i.carId&&life.carInfo(i.carId)&&world.serviceAt(i.rig.position.x,i.rig.position.z)?.kind===kind)?.carId;},applyOutfit(id){if(!mounted&&!animation&&!flight)select(id);},propertyLift(item,next){if(mounted||animation||floor!==item.floor)return;keys.clear();stick.set(0,0);animation={item,start:time,duration:2.4,propertyLift:true,next,from:position.clone()};},propertyTV(){const tv=world.items.find(i=>i.kind==='television');if(tv){audio.pause();television.show(tv.screen);}},homeAction(kind){
      const item=world.items.find(i=>i.kind===(kind==='drink'?'drink':'eat'));
      if(item&&!mounted&&!animation){animation={item,start:time,duration:1.3,origin:item.prop?.position.clone(),needAction:kind};facing=Math.atan2(item.x-position.x,item.z-position.z);}
    },
    motherNearby:()=>mother.avatar.position.distanceTo(position)<4,
    teachingSeated:()=>Boolean(teachingSeat),
    toggleTeachingSeat(item){if(!item?.teachingChair||!classroomActive(life.schoolSession,item.group,position,floor)||mounted||animation||jump>.1)return false;if(teachingSeat){teachingSeat=null;return true;}if(Math.hypot(position.x-item.x,position.z-item.z)>item.range)return false;teachingSeat={...item.teachingChair,group:item.group};position.set(item.x,0,item.z);keys.clear();stick.set(0,0);facing=teachingSeat.angle;return true;},
    beginMarine(mode,portId){return beginMarine(mode,portId);},
    beginTransit(session){return beginTransit(session);},
    beginFreight(session){return beginFreight(session);},
    beginSport(id){return beginSport(id);},
    travel(point) {
      if(sportMode||transitMode||marineMode||mounted||animation||pendingPlane||floor!==1||world.obstructed(point.x,point.z,1)||world.vehicleAt(point.x,point.z)) return false;
      keys.clear();
      stick.set(0,0);
      jump=0;
      velocity=0;
      position.set(point.x,0,point.z);
      world.outerWorld.update(position,environment.quality);
      const town=biomeAt(point.x,point.z)?.town;if(town){viewAngle=Math.PI;facing=0;}savePosition();camera.position.set(point.x,world.surfaceHeight(point.x,point.z)+3.9,point.z+(town?-7.25:7.25));
      return true;
    }});

  const aircraft=world.items.find(i=>i.kind==='plane');
  function parkAircraft(id){
    const port=airports.find(a=>a.id===id);if(!port||!aircraft)return false;
    aircraft.x=port.x;aircraft.z=port.z;aircraft.rig.position.set(port.x,0,port.z);aircraft.rig.rotation.y=port.angle;
    return true;
  }
  parkAircraft(life.aviation.active?.from??life.aviation.parked);
  const parkedTaxi=world.items.find(item=>item.kind==='taxi'),storedTaxi=life.taxiLocation;
  if(parkedTaxi&&storedTaxi&&Number.isFinite(storedTaxi.angle)&&!world.vehicleBlocked(parkedTaxi,{x:storedTaxi.x,z:storedTaxi.z,angle:storedTaxi.angle})){
    parkedTaxi.x=storedTaxi.x;parkedTaxi.z=storedTaxi.z;
    parkedTaxi.rig.position.set(storedTaxi.x,world.surfaceHeight(storedTaxi.x,storedTaxi.z),storedTaxi.z);parkedTaxi.rig.rotation.y=storedTaxi.angle;
  }
  for(const item of world.items.filter(i=>i.carId)){
    const car=life.carInfo(item.carId);if(!car)continue;
    item.sale=false;
    if(car.park&&!world.vehicleBlocked(item,car.park)&&Math.hypot(car.park.x-position.x,car.park.z-position.z)>2){
      item.x=car.park.x;item.z=car.park.z;item.rig.position.set(item.x,world.surfaceHeight(item.x,item.z),item.z);item.rig.rotation.y=car.park.angle;
    }
  }
  if(life.parkComplete) for(const item of world.items) if(item.litter) item.litter.visible=false;

  function updateMother(dt) {
    const stage=life.careStage;
    if(stage!==motherStage) {
      motherStage=stage;
      trail.length=0;
      motherFollowing=false;
      if(stage!==1) mother.avatar.position.copy(homeMother);
    }
    if(stage!==1||floor!==1||flight) return;
    if(!motherFollowing) {
      if(mother.avatar.position.distanceTo(position)>2.7) return;
      motherFollowing=true;
    }
    const lastPoint=trail.at(-1)??mother.avatar.position;
    if(Math.hypot(position.x-lastPoint.x,position.z-lastPoint.z)>.28) trail.push(position.clone());
    const next=trail[0];
    if(!next) return;
    const current=mother.avatar.position;
    if(trail.length<4 && Math.hypot(current.x-position.x,current.z-position.z)<1.12) return;
    const dx=next.x-current.x,dz=next.z-current.z;
    const distance=Math.hypot(dx,dz);
    if(distance<.085){trail.shift();return;}
    const stride=Math.min(distance,dt*5.9);
    current.x+=dx/distance*stride;
    current.z+=dz/distance*stride;
    mother.avatar.rotation.y=Math.atan2(dx,dz);
    motherStep+=stride*8;
    mother.feet.forEach((foot,i)=>{foot.position.z=Math.sin(motherStep+i*Math.PI)*.14;});
  }
  const lookTarget = new THREE.Vector3();
  const desiredCamera = new THREE.Vector3();
  const direction = new THREE.Vector2();
  const keys = new Set();
  const stick = new THREE.Vector2();
  const completed = new Set();
  for(const point of world.locations.filter(place=>place.travel)) {
    const label=document.createElement('span');
    label.textContent=text(point.title);
    label.dataset.position=point.x+',3.7,'+(point.z-2.4);
    byId('landmarks').append(label);
  }
  const pins = [...document.querySelectorAll('[data-position]')].map(element => ({
    element, point: new THREE.Vector3(...element.dataset.position.split(',').map(Number))
  }));
  const cameraRay=new THREE.Raycaster();
  const sight=new THREE.Vector3(), sightPoint=new THREE.Vector3(),cameraDirection=new THREE.Vector3();
  const blockedView=new Set();
  const projected = new THREE.Vector3();
  const missions = [['listen','missionVisit'],['swing','missionPark'],['shop','missionShop']];
  const vehicleKinds = new Set(['car','bike','plane','taxi']);
  const seatKinds = new Set(['bench','swing','sleep','carousel','seesaw']);
  const hand=new THREE.Vector3(), goal=new THREE.Vector3(), startProp=new THREE.Vector3();
  const workCargo=new THREE.Mesh(new THREE.BoxGeometry(.30,.26,.28),new THREE.MeshStandardMaterial({color:0xc89e6b}));scene.add(workCargo);workCargo.visible=false;
  const workTools=new THREE.Group();scene.add(workTools);workTools.visible=false;
  const toolMat=new THREE.MeshStandardMaterial({color:0x579298}),toolMetal=new THREE.MeshStandardMaterial({color:0xbec7c5});
  const watering=new THREE.Group(),basket=new THREE.Group(),trowel=new THREE.Group();workTools.add(watering,basket,trowel);
  function toolPart(parent,geometry,mat,x,y,z){const mesh=new THREE.Mesh(geometry,mat);mesh.position.set(x,y,z);parent.add(mesh);return mesh;}
  toolPart(watering,new THREE.CylinderGeometry(.15,.17,.22,12),toolMat,0,0,0);toolPart(watering,new THREE.CylinderGeometry(.035,.045,.33,8),toolMat,0,.08,.19).rotation.x=1.15;toolPart(watering,new THREE.TorusGeometry(.105,.022,6,12),toolMat,0,.10,-.13);
  toolPart(basket,new THREE.CylinderGeometry(.22,.16,.19,12),new THREE.MeshStandardMaterial({color:0xb99459}),0,0,0);toolPart(basket,new THREE.TorusGeometry(.15,.023,6,12),toolMat,0,.10,0);
  toolPart(trowel,new THREE.BoxGeometry(.08,.025,.15),toolMetal,0,0,.10);toolPart(trowel,new THREE.CylinderGeometry(.028,.028,.17,8),toolMat,0,0,-.05).rotation.x=Math.PI/2;
  const television=bindTelevision(byId('television'));
  const orderOverlay=byId('flight-orders');
  let orderLabels=[];
  const flightPanel=byId('flight-panel'), roles=byId('flight-roles'), flightTask=byId('flight-task'), destinationSelect=byId('flight-destination'), flightDepart=byId('flight-depart');
  let flightOrigin='central';
  const flightButton=byId('flight-command'), flightClose=byId('flight-close');
  const clearTray=byId('flight-clear-tray');
  const jumpControl=byId('jump'), normalJump=jumpControl.textContent;
  let floor=1, flight=null, pendingPlane=null,marineMode=null,transitMode=null,sportMode=null;
  const sportHud=byId('sport-hud'),sportStatus=byId('sport-status'),sportExit=byId('sport-exit');
  function beginSport(id){const area=sportSites.find(a=>a.id===id);if(!area||sportMode||marineMode||transitMode||mounted||animation||floor!==1||Math.hypot(position.x-area.entry.x,position.z-area.entry.z)>4)return false;keys.clear();stick.set(0,0);savePosition();jump=velocity=0;const duration=Number(text('sportWheelDuration'));sportMode={area,run:startSport(id),duration:Number.isFinite(duration)&&duration>=10&&duration<=120?duration:30};const p=area.points[0]??area;position.set(p.x,0,p.z);sportHud.hidden=false;sportExit.textContent=text('sportExit');return true;}
  function endSport(){if(!sportMode)return;const {area,run}=sportMode;if(run.finished&&!life.finishSport(area.id,run.elapsed))return showHint('saveConflict');const rig=world.sports.rigs[area.id];if(rig)rig.visible=false;sportMode=null;sportHud.hidden=true;keys.clear();stick.set(0,0);position.set(area.entry.x,0,area.entry.z);world.outerWorld.update(position,environment.quality);savePosition();camera.position.set(position.x,4,position.z+7);}
  sportExit.onclick=endSport;
  const transitHud=byId('transport-hud'),transitStatus=byId('transport-status'),transitStop=byId('transport-stop');
  function beginTransit(session){const p=stations.find(p=>p.id===session.from),route=transportRoute(session.from,session.to);if(!p||!route||sportMode||transitMode||marineMode||mounted||animation||floor!==1||Math.hypot(position.x-p.x,position.z-p.z)>4)return false;keys.clear();stick.set(0,0);savePosition();jump=velocity=0;transitMode={session,route,distance:0,arrived:false};transitHud.hidden=false;transitStop.textContent=text('transportExit');return true;}
  function beginFreight(session){const p=freightDock(session.from),route=freightRoute(session.from,session.to),cargo=life.industryView().cargo;if(!p||!route||cargo?.truckId!==session.id||sportMode||transitMode||marineMode||mounted||animation||pendingPlane||floor!==1||Math.hypot(position.x-p.x,position.z-p.z)>3.5)return false;keys.clear();stick.set(0,0);savePosition();jump=velocity=0;transitMode={session,route,distance:0,arrived:false};position.set(p.x,0,p.z);world.transport.setFreightCargo(session.qty);transitHud.hidden=false;transitStop.textContent=text('industryFreightExit');return true;}
  function leaveTransit(){if(!transitMode)return;const t=transitMode,s=t.session,id=t.arrived?s.to:s.from,p=s.freight?freightDock(id):stations.find(p=>p.id===id);if(t.arrived&&!(s.freight?life.finishIndustryFreight(s):life.finishTransit(s.id)))return showHint('saveConflict');world.transport.rigs[s.mode].visible=false;if(s.freight)world.transport.setFreightCargo(null);transitMode=null;transitHud.hidden=true;keys.clear();stick.set(0,0);position.set(p.x,0,p.z);world.outerWorld.update(position,environment.quality);savePosition();camera.position.set(p.x,4,p.z+7);if(s.freight&&t.arrived)showHint('industryFreightDelivered');}
  transitStop.onclick=leaveTransit;
  const marineHud=byId('sea-hud'),marineReturn=byId('sea-return'),marineDepth=byId('sea-depth');
  function beginMarine(mode,portId){const p=ports.find(p=>p.id===portId);if(!p||!modes.includes(mode)||sportMode||transitMode||marineMode||mounted||animation||floor!==1||Math.hypot(position.x-p.x,position.z-p.z)>4||!marineAllowed(p.wx,p.wz,mode))return false;keys.clear();stick.set(0,0);savePosition();jump=velocity=0;marineMode={mode,portId,depth:mode==='diver'?-3.5:mode==='sub'?-4.5:0};position.set(p.wx,0,p.wz);world.outerWorld.update(position,environment.quality);marineHud.hidden=false;marineDepth.hidden=!['diver','sub'].includes(mode);marineReturn.textContent=text('seaReturn');marineDepth.textContent=text('seaDepth');return true;}
  function endMarine(port){if(!marineMode)return;world.marine.rigs[marineMode.mode].visible=false;marineMode=null;marineHud.hidden=true;keys.clear();stick.set(0,0);position.set(port.x,0,port.z);world.outerWorld.update(position,environment.quality);life.visitSeaPort(port.id);savePosition();camera.position.set(port.x,4,port.z+7);}
  marineReturn.onclick=()=>{if(marineMode)endMarine(ports.find(p=>p.id===marineMode.portId)??ports[0]);};
  marineDepth.onclick=()=>{if(marineMode&&['diver','sub'].includes(marineMode.mode))marineMode.depth=marineMode.depth<-4?-2.3:-5.5;};
  function marineAction(){if(!marineMode)return;const underwater=['diver','sub'].includes(marineMode.mode);if(underwater){const p=findSpecies(position.x,position.z,marineMode.depth);if(p){life.observeSea(p.id);return;}}const port=canDock(position.x,position.z);if(port)endMarine(port);else showHint(underwater?'seaApproach':'seaDockApproach');}
  let character, facing = savedPosition?.facing??0, viewAngle = 0, elevation = .38;
  let run = false, velocity = 0, jump = 0;
  let mounted = null, animation = null, target = null, hintUntil = 0;
  let roadSpeed=0;
  let time = 0, step = 0, last = 0, lastAction, look = 0;
  let positionSavedAt=0,positionRaw='';
  function savePosition(){if(sportMode||transitMode||marineMode||floor!==1||mounted||animation||jump>.1||storage.writable?.()===false)return;const p=safePosition({x:position.x,z:position.z,facing},(x,z)=>world.obstructed(x,z,1)||world.vehicleAt(x,z));if(!p)return;const raw=JSON.stringify(p);if(raw!==positionRaw&&storage.setItem('mh-city-position-v1',raw)!==false)positionRaw=raw;}
  addEventListener('pagehide',savePosition);document.addEventListener('visibilitychange',()=>{if(document.hidden)savePosition();});
  const mini=byId('city-minimap'),miniCtx=mini.getContext('2d');let miniTick=-1;
  function updateMiniMap(){if(Math.floor(time*4)===miniTick)return;miniTick=Math.floor(time*4);const size=mini.width,scale=size/140,c=size/2;miniCtx.fillStyle='#dae7c9';miniCtx.fillRect(0,0,size,size);miniCtx.strokeStyle='#78888b';miniCtx.lineWidth=4;const roads=Math.abs(position.x)<coreBounds.x&&Math.abs(position.z)<coreBounds.z?{vertical:[-111,-55,0,55,111],horizontal:[-87,-58,-22,0,62,87]}:outerRoads;for(const v of roads.vertical){const x=c+(v-position.x)*scale;if(x>=0&&x<=size){miniCtx.beginPath();miniCtx.moveTo(x,0);miniCtx.lineTo(x,size);miniCtx.stroke();}}for(const v of roads.horizontal){const y=c+(v-position.z)*scale;if(y>=0&&y<=size){miniCtx.beginPath();miniCtx.moveTo(0,y);miniCtx.lineTo(size,y);miniCtx.stroke();}}for(const p of world.locations){const x=c+(p.x-position.x)*scale,y=c+(p.z-position.z)*scale;if(x<4||x>size-4||y<4||y>size-4)continue;if(p.title.startsWith('sport_')||p.title==='animal_horse'||['nature_cedar','nature_medina','nature_harbor','nature_caravan','seaPalm','seaFort'].includes(p.title)){miniCtx.font='17px sans-serif';miniCtx.textAlign='center';miniCtx.textBaseline='middle';miniCtx.fillStyle='#000';miniCtx.fillText(text('mapIcon_'+p.title),x,y);continue;}miniCtx.fillStyle='#31584b';miniCtx.fillRect(x-2,y-2,4,4);}miniCtx.save();miniCtx.translate(c,c);miniCtx.rotate(-facing);miniCtx.fillStyle='#bc4d35';miniCtx.beginPath();miniCtx.moveTo(0,8);miniCtx.lineTo(-5,-5);miniCtx.lineTo(5,-5);miniCtx.closePath();miniCtx.fill();miniCtx.restore();const region=biomeAt(position.x,position.z)??regionAt(position.x,position.z),label=text(marineMode||seaWater(position.x,position.z)?'seaWorld':region?.title??'regionCore');byId('city-region').textContent=label;mini.setAttribute('aria-label',text('miniMap')+' · '+label);}


  function select(name) {
    teachingSeat=null;
    if (character) {
      scene.remove(character.avatar);
      character.dispose();
    }
    character = mountCityCharacter(scene, name,life.outfitFor(name));
    life.selectNeeds(name);
    character.avatar.position.copy(position);
    character.avatar.rotation.y = facing;
    for (const button of document.querySelectorAll('[data-character]')) {
      button.setAttribute('aria-pressed', String(button.dataset.character === name));
    }
  }

  function showHint(key) {
    status.textContent = text(key);
    hintUntil = performance.now() + 2200;
  }

  function updateMission() {
    const next = missions.find(([kind]) => !completed.has(kind));
    const careHint=['','careClinic','carePharmacy','careReturn',''][life.careStage];
    const route=life.adventure;
    const trip=life.trip;
    const label=life.job&&life.jobPoint()?text('jobNext')+' '+text('jobPoint_'+life.jobPoint())+' · '+(life.job.index+1)+' / '+life.job.steps.length:trip ? (mounted?.kind==='taxi' ? text('taxiDriveTo')+' '+text(trip.title) : text('taxiResume')) :
      route ? text('districtNextStop')+' '+route.area.stops[route.index] : text(careHint || next?.[1] || 'missionDone');
    if(mission.textContent!==label) mission.textContent=label;
  }

  function nearest() {
    if (sportMode||transitMode||marineMode||mounted || jump > .55) return null;
    let winner = null;
    let distance = Infinity;
    for (const item of world.items) {
      if (item.hidden||(item.floor ?? 1)!==floor) continue;
      if(item.building&&world.property.at(position.x,position.z)?.id!==item.building)continue;
      if(item.requiredFurniture&&!life.property.owned[item.apartment]?.[item.requiredFurniture])continue;
      if(item.kind==='propertyTV'&&!life.property.owned[item.apartment]?.tv)continue;
      if(item.kind==='jobPoint'&&item.jobPoint!==life.jobPoint())continue;
      if(item.kind==='industryWork'){const next=life.nextIndustryWork();if(next?.site!==item.siteId||next.stage!==item.stage)continue;}
      if(item.kind==='industryMachine'&&life.nextIndustryWork()?.site===item.siteId&&life.nextIndustryWork()?.stage==='process')continue;
      if(item.kind==='natureStop'&&(life.natureTarget?.areaId!==item.areaId||life.natureTarget?.index!==item.index))continue;
      if(item.kind==='townChest'&&life.foundChests.includes(item.id))continue;
      if(item.kind.startsWith('cart-')&&life.jobPoint()===item.kind.slice(5))continue;
      if(item.kind==='checkoutCart'&&life.jobPoint()==='cashDesk')continue;
      if((item.kind==='parkCollect' && !item.litter.visible) || (item.kind==='parkBin' && life.parkComplete)) continue;
      if(item.kind==='districtStop' && (life.adventure?.area!==item.area || life.adventure.index!==item.index)) continue;
      if(item.kind==='mother' && life.careStage===1) continue;

      if (item.kind.startsWith('shelf') && !item.prop.visible) continue;
      const d = Math.hypot(position.x - item.x, position.z - item.z);
      if (d > (item.range ?? 2.05) || d >= distance) continue;
      if(item.flight && [.25,.5,.75,1].some(t=>world.obstructed(
        THREE.MathUtils.lerp(position.x,item.x,t),THREE.MathUtils.lerp(position.z,item.z,t),floor))) continue;
      distance = d;
      winner = item;
    }
    return winner;
  }

  function atTaxiStop() {
    return mounted?.kind==='taxi' && life.trip && Math.hypot(position.x-life.trip.x,position.z-life.trip.z)<2.1;
  }
  function rearAccess(item) {
    // The whole boarding path outside the body must be clear.
    for(const side of [1,-1]){
      const door=item.rig.userData.doors.find(d=>d.row===1&&d.side===side);
      if(!door)continue;
      const safe=[1.55,1.95,2.35].every(x=>{
        const p=item.rig.localToWorld(new THREE.Vector3(side*x,0,-.58));
        return !world.obstructed(p.x,p.z,1)&&!world.vehicleAt(p.x,p.z);
      });
      if(safe)return door;
    }
    return null;
  }
  function passengerAnimation(item,boarding,door=rearAccess(item)){
    if(!door){showHint('taxiNoExit');return false;}
    const data=item.rig.userData,index=life.taxiTrips%data.riderCharacters.length,rider=data.riderCharacters[index];
    data.riders.forEach(a=>a.visible=false);data.rider=rider.avatar;
    animation={item,start:time,duration:boarding?1.9:2.15,passenger:true,boarding,door,rider};
    return true;
  }
  function offerTaxi(item){
    let door;
    life.taxiOffer(()=>Boolean(door=rearAccess(item)),()=>passengerAnimation(item,true,door));
  }
  function use() {
    if(storage.writable?.()===false)return showHint('saveConflict');
    if (life.open||animation) return;
    if(sportMode){if(sportMode.run.finished)endSport();else showHint('sportNext');return;}
    if(transitMode){if(transitMode.arrived)leaveTransit();else showHint('transportOnRoute');return;}
    if(marineMode){marineAction();return;}
    if (mounted) {
      if(flight?.payment) return;
      if(atTaxiStop()) {if(!taxiDropReady(Math.hypot(position.x-life.trip.x,position.z-life.trip.z),roadSpeed))return showHint('taxiStopFirst');keys.clear();stick.set(0,0);roadSpeed=0;passengerAnimation(mounted,false);return;}
      if(flight&&(!flight.arrived||(flight.role==='attendant'&&flight.served.size<mounted.passengers.length))) return showHint('flightFinishFirst');
      if(flight?.altitude>.15 || flight?.airborne) return showHint('landFirst');
      const leaving = mounted;
      let exitPoint=null;
      if(vehicleKinds.has(leaving.kind)) {
        const side=leaving.kind==='plane'?3.3:1.55;
        for(const [x,z] of [[side,0],[-side,0],[side,1.4],[-side,-1.4],[0,leaving.kind==='plane'?10:2.05],[0,leaving.kind==='plane'?-10:-2.05]]) {
          const p=leaving.rig.localToWorld(new THREE.Vector3(x,0,z));
          if(!world.obstructed(p.x,p.z,floor)&&!world.vehicleAt(p.x,p.z)){exitPoint=p;break;}
        }
        if(!exitPoint)return showHint('taxiNoExit');
      }
      if(leaving.rig?.userData.doors && exitPoint) {
        const local=leaving.rig.worldToLocal(exitPoint.clone());
        const door=leaving.rig.userData.doors.find(d=>d.row===0&&d.side===(local.x<0?-1:1));
        if(door) {
          animation={item:leaving,start:time,duration:1.25,vehicleExit:true,door,exitPoint};
          roadSpeed=0;
          return;
        }
      }
      if(leaving.kind==='sleep'&&time-(leaving.sleepStart??time)>2)life.completeNeed('sleep');
      if(leaving.kind==='bench'&&time-(leaving.restStart??time)>2)life.completeNeed('rest');
      if(flight) closeFlight();
      mounted = null;
      roadSpeed=0;
      position.y = 0;
      if (vehicleKinds.has(leaving.kind)) {
        leaving.rig.position.y = world.surfaceHeight(leaving.rig.position.x,leaving.rig.position.z);
        leaving.x = leaving.rig.position.x;
        leaving.z = leaving.rig.position.z;
        position.set(exitPoint.x,0,exitPoint.z);
        if(leaving.kind==='taxi') {
          leaving.rig.userData.rider.visible=false;
          leaving.rig.userData.rider.visible=Boolean(life.trip);
          life.parkTaxi(leaving);
        }
      } else {
        position.set(leaving.x, 0, leaving.z);
      }
      return;
    }
    if (animation || pendingPlane || television.open || life.open || !target) return;
    const item = target;
    const {kind} = item;
    if(item.sale){life.show('carShowroom',item);return;}
    if(item.life) {
      keys.clear();
      stick.set(0,0);
      life.show(kind,item);
    } else if(kind==='television') {
      keys.clear();
      stick.set(0,0);
      audio.pause();
      television.show(item.screen);
    } else if (kind==='plane'||kind==='airportDesk') {
      const origin=kind==='airportDesk'?item.airport:airports.reduce((best,a)=>Math.hypot(a.x-item.x,a.z-item.z)<Math.hypot(best.x-item.x,best.z-item.z)?a:best).id;
      openFlight(origin);
    } else if (kind === 'door' || kind === 'stairsUp' || kind === 'stairsDown') {
      if(item.flight&&world.familyStairBusy?.(item))return showHint('familyStairBusy');
      if(kind==='door')world.manualHomeDoor?.(item);
      animation={item,start:time,duration:kind==='door' ? .8 : 3.35, from:position.clone(), rotation:item.pivot?.rotation.y,closing:kind==='door'&&item.door.open};
      facing=Math.atan2(item.x-position.x,item.z-position.z);
    } else if (kind === 'listen') {
      keys.clear();stick.set(0,0);life.show('listen');
    } else if (vehicleKinds.has(kind) || seatKinds.has(kind)) {
      if(item.rig?.userData.doors) {
        const local=item.rig.worldToLocal(position.clone());
        const sides=local.x<0?[-1,1]:[1,-1];
        for(const side of sides) {
          const outside=item.rig.localToWorld(new THREE.Vector3(side*1.55,0,.22));
          if(world.obstructed(outside.x,outside.z,floor)||world.vehicleAt(outside.x,outside.z))continue;
          const door=item.rig.userData.doors.find(d=>d.row===0&&d.side===side);
          if(!door)continue;
          const distance=Math.hypot(position.x-outside.x,position.z-outside.z);
          if(distance>2.8)continue;
          // Do not walk through an obstacle to reach the door.
          if([.25,.5,.75].some(t=>world.obstructed(THREE.MathUtils.lerp(position.x,outside.x,t),THREE.MathUtils.lerp(position.z,outside.z,t),floor)||world.vehicleAt(THREE.MathUtils.lerp(position.x,outside.x,t),THREE.MathUtils.lerp(position.z,outside.z,t))))continue;
          animation={item,start:time,duration:1.55,vehicleEnter:true,door,outside,from:position.clone()};
          return;
        }
        return;
      }
      mounted = item;
      if(kind==='sleep')item.sleepStart=time;
      if(kind==='bench')item.restStart=time;
      if (vehicleKinds.has(kind)) {
        facing = item.rig.rotation.y;
        position.set(item.x, 0, item.z);
      }
      if (kind === 'swing') completed.add('swing');
      if(kind==='taxi'&&!life.trip) offerTaxi(item);

    } else {
      animation = {item, start:time, duration:kind==='shower'?2.2:kind==='washHands'?1.5:kind === 'slide' ? 1.35 : 1.05, origin:item.prop?.position.clone()};
      facing = Math.atan2((item.prop?.position.x ?? item.x) - position.x,(item.prop?.position.z ?? item.z) - position.z);
    }
  }

  function resize() {
    const {clientWidth, clientHeight} = viewport;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
  }

  const directions = {
    ArrowUp:'up', w:'up', ArrowDown:'down', s:'down',
    ArrowLeft:'left', a:'left', ArrowRight:'right', d:'right'
  };
  const orderName=kind=>text({water:'flightWater',pepsi:'flightPepsi',meal:'flightMeal'}[kind]);
  const orderText=items=>items.map(orderName).join(' + ');
  function openFlight(origin){
    const active=life.aviation.active;
    if(active&&active.from!==origin){showHint('flightResumeOrigin');return;}
    flightOrigin=origin;
    if(!parkAircraft(origin))return;
    pendingPlane=aircraft;life.flightPark(origin);
    flightPanel.hidden=false;clearTray.hidden=true;roles.hidden=false;
    flightTask.textContent=text('airport_'+origin)+' · '+text('chooseRole')+' · '+text('ticketPrice')+' '+life.flightFare();
    destinationSelect.setAttribute('aria-label',text('flightChooseDestination'));
    destinationSelect.replaceChildren();
    for(const a of airports.filter(a=>a.id!==origin)){
      const opt=document.createElement('option');opt.value=a.id;opt.textContent=text('airport_'+a.id);destinationSelect.append(opt);
    }
    if(active)destinationSelect.value=active.to;
    destinationSelect.disabled=Boolean(active);destinationSelect.hidden=false;
    for(const b of roles.querySelectorAll('[data-role]'))b.disabled=Boolean(active&&active.role!==b.dataset.role);
    flightButton.hidden=true;flightDepart.hidden=true;flightClose.hidden=false;
  }
  function closeFlight() {
    mounted.cabin.visible=false;
    mounted.shell.visible=true;
    mounted.payCoin.visible=false;
    mounted.payGoods.visible=false;
    orderOverlay.replaceChildren();
    orderLabels=[];
    flightPanel.hidden=true;flightDepart.hidden=true;destinationSelect.hidden=true;
    flightPanel.classList.remove('flight-pilot','flight-attendant');
    jumpControl.textContent=normalJump;
    flight=null;
  }
  function serviceTarget() {
    const z=flight.walk;
    const station=mounted.stations.find(place=>Math.abs(place.z-z)<.54);
    if(station) return {station};
    const passenger=mounted.passengers.find((passenger,index)=>!flight.served.has(index)&&Math.abs(passenger.z-z)<.59);
    return passenger ? {passenger} : {};
  }
  function syncFlight() {
    if(!flight) return;
    const role=flight.role;
    clearTray.hidden=true;
    let message,label;
    if(flight.arrived&&(role!=='attendant'||flight.served.size===mounted.passengers.length)){
      message=text('flightArrived')+' '+text('airport_'+flight.session.to);label=text('leave');
      flightButton.disabled=true;flightDepart.hidden=true;
    } else if(role==='attendant') {
      const {station,passenger}=serviceTarget();
      message=flight.served.size===mounted.passengers.length ? text('flightServiceDone') :
        passenger ? orderText(passenger.order) : station ? orderName(station.kind) : text('flightServiceGuide');
      if(flight.cargo.length) message+=' · '+text('flightTray')+' '+orderText(flight.cargo);
      label=station ? text('flightTake')+' '+orderName(station.kind) : passenger ? text('serve') : text('flightApproach');
      flightButton.disabled=Boolean(flight.payment)||(!station&&!passenger);
      clearTray.hidden=!station||flight.cargo.length===0||Boolean(flight.payment);
    } else {
      message=flight.started?text('flightRoute')+' '+text('airport_'+flight.session.to)+' · '+Math.round(flight.progress*100)+'٪':text('flightReady');
      if(role==='pilot'&&flight.started&&!flight.awaitLanding)message+=' · '+text('flightPilotSpeed');
      label=text(!flight.started?'takeoff':flight.awaitLanding?'land':'flightEnRoute');
      flightButton.disabled=flight.started&&!flight.awaitLanding;
    }
    if(!flight.arrived&&role==='attendant'){
      flightDepart.hidden=flight.started;
      message+=' · '+text('airport_'+flight.session.to)+' · '+Math.round(flight.progress*100)+'٪';
    }
    if(flightTask.textContent!==message) flightTask.textContent=message;
    if(flightButton.textContent!==label) flightButton.textContent=label;
    jumpControl.textContent=role==='pilot' ? label : normalJump;
  }
  function flightCommand() {
    if(!flight||flight.payment||(flight.arrived&&flight.role!=='attendant')) return;
    if(flight.role==='attendant') {
      const {station,passenger}=serviceTarget();
      if(station) {
        if(flight.cargo.length===4) return showHint('flightTrayFull');
        flight.cargo.push(station.kind);
        mounted.loadTray(flight.cargo);
      } else if(passenger) {
        const remaining=[...flight.cargo];
        for(const kind of passenger.order) {
          const index=remaining.indexOf(kind);
          if(index<0) return showHint('flightMissing');
          remaining.splice(index,1);
        }
        flight.cargo=remaining;
        mounted.loadTray(remaining);
        flight.payment={passenger,start:time};
        mounted.paymentGoods(passenger.order);
        mounted.payGoods.visible=true;
      }
    } else if(!flight.started)flight.started=true;
    else if(flight.awaitLanding){flight.awaitLanding=false;flight.landingApproved=true;}
    syncFlight();
  }
  for(const button of roles.querySelectorAll('[data-role]')) button.onclick=()=>{
    if(!pendingPlane)return;
    const session=life.startFlight(button.dataset.role,flightOrigin,destinationSelect.value);
    if(!session){flightTask.textContent=text('notEnough');return;}
    mounted=pendingPlane;
    pendingPlane=null;
    position.set(mounted.x,0,mounted.z);
    facing=mounted.rig.rotation.y;
    mounted.cabin.visible=true;
    mounted.shell.visible=false;
    mounted.tray.visible=false;
    const orders=cabinOrders(session.orderSeed);mounted.passengers.forEach((p,i)=>p.order=orders[i]);
    flight={role:session.role,session,airborne:false,altitude:0,walk:3.65,cargo:[],served:new Set(session.served),payment:null,started:false,arrived:false,progress:0,awaitLanding:false,landingApproved:false};
    destinationSelect.hidden=true;
    flightDepart.hidden=flight.role!=='attendant';
    if(flight.role==='attendant') {
      orderLabels=mounted.passengers.map(passenger=>{
        const label=document.createElement('span');
        label.textContent=orderText(passenger.order);
        orderOverlay.append(label);
        return label;
      });
    }
    roles.hidden=true;
    flightPanel.classList.toggle('flight-pilot',flight.role==='pilot');
    flightPanel.classList.toggle('flight-attendant',flight.role==='attendant');
    flightButton.hidden=false;
    flightClose.hidden=true;
    syncFlight();
  };
  flightButton.onclick=flightCommand;
  flightDepart.onclick=()=>{if(flight?.role==='attendant'&&!flight.started){flight.started=true;flightDepart.hidden=true;syncFlight();}};
  clearTray.onclick=()=>{
    if(flight?.role!=='attendant'||flight.payment||!serviceTarget().station) return;
    flight.cargo.pop();
    mounted.loadTray(flight.cargo);
    syncFlight();
  };
  flightClose.onclick=()=>{pendingPlane=null;flightPanel.hidden=true;destinationSelect.hidden=true;flightDepart.hidden=true;};
  const jumpButton = () => {
    if (flight?.role==='pilot') flightCommand();
    else if(sportMode){if(sportMode.run.finished)endSport();}
    else if(transitMode){if(transitMode.arrived)leaveTransit();}
    else if(marineMode){if(!marineDepth.hidden)marineDepth.click();}
    else if (!mounted && !animation && jump === 0) velocity = 5.8;
  };
  function toggleRun() {
    run = !run;
    byId('run').setAttribute('aria-pressed', String(run));
  }
  function turnView(amount) {
    viewAngle += amount;
    if (!mounted && !animation) look = Math.sign(amount) * .7;
  }
  function onKeyDown(event) {
    if (cityMenuOpen()||event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest?.('input,select,textarea,button,[contenteditable],dialog')) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (directions[key] || [' ', 'e', 'q', 'r', 'Shift'].includes(key)) event.preventDefault();
    keys.add(key);
    if (event.repeat) return;
    if (key === ' ') jumpButton();
    if (key === 'e') use();
    if (key === 'q') turnView(-Math.PI / 6);
    if (key === 'r') turnView(Math.PI / 6);
  }
  function bindCameraDrag() {
    let drag = null;
    viewport.addEventListener('pointerdown', event => {
      if (drag || event.button !== 0) return;
      drag = {id:event.pointerId, x:event.clientX, y:event.clientY};
      viewport.setPointerCapture(event.pointerId);
      viewport.classList.add('dragging');
    });
    viewport.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      viewAngle -= (event.clientX - drag.x) * .008;
      elevation = THREE.MathUtils.clamp(elevation + (event.clientY - drag.y) * .006, .14, 1.28);
      drag.x = event.clientX;
      drag.y = event.clientY;
    });
    const finish = event => {
      if (drag?.id !== event.pointerId) return;
      drag = null;
      viewport.classList.remove('dragging');
    };
    viewport.addEventListener('pointerup', finish);
    viewport.addEventListener('pointercancel', finish);
    viewport.addEventListener('lostpointercapture', finish);
  }

  function bindJoystick() {
    const pad = byId('joystick');
    let pointer = null;
    function update(event) {
      const bounds = pad.getBoundingClientRect();
      const radius = bounds.width * .28;
      const x = event.clientX - bounds.left - bounds.width / 2;
      const y = event.clientY - bounds.top - bounds.height / 2;
      const distance = Math.hypot(x, y);
      const scale = radius / Math.max(radius, distance);
      pad.style.setProperty('--stick-x', x * scale + 'px');
      pad.style.setProperty('--stick-y', y * scale + 'px');
      const strength = THREE.MathUtils.clamp((distance / radius - .13) / .87, 0, 1);
      stick.set(x, y).normalize().multiplyScalar(strength);
    }
    function reset() {
      pointer = null;
      stick.set(0, 0);
      pad.style.removeProperty('--stick-x');
      pad.style.removeProperty('--stick-y');
    }
    pad.onpointerdown = event => {
      if (pointer !== null || event.button !== 0) return;
      pointer = event.pointerId;
      pad.setPointerCapture(pointer);
      update(event);
    };
    pad.onpointermove = event => { if (event.pointerId === pointer) update(event); };
    pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = event => {
      if (event.pointerId === pointer) reset();
    };
    return reset;
  }

  function bindFullscreen() {
    const game = byId('game');
    const button = byId('fullscreen');
    const rememberSize = value => { try { localStorage.setItem('mh-rahhala-size', value); } catch {} };
    const isExpanded = () => game.classList.contains('is-expanded');
    function update() {
      const active = document.fullscreenElement === game || isExpanded();
      const label = text(active ? 'exitFullscreen' : 'fullscreen');
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', label);
      button.title = label;
      document.body.classList.toggle('city-expanded', isExpanded());
    }
    button.onclick = async event => {
      if (event.detail) button.blur();
      if (document.fullscreenElement === game) await document.exitFullscreen();
      else if (isExpanded()) { game.classList.remove('is-expanded'); rememberSize('small'); }
      else {
        try {
          if (!game.requestFullscreen) throw new Error('Fullscreen unavailable');
          await game.requestFullscreen();
          rememberSize('full');
        } catch {
          rememberSize('full');
          game.classList.add('is-expanded');
        }
      }
      update();
    };
    document.addEventListener('fullscreenchange', update);
    addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !isExpanded() || cityMenuOpen() || life.open || television.open) return;
      game.classList.remove('is-expanded');
      update();
    });
    let size='full';try{size=localStorage.getItem('mh-rahhala-size')||'full';}catch{}
    if(size==='full')game.classList.add('is-expanded');
    update();
  }

  function cityMenuOpen(){return byId('city-missions-panel').open||byId('city-more-panel').open;}
  function bindCityMenus(resetStick){
    for(const [trigger,id] of [['city-missions','city-missions-panel'],['city-more','city-more-panel']]){
      const button=byId(trigger),dialog=byId(id);
      button.onclick=()=>{if(dialog.open||life.open||television.open)return;keys.clear();resetStick();dialog.showModal();button.setAttribute('aria-expanded','true');};
      dialog.addEventListener('close',()=>{button.setAttribute('aria-expanded','false');keys.clear();resetStick();});
      dialog.addEventListener('click',event=>{
        const target=event.target.closest('button');
        if(target?.matches('[data-city-menu-close]')){dialog.close();return;}
        if(target?.matches('#daily-lesson,#daily-delivery,#daily-taxi,#daily-district,#daily-extra,#city-phone,#city-activities,#city-bank,#city-needs,#city-family,#city-wardrobe'))dialog.close();
        else if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}
      },true);
    }
  }
  function bindControls() {
    bindCameraDrag();
    byId('game').addEventListener('contextmenu', event => event.preventDefault());
    for (const button of document.querySelectorAll('[data-character]')) {
      button.onclick = () => {
        if (flight || pendingPlane || animation || mounted || life.open) return;
        select(button.dataset.character);
        button.blur();
      };
    }
    const resetStick = bindJoystick();
    bindCityMenus(resetStick);
    bindFullscreen();
    action.onclick = () => { use(); action.blur(); };
    byId('jump').onclick = event => { jumpButton(); event.currentTarget.blur(); };
    byId('run').onclick = event => { toggleRun(); event.currentTarget.blur(); };
    byId('look-left').onclick = event => { turnView(-Math.PI / 6); event.currentTarget.blur(); };
    byId('look-right').onclick = event => { turnView(Math.PI / 6); event.currentTarget.blur(); };
    addEventListener('keydown', onKeyDown);
    addEventListener('keyup', event => keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key));
    addEventListener('blur', () => { keys.clear(); resetStick(); });
    audio.addEventListener('error', () => showHint('soundError'));
    audio.addEventListener('playing',()=>completed.add('listen'));
    new ResizeObserver(resize).observe(viewport);
  }

  function move(x, z, flying = false) {
    const walkingBlocked=(x,z)=>world.obstructed(x,z,floor)||(floor===1&&(world.gradeBlocked(position.x,position.z,x,z)||(!mounted&&world.vehicleAt(x,z))));
    if (flying ? Math.abs(x) <= world.bounds.x : !walkingBlocked(x, position.z)) position.x = x;
    if (flying ? Math.abs(z) <= world.bounds.z : !walkingBlocked(position.x, z)) position.z = z;
  }

  function frame(now) {
    const wallDt=(now-(last||now))/1000;
    const dt = Math.min(wallDt, .05);
    last = now;
    time += dt;
    if(time-positionSavedAt>=5){positionSavedAt=time;savePosition();}
    const sleepAdvance=mounted?.kind==='sleep'&&(minute>=1200||minute<420);
    const clockMinutes=updateClock(dt,sleepAdvance);
    if(!document.hidden)life.updateNeeds(clockMinutes??0,mounted?.kind==='sleep'?'sleep':run?'running':'walking');
    if(sleepAdvance&&minute>=420&&minute<1200&&mounted?.kind==='sleep') {life.completeNeed('sleep');position.set(mounted.x,0,mounted.z);mounted=null;showHint('wakeUp');}
    const pressed = new Set([...keys].map(key => directions[key]));
    direction.set(stick.x + Number(pressed.has('right')) - Number(pressed.has('left')),
      stick.y + Number(pressed.has('down')) - Number(pressed.has('up')));
    if (direction.lengthSq() > 1) direction.normalize();
    if(teachingSeat&&(!classroomActive(life.schoolSession,teachingSeat.group,position,floor)||mounted||(!life.open&&!animation&&direction.lengthSq()>.01)||jump>.1))teachingSeat=null;
    const fast = run || keys.has('Shift');
    const driving = mounted && vehicleKinds.has(mounted.kind) && (!flight || flight.role==='pilot');
    const moving = direction.lengthSq() > 0 && (!mounted || driving) && !animation && !pendingPlane && !television.open && !life.open && !cityMenuOpen();
    if(flight) {
      if(flight.started&&!flight.arrived&&!flight.awaitLanding){
        const from=airports.find(a=>a.id===flight.session.from),to=airports.find(a=>a.id===flight.session.to);
        const configured=Number(text('flightRouteSpeed')),speed=(Number.isFinite(configured)&&configured>=5&&configured<=30?configured:12)*(Math.hypot(to.x-from.x,to.z-from.z)>250?4:1);
        const distance=Math.max(30,Math.hypot(to.x-from.x,to.z-from.z));
        const limit=flight.role==='pilot'&&!flight.landingApproved?.82:1;
        const cruise=flight.role==='pilot'?flightSpeed(speed,direction.y):speed;
        flight.progress=Math.min(limit,flight.progress+dt*cruise/distance);
        if(limit===.82&&flight.progress>=limit)flight.awaitLanding=true;
        const pose=routePose(from,to,flight.progress);
        position.set(pose.x,0,pose.z);flight.altitude=pose.y;facing=pose.angle;flight.airborne=flight.progress<1;
        if(flight.progress>=1){
          flight.arrived=true;flight.airborne=false;flight.altitude=0;
          mounted.x=to.x;mounted.z=to.z;facing=to.angle;
          // Attendants may finish serving after landing before receiving the completion wage.
          if(flight.role!=='attendant'||flight.served.size===mounted.passengers.length)life.flightFinish(flight.session.id);
          showHint('flightArrived');
        }
      }
      mounted.rig.position.set(position.x,flight.altitude,position.z);mounted.rig.rotation.y=facing;
      if(flight.role==='attendant'&&!flight.payment&&!life.open)flight.walk=THREE.MathUtils.clamp(flight.walk+direction.y*dt*3.35,-7.25,7.88);
      syncFlight();
    }
    const flying = Boolean(flight && flight.altitude>.4);
    if(transitMode){const t=transitMode,s=t.session;if(!life.open&&!cityMenuOpen()&&!t.arrived){const base=s.freight?Math.max(4,Math.min(30,Number(text('industryFreightSpeed'))||14))*(1-Math.max(-1,Math.min(1,direction.y))*.3):transportSpeed(s.mode,direction.y),cfg=s.freight?1:Number(text('transportSpeed_'+s.mode)),ratio=Number.isFinite(cfg)&&cfg>=.5&&cfg<=3?cfg:1;t.distance=Math.min(t.route.total,t.distance+dt*base*ratio);t.arrived=t.distance>=t.route.total;const p=transportPose(t.route,t.distance);position.set(p.x,0,p.z);facing=p.angle;}const statusText=(s.freight?text('industryFreightDriver')+' · '+text('industryProduct_'+s.product)+' × '+s.qty+' · '+text('industry_'+s.to):text('transportMode_'+s.mode)+' · '+text(stations.find(p=>p.id===s.to).title))+' · '+Math.round(t.distance/t.route.total*100)+'٪';if(transitStatus.textContent!==statusText)transitStatus.textContent=statusText;transitStop.textContent=text(s.freight?(t.arrived?'industryFreightUnload':'industryFreightExit'):(t.arrived?'transportArrive':'transportExit'));}
    if(sportMode&&!life.open&&!cityMenuOpen()){const s=sportMode,a=s.area;if(!s.run.finished&&a.id!=='wheel'&&moving){const dx=direction.x*Math.cos(viewAngle)+direction.y*Math.sin(viewAngle),dz=direction.y*Math.cos(viewAngle)-direction.x*Math.sin(viewAngle);const p=sportStep(a,position,dx*a.speed*dt,dz*a.speed*dt);position.set(p.x,0,p.z);facing=Math.atan2(dx,dz);step+=dt*10;}tickSport(s.run,position,dt,s.duration);const label=text(a.title)+' · '+(a.id==='wheel'?Math.min(100,Math.round(s.run.elapsed/s.duration*100))+'٪':s.run.index+' / '+a.points.length)+' · '+s.run.elapsed.toFixed(1)+' '+text('sportSeconds');if(sportStatus.textContent!==label)sportStatus.textContent=label;sportExit.textContent=text(s.run.finished?'sportFinish':'sportExit');}
    if (moving && !flight&&!transitMode&&!sportMode) {
      const dx = direction.x * Math.cos(viewAngle) + direction.y * Math.sin(viewAngle);
      const dz = direction.y * Math.cos(viewAngle) - direction.x * Math.sin(viewAngle);
      const speed = driving ? (flying ? 9 : 5.6) : fast ? 5.4 : 3.1;
      if(marineMode){const cfg=Number(text('seaSpeed_'+marineMode.mode)),base={boat:15,ship:11,diver:5,sub:12}[marineMode.mode],v=Number.isFinite(cfg)&&cfg>=2&&cfg<=25?cfg:base;const p=marineStep(position,dx*v*dt,dz*v*dt,marineMode.mode);position.set(p.x,0,p.z);facing=Math.atan2(dx,dz);}
      else if(driving && mounted.kind!=='plane') {
        const desired=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(desired-facing),Math.cos(desired-facing));
        const reverse=Math.abs(delta)>Math.PI*.75,heading=reverse?desired+Math.PI:desired;
        const turn=Math.atan2(Math.sin(heading-facing),Math.cos(heading-facing));
        const handling=roadHandling(mounted.kind,fast,life.carSpeed(mounted.carId),roadSpeed,dt);
        const angle=facing+THREE.MathUtils.clamp(turn,-dt*handling.turn,dt*handling.turn);
        roadSpeed=handling.speed;
        const travel=roadSpeed*dt*direction.length()*(reverse?-1:1);
        const mx=Math.sin(angle)*travel,mz=Math.cos(angle)*travel;
        const blocked=p=>world.vehicleBlocked(mounted,p)||world.gradeBlocked(position.x,position.z,p.x,p.z,.55);
        let next=sweep({x:position.x,z:position.z,angle:facing},mx,mz,angle,blocked);
        const impact=next.hit&&roadSpeed>2?Math.min(5,roadSpeed*.55):0;
        if(next.hit) {
          if(roadSpeed>6.5)next=sweep(next,-mx*.65,-mz*.65,next.angle,blocked);
          roadSpeed=0;
        }
        const distance=Math.hypot(next.x-position.x,next.z-position.z);
        position.set(next.x,0,next.z);facing=next.angle;
        if(mounted.carId){mounted.rig.position.x=position.x;mounted.rig.position.z=position.z;mounted.rig.rotation.y=facing;life.updateCar(mounted,distance,impact,dt);}
      } else {
        move(position.x + dx*speed*dt, position.z + dz*speed*dt, flying);
        facing = Math.atan2(dx,dz);
      }
      step += dt * (fast ? 13 : 8) * direction.length();
    }
    if(!moving)roadSpeed=0;
    if (velocity || jump) {
      jump = Math.max(0, jump + velocity*dt);
      velocity -= 17 * dt;
      if (!jump && velocity < 0) velocity = 0;
    }
    let posture = 0, seated=false;
    const avatar = character.avatar;
    avatar.visible=true;
    avatar.rotation.set(0, facing, 0);
    avatar.scale.setScalar(playerScale(life.selectedNeeds));
    avatar.position.set(position.x, world.floors.levels[floor]+jump+(floor===1?world.surfaceHeight(position.x,position.z):0), position.z);
    for (let i=0;i<2;i++) {
      const swing = moving && !driving ? Math.sin(step + i*Math.PI) : 0;
      character.arms[i].rotation.set(swing * .58,0,i===0?-.16:.16);
      character.elbows[i].rotation.set(0,0,0);
      character.elbows[i].rotation.x = moving && !driving ? -.23 - Math.max(0,-swing)*.38 : -.08;
      character.feet[i].position.z = -swing * .23;
      character.feet[i].position.y = .12 + Math.max(0,swing)*.09;
    }
    if (mounted) {
      posture = .37;
      character.arms[0].rotation.x = -.55;
      character.arms[1].rotation.x = -.55;
      character.elbows[0].rotation.x = -.62;
      character.elbows[1].rotation.x = -.62;
      if(flight) {
        mounted.rig.position.set(position.x,flight.altitude,position.z);
        mounted.rig.rotation.y=facing;
        const {role,walk}=flight;
        const exterior=flying && role==='pilot';
        mounted.shell.visible=exterior;
        mounted.cabin.visible=!exterior;
        avatar.visible=!exterior;
        if(role==='attendant') avatar.rotation.y=facing+(direction.y<0 ? Math.PI : 0);
        const spot=role==='pilot' ? [0,.89,7.56] : role==='passenger' ? [-1.01,.94,-4.53] : [0,.51,walk];
        avatar.position.copy(mounted.rig.localToWorld(goal.fromArray(spot)));
        avatar.scale.setScalar(.76);
        seated=role!=='attendant';
        if(role==='attendant') {
          const sway=Math.sin(time*10)*(flight.payment?0:Math.abs(direction.y));
          character.feet[0].position.z=sway*.23;
          character.feet[1].position.z=-sway*.23;
          character.arms[1].rotation.x=flight.cargo.length?-1.0:0;
          character.elbows[1].rotation.x=flight.cargo.length?-.54:0;
          mounted.cabin.worldToLocal(character.hand(hand));
          mounted.tray.position.copy(hand).add(goal.set(0,.04,.15));
          if(flight.payment) {
            const {passenger,start}=flight.payment;
            const progress=Math.min(1,(time-start)/1.2);
            passenger.rider.arms[1].rotation.x=-Math.sin(progress*Math.PI)*1.05;
            passenger.rider.arms[1].rotation.z=-passenger.side*.71*Math.sin(progress*Math.PI);
            passenger.rider.hand(goal);
            mounted.cabin.worldToLocal(goal);
            const handoff=Math.min(1,progress/.48);
            mounted.payGoods.position.copy(hand).lerp(goal,handoff);
            mounted.payGoods.visible=progress<.48;
            mounted.payCoin.visible=progress>=.48;
            mounted.payCoin.position.copy(goal).lerp(hand,Math.max(0,(progress-.48)/.52));
            mounted.payCoin.position.y+=Math.sin(progress*Math.PI)*.20;
            mounted.payCoin.rotation.z=progress*Math.PI*6;
            if(progress===1) {
              mounted.payCoin.visible=false;
              const index=mounted.passengers.indexOf(passenger);
              const paid=life.flightServe(flight.session.id,index);if(paid)flight.served.add(index);
              else{flight.cargo=[...flight.cargo,...passenger.order];mounted.loadTray(flight.cargo);}
              flight.payment=null;passenger.rider.arms[1].rotation.set(-.18,0,0);
              if(paid&&flight.arrived&&flight.served.size===mounted.passengers.length)life.flightFinish(flight.session.id);
              showHint(paid?'flightPaid':'saveConflict');
            }
          }
        }
      } else if (driving) {
        if(mounted.kind==='taxi'&&!animation?.passenger) {
          const data=mounted.rig.userData;
          if(life.trip && !data.rider.visible) {
            data.riderIndex=life.taxiTrips%data.riders.length;
            data.rider=data.riders[data.riderIndex];
          }
          data.rider.visible=Boolean(life.trip);
        }
        seated=true;
        mounted.rig.position.x = position.x;
        mounted.rig.position.z = position.z;
        mounted.rig.position.y = world.surfaceHeight(position.x,position.z);
        mounted.rig.rotation.y = facing;
        if(mounted.kind==='bike') {
          avatar.position.y=mounted.rig.position.y+.57;
          avatar.position.z-=.08;
          avatar.scale.setScalar(.66);
        } else {
          avatar.position.copy(mounted.rig.localToWorld(goal.set(-.36,.78,.22)));
          avatar.scale.setScalar(.48);
        }
      } else if(mounted.kind==='carousel' || mounted.kind==='seesaw') {
        seated=true;
        if(mounted.kind==='carousel') mounted.rig.rotation.y=time*1.5;
        else mounted.rig.rotation.z=Math.sin(time*2.8)*.23;
        avatar.position.copy(mounted.rig.localToWorld(goal.set(mounted.kind==='carousel'?.72:1.1,.17,0)));
        avatar.rotation.y=mounted.rig.rotation.y;
      } else if (mounted.kind === 'swing') {
        seated=true;
        mounted.rig.rotation.x = Math.sin(time*2.8)*.26;
        avatar.position.copy(mounted.rig.localToWorld(new THREE.Vector3(0,-2.02,.10)));
        avatar.position.y += .08;
        avatar.rotation.y = 0;
      } else {
        avatar.position.set(mounted.seatX, mounted.seatY ?? .66, mounted.seatZ);
        seated=mounted.kind!=='sleep';
        avatar.rotation.y = 0;
        if (mounted.kind === 'sleep') {
          posture = 0;
          avatar.rotation.x = -Math.PI/2;
          avatar.position.set(mounted.seatX,mounted.seatY??(world.floors.levels[floor]+.63),mounted.seatZ+.75);
        }
      }
    }
    if(teachingSeat&&!mounted){seated=true;avatar.position.set(teachingSeat.x,teachingSeat.y,teachingSeat.z);avatar.rotation.y=teachingSeat.angle;}
    if(sportMode){const s=sportMode,a=s.area,rig=world.sports.rigs[a.id],y=sportHeight(a,position);avatar.position.y=y;if(a.id==='wheel'){const t=s.run.elapsed/s.duration*Math.PI*2;avatar.position.set(a.x+6*Math.cos(t),8+6*Math.sin(t),a.z);seated=true;if(rig){rig.visible=true;rig.position.copy(avatar.position);}}else if(rig){rig.visible=true;rig.position.set(position.x,y,position.z);rig.rotation.y=facing;if(a.id==='carRace'||a.id==='horseRace'){seated=true;avatar.position.y+=a.id==='horseRace'?1.45:.72;avatar.scale.setScalar(.65);}if(a.id==='swim')avatar.position.y+=.15;}}
    if(transitMode){const rig=world.transport.rigs[transitMode.session.mode];rig.visible=true;rig.position.set(position.x,world.surfaceHeight(position.x,position.z),position.z);rig.rotation.y=facing;avatar.visible=false;}
    if(marineMode){const rig=world.marine.rigs[marineMode.mode];rig.visible=true;rig.position.set(position.x,marineMode.depth,position.z);rig.rotation.y=facing;avatar.visible=marineMode.mode!=='sub'&&marineMode.mode!=='diver';avatar.position.set(position.x,marineMode.depth+.65,position.z);if(avatar.visible)seated=true;}
    look *= Math.exp(-dt * 1.4);
    character.head.rotation.y = look;
    character.crouch(posture);
    character.seat(seated);
    if(seated && !driving && (!flight || flight.role==='passenger') && mounted?.kind!=='swing') {
      for(let i=0;i<2;i++) {
        character.arms[i].rotation.x=-.27;
        character.elbows[i].rotation.x=-.54;
      }
    }
    if (animation) {
      const {item,start,duration,from,rotation,origin}=animation;
      const phase=Math.min(1,(time-start)/duration);
      if(animation.work){
        const pose=animation.workKind?.startsWith('industry_')?machinePose(animation.workKind.slice(9),phase):workPose(animation.workKind,phase);character.arms[0].rotation.x=pose.left;character.arms[1].rotation.x=pose.right;character.elbows[1].rotation.x=pose.elbow;if(!teachingSeat)character.crouch(pose.bend);
        if(phase===1)queueMicrotask(animation.done);
      } else if(animation.propertyLift){
        const next=animation.next,fromY=world.floors.levels[floor],toY=world.floors.levels[next];
        const t=THREE.MathUtils.clamp((phase-.18)/.65,0,1);
        avatar.position.set(THREE.MathUtils.lerp(from.x,item.x,Math.min(1,phase/.18)),THREE.MathUtils.lerp(fromY,toY,t),THREE.MathUtils.lerp(from.z,item.z,Math.min(1,phase/.18)));
        if(phase===1){floor=next;position.set(item.x,0,item.z);}
      } else if(animation.passenger){
        const {door,rider,boarding}=animation,side=door.side;
        const t=THREE.MathUtils.clamp((phase-.22)/.58,0,1),walk=boarding?1-t:t;
        const open=Math.min(1,phase/.22,(1-phase)/.20);
        door.pivot.rotation.y=-side*1.12*open;
        const body=rider.avatar;body.visible=true;
        body.position.set(THREE.MathUtils.lerp(.36,side*2.35,walk),.78*(1-walk),-.58);
        body.scale.setScalar(THREE.MathUtils.lerp(.48,1,walk));
        body.rotation.y=walk>.55?side*(boarding?-Math.PI/2:Math.PI/2):0;
        rider.crouch(.37*(1-walk));rider.seat(walk<.45);
        if(walk>=.45)for(let i=0;i<2;i++){
          const stride=Math.sin((phase*9+i*.5)*Math.PI*2)*.13;
          rider.feet[i].position.y=.12+Math.max(0,stride);
          rider.feet[i].position.z=stride;
          rider.arms[i].rotation.x=-stride*2;
        }
        if(phase===1){
          door.pivot.rotation.y=0;
          if(!boarding){body.visible=false;life.parkTaxi({x:position.x,z:position.z,rig:item.rig});life.arriveTaxi();}
          else{body.position.set(.36,.78,-.58);body.rotation.y=0;rider.seat(true);}
        }
      } else if(animation.vehicleEnter||animation.vehicleExit) {
        const {door,vehicleEnter,exitPoint,outside}=animation;
        const side=door.side;
        const seat=item.rig.localToWorld(new THREE.Vector3(-.36,.78,.22));
        const open=Math.min(1,Math.max(0,(phase-.18)/.22),Math.max(0,(1-phase)/.22));
        door.pivot.rotation.y=-side*1.12*open;
        if(vehicleEnter) {
          if(phase<.35) {
            avatar.position.copy(from).lerp(outside,Math.min(1,phase/.35));
            avatar.rotation.y=Math.atan2(outside.x-from.x,outside.z-from.z);
            avatar.scale.setScalar(1);character.crouch(0);character.seat(false);
          } else {
            const t=THREE.MathUtils.clamp((phase-.35)/.47,0,1);
            avatar.position.copy(outside).lerp(seat,t);
            avatar.scale.setScalar(THREE.MathUtils.lerp(1,.48,t));
            avatar.rotation.y=item.rig.rotation.y;
            character.crouch(.37*t);character.seat(t>.5);
          }
          if(phase===1) {
            mounted=item;roadSpeed=0;facing=item.rig.rotation.y;
            position.set(item.rig.position.x,0,item.rig.position.z);
            if(item.kind==='taxi'&&!life.trip){const boarded=item;queueMicrotask(()=>offerTaxi(boarded));}
          }
        } else {
          const t=THREE.MathUtils.clamp((phase-.28)/.52,0,1);
          avatar.position.copy(seat).lerp(exitPoint,t);
          avatar.scale.setScalar(THREE.MathUtils.lerp(.48,1,t));
          avatar.rotation.y=item.rig.rotation.y;
          character.crouch(.37*(1-t));character.seat(t<.5);
          if(phase===1) {
            mounted=null;roadSpeed=0;
            item.x=item.rig.position.x;item.z=item.rig.position.z;
            position.set(exitPoint.x,0,exitPoint.z);
            if(item.kind==='taxi'){item.rig.userData.rider.visible=Boolean(life.trip);life.parkTaxi(item);}
            if(item.carId)life.parkCar(item);
          }
        }
      } else if(item.kind==='slide') {
        avatar.position.set(item.x,Math.max(0,1.8*(1-phase)),item.z+phase*3.1);
        avatar.rotation.y=0;
      } else if(item.flight) {
        const start=stairPoint(item,0), end=stairPoint(item,1);
        const climb=THREE.MathUtils.clamp((phase-.16)/.75,0,1);
        const sample=stairPoint(item,climb);
        if(phase<.16) {
          const approach=phase/.16;
          const align=Math.min(1,approach*1.7);
          const enter=Math.max(0,(approach-.59)/.41);
          avatar.position.set(THREE.MathUtils.lerp(from.x,start.x,align),start.y,
            THREE.MathUtils.lerp(THREE.MathUtils.lerp(from.z,item.z,align),start.z,enter));
        } else if(phase>.91) {
          const leave=(phase-.91)/.09;
          const opposite=item.descending?item.flight.end:item.flight.start;
          const landingZ=end.z+Math.sign(end.z-opposite)*.46;
          avatar.position.set(end.x,end.y,THREE.MathUtils.lerp(end.z,landingZ,leave));
          if(phase===1) {
            floor=item.next;
            position.set(end.x,0,landingZ);
          }
        } else avatar.position.set(sample.x,sample.y,sample.z);
        facing=end.z>start.z?0:Math.PI;
        avatar.rotation.y=facing;
        for(let i=0;i<2;i++) {
          const stride=Math.sin((phase*16+i*.5)*Math.PI*2);
          character.feet[i].position.y=.12+Math.max(0,stride)*.16;
          character.feet[i].position.z=stride*.14;
          character.arms[i].rotation.x=-stride*.27;
        }
      } else if(item.kind==='door') {
        item.pivot.localToWorld(goal.set(item.width-.25,1.04,.13));
        if(phase<.28) {
          const dx=goal.x-position.x, dz=goal.z-position.z;
          const distance=Math.hypot(dx,dz);
          if(distance>.70) {
            const stride=Math.min(dt*4.8,distance-.70)/distance;
            move(position.x+dx*stride,position.z+dz*stride);
            avatar.position.set(position.x,world.floors.levels[floor],position.z);
          }
          avatar.rotation.y=facing=Math.atan2(dx,dz);
        }
        character.hand(hand);
        character.reach(hand.lerp(goal,Math.min(1,phase*4,(1-phase)*6)));
        item.pivot.rotation.y=THREE.MathUtils.lerp(rotation,animation.closing?(item.closedAngle??0):item.openAngle,THREE.MathUtils.clamp((phase-.25)/.7,0,1));
        if(phase===1) {item.door.open=!animation.closing;world.releaseHomeDoor?.(item,time);showHint(item.title);}
      } else if(item.kind==='washHands'||item.kind==='shower') {
        // Fully clothed, brief hygiene animation; no exposed body or bathing scene.
        character.arms.forEach((arm,i)=>arm.rotation.x=-.55+Math.sin(phase*12+i)*.18);
        character.elbows.forEach(elbow=>elbow.rotation.x=-.72);
      } else if(item.prop) {
        if(item.kind==='shelfLow') character.crouch(.45*Math.sin(phase*Math.PI));
        if(item.kind==='shelfHigh') avatar.position.y+=.17*Math.sin(phase*Math.PI);
        if(phase<.3 && origin) {
          const dx=origin.x-position.x, dz=origin.z-position.z;
          const distance=Math.hypot(dx,dz);
          if(distance>.55) {
            const stride=Math.min(dt*3.8,distance-.55)/distance;
            move(position.x+dx*stride,position.z+dz*stride);
            avatar.position.x=position.x;
            avatar.position.z=position.z;
          }
        }
        const feeding=item.kind==='eat'||item.kind==='drink';
        const carry=phase>.3;
        if(feeding && carry) {
          character.head.localToWorld(goal.set(.06,-.13,.33));
          goal.lerp(origin,THREE.MathUtils.clamp((phase-.78)/.20,0,1));
        } else goal.copy(origin);
        character.hand(hand);
        character.reach(hand.lerp(goal,Math.min(1,phase*4,(1-phase)*7)));
        if(carry) item.prop.position.copy(character.hand(hand));
        if(phase===1) item.prop.position.copy(origin);
      }
      if(phase===1) {
        if(['eat','drink','washHands','shower'].includes(item.kind)) {life.completeNeed(animation.needAction??item.kind);showHint('needRestored');}
        if(item.kind==='slide') position.set(item.x,0,item.z+3.1);
        if(item.kind.startsWith('shelf')) {
          item.prop.visible=false;
          completed.add('shop');
          showHint(item.product ?? 'take');
        }
        animation=null;
      }
    }
    const cfgNumber=(key,fallback,min,max)=>{
      const n=Number(String(text(key)??'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
      return Number.isFinite(n)&&n>=min&&n<=max?n:fallback;
    };
    world.updateTraffic(dt,floor===1&&!vehicleKinds.has(mounted?.kind)?position:null,Math.floor(cfgNumber('trafficCount',8,0,12)),cfgNumber('trafficSpeed',4,1,8));
    target = nearest();
    const taxiDestination=mounted?.kind==='taxi' ? life.trip : null;
    const route=life.adventure;
    const checkpoint=route && world.items.find(item=>item.kind==='districtStop'&&item.area===route.area&&item.index===route.index);
    const jobMarker=floor===1&&world.items.find(i=>i.kind==='jobPoint'&&i.jobPoint===life.jobPoint());
    const nav=life.navigation(facing),navHud=byId('city-navigation');
    navHud.hidden=!nav||nav.arrived;
    if(nav?.arrived)showHint('navigationArrived');
    if(nav&&!nav.arrived){const label=text(nav.title)+' · '+Math.round(nav.distance)+' '+text('navigationUnit');const name=navHud.querySelector('span:last-child');if(name.textContent!==label)name.textContent=label;navHud.querySelector('span:first-child').style.transform='rotate('+nav.bearing+'rad)';}
    const markerPoint=(sportMode?.area.points[sportMode.run.index]??null) ?? taxiDestination ?? jobMarker ?? (floor===1?life.natureTarget:null) ?? (nav&&!nav.arrived&&floor===1?nav:null) ?? target ?? (floor===1 && life.trip ? life.taxiLocation : null) ?? (floor===1?checkpoint:null);
    world.marker.visible=Boolean(markerPoint&&!marineMode&&!transitMode&&(!sportMode||!sportMode.run.finished&&sportMode.area.id!=='wheel'));
    if (markerPoint) {
      const point=markerPoint;
      world.marker.position.set(point.x,world.floors.levels[floor]+.10+(floor===1?world.surfaceHeight(point.x,point.z):0),point.z);
    }
    const label = atTaxiStop() ? 'dropTaxi' : mounted ? (vehicleKinds.has(mounted.kind) ? 'leave' : 'stand') :
      target?.kind === 'door' && target.door.open ? 'closeDoor' : target?.kind ?? 'action';
    const labelText = sportMode?text(sportMode.run.finished?'sportFinish':'sportNext'):target?.familyMember&&target.activity?text('familyMember_'+target.familyMember)+' · '+text('familyActivity_'+target.activity):target?.kind==='industryWork'?text('industryStage_'+target.stage)+' · '+text('industryCareer_'+target.siteId):target?.kind==='industryDock'||target?.kind==='industryMachine'?text(target.kind)+' · '+text('industry_'+target.siteId):target?.kind==='animalPen'?text('animal_'+target.speciesId):target?.kind==='animalService'?text(target.serviceId==='vet'?'animalVet':'animalMarket'):target?.kind==='sportStart'?text('sport_'+target.sportId):transitMode?text(transitMode.arrived?'transportArrive':'transportOnRoute'):target?.kind==='transportStation'?text('transportStation'):marineMode?text(['diver','sub'].includes(marineMode.mode)&&findSpecies(position.x,position.z,marineMode.depth)?'seaObserve':'seaDock'):target?.kind==='seaPort'?text('seaHarbor'):target?.kind==='natureStop'?text('natureStep_'+target.step):target?.kind==='natureStart'?text('nature_'+target.areaId):target?.kind==='jobPoint'?text('jobPoint_'+target.jobPoint):target?.kind==='jobDesk'?text('job_'+target.jobKind):target?.sale&&!mounted?text('carShowroom'):label.startsWith('cart-') ? text('cartAdd')+' '+text(label.slice(5)) : label==='teach'&&target?.group ? text('teach')+' · '+text(target.group) : text(label);
    if (lastAction !== labelText || action.textContent !== labelText) {
      action.textContent = labelText;
      lastAction = labelText;
    }
    action.disabled = Boolean(animation || pendingPlane) || (!target && !mounted&&!marineMode&&!transitMode&&!sportMode);
    if (now > hintUntil) status.textContent = '';
    updateMission();
    life.updateMap();
    updateMother(dt);
    world.classroom?.update(life.schoolSession,time,life.schoolSettings(),position,floor);
    world.updateFamily?.(minute,time,life.selectedNeeds,dt,position,floor,life.careStage,mounted,{speed:Math.max(.3,Math.min(1.5,Number(text('familyWalkSpeed'))||.8)),wait:Math.max(2,Math.min(25,Number(text('familyWaitSeconds'))||7)),doorWait:Math.max(2,Math.min(20,Number(text('familyDoorWait'))||5)),stairSeconds:Math.max(3,Math.min(10,Number(text('familyStairSeconds'))||5)),activitySeconds:Math.max(4,Math.min(45,Number(text('familyActivitySeconds'))||12))},animation);
    world.farm.update(life.farmView(),time,Math.hypot(position.x+91,position.z-12)<75);
    world.supermarketWork?.update(life.job,time,Math.hypot(position.x-32,position.z+11)<25,life.jobSales);
    const workKind=animation?.workKind;workTools.visible=Boolean(animation?.work&&['plant','water','harvest','feed','collect'].includes(workKind));
    if(workTools.visible){watering.visible=workKind==='water';trowel.visible=workKind==='plant';basket.visible=!watering.visible&&!trowel.visible;character.hand(hand);workTools.position.copy(hand);workTools.rotation.set(workKind==='water'?.6:0,facing,0);}
    const carried=life.carriedJobItem();workCargo.visible=Boolean(carried&&!mounted&&!flight&&!workTools.visible);
    if(workCargo.visible){if(!animation){character.arms[1].rotation.x=-.85;character.elbows[1].rotation.x=-.65;}workCargo.material.color.setHex({milk:0xe3eaf0,rice:0xe1c999,apples:0xb95346,soap:0x79aeb1,bread:0xc99152,book:0x668ca5,parcel:0xbc946b}[carried]??0xc89e6b);character.hand(hand);workCargo.position.copy(hand);workCargo.position.y+=.13;workCargo.rotation.y=facing;}
    const serviceButton=byId('city-car-service'),carHud=byId('city-car-hud'),car=mounted?.carId&&life.carInfo(mounted.carId),bay=car&&world.serviceAt(position.x,position.z);
    serviceButton.hidden=!bay;carHud.hidden=!car;
    if(car){const value=text('garage_fuel')+' '+Math.round(car.fuel)+'٪ · '+text('garage_condition')+' '+Math.round(car.condition)+'٪';if(carHud.textContent!==value)carHud.textContent=value;}
    if(bay){serviceButton.textContent=text(bay.title);serviceButton.onclick=()=>{if(!animation&&mounted?.carId){keys.clear();stick.set(0,0);roadSpeed=0;life.parkCar(mounted);life.garagePanel(bay.kind,mounted.carId);}};}
    const inSupermarket=position.x>27.6 && position.x<36.4 && position.z>-14.5 && position.z<-7.5;
    if(life.cart) {
      world.cartRig.visible=inSupermarket && !mounted;
      world.cartRig.position.set(position.x+Math.sin(facing)*.73,0,position.z+Math.cos(facing)*.73);
      world.cartRig.rotation.y=facing;
    } else {
      world.cartRig.visible=true;
      world.cartRig.position.set(34.8,0,-8.45);
      world.cartRig.rotation.y=0;
    }
    const indoorsEligible=!flight&&!driving&&!vehicleKinds.has(mounted?.kind);
    const apartmentBuilding=indoorsEligible?world.property.at(position.x,position.z):null;
    world.property.update(life.property,position,floor,animation?.propertyLift?animation.next:null);
    const insideHouse=indoorsEligible&&position.x>-15.2 && position.x<-2.8 && position.z<-5.55 && position.z>-15.7;
    const interior=indoorsEligible&&floor===1?world.interiors.find(room=>Math.abs(position.x-room.x)<4.42 && Math.abs(position.z-room.z)<3.55):null;
    world.updateRoofs({x:position.x,z:position.z,floor,airborne:Boolean(flight),vehicle:vehicleKinds.has(mounted?.kind)});
    const transition=animation?.item.flight ? animation.item : null;
    world.floors.update(floor,insideHouse,transition);
    world.facade.visible=!insideHouse||floor===3;
    world.house.visible=floor!==0 || transition?.next===1;
    const orbitRadius = sportMode?(sportMode.area.id==='wheel'?11:8):transitMode?12:marineMode?(marineMode.mode==='ship'?11:6):flight ? (flight.role==='pilot'?flying?21:2.45:2.65) : floor===0 ? 2.7 : insideHouse || interior || apartmentBuilding ? 4.8 : 7.8;
    environment.update(dt,wallDt,time,position,Boolean(insideHouse||interior||apartmentBuilding||flight),!audio.paused||television.open||life.open);
    world.updatePedestrians?.(dt,time,position,environment.quality);world.towns.update(dt,time,position,environment.quality,life.foundChests);
    world.outerWorld.update(position,environment.quality);world.outerWorld.updateIndustry?.(position,time,life.industryView(),animation?.work&&animation.item.kind==='industryWork'?{site:animation.item.siteId,stage:animation.item.stage,phase:Math.min(1,(time-animation.start)/animation.duration)}:null);world.animals.update(life.animalView(),time);updateMiniMap();
    const cameraElevation = (insideHouse && floor<3)||interior ? Math.min(elevation,.37) : elevation;
    const orbitDepth = Math.cos(cameraElevation) * orbitRadius;
    if(transitMode)lookTarget.set(position.x,world.surfaceHeight(position.x,position.z)+1.3,position.z);
    else if(marineMode)lookTarget.set(position.x,marineMode.depth+.4,position.z);
    else if(flying && flight.role==='pilot') lookTarget.set(position.x,flight.altitude+1,position.z);
    else if(flight) lookTarget.copy(avatar.position).y+=.35;
    else lookTarget.set(avatar.position.x,avatar.position.y-jump+1,avatar.position.z);
    desiredCamera.set(lookTarget.x + Math.sin(viewAngle)*orbitDepth,
      lookTarget.y + Math.sin(cameraElevation)*orbitRadius, lookTarget.z + Math.cos(viewAngle)*orbitDepth);
    if(flight && !(flying&&flight.role==='pilot')) {
      mounted.rig.worldToLocal(desiredCamera);
      desiredCamera.x=THREE.MathUtils.clamp(desiredCamera.x,-1.27,1.27);
      desiredCamera.y=THREE.MathUtils.clamp(desiredCamera.y,1.80,2.75);
      desiredCamera.z=THREE.MathUtils.clamp(desiredCamera.z,-8.55,8.6);
      mounted.rig.localToWorld(desiredCamera);
      camera.position.copy(desiredCamera);
    } else {
      // Move the camera in front of solid walls instead of through them.
      scene.updateMatrixWorld();
      cameraDirection.subVectors(desiredCamera,lookTarget);
      const distance=cameraDirection.length();
      if(distance>.25) {
        cameraDirection.divideScalar(distance);
        cameraRay.set(lookTarget,cameraDirection);
        cameraRay.far=distance;
        const visible=mesh=>{for(let p=mesh;p;p=p.parent)if(!p.visible)return false;return true;};
        const nearbyWalls=world.cameraWalls.filter(mesh=>{const e=mesh.matrixWorld.elements;return Math.abs(e[12]-lookTarget.x)<distance+12&&Math.abs(e[14]-lookTarget.z)<distance+12&&visible(mesh);});
        const hit=cameraRay.intersectObjects(nearbyWalls,false).find(h=>h.distance>.06);
        if(hit)desiredCamera.copy(lookTarget).addScaledVector(cameraDirection,Math.max(.24,hit.distance-.20));
        if(hit&&camera.position.distanceTo(lookTarget)>desiredCamera.distanceTo(lookTarget))camera.position.copy(desiredCamera);
        else camera.position.lerp(desiredCamera,1-Math.exp(-dt*7));
      }
    }
    if(insideHouse && floor<3 && !transition) camera.position.y=Math.min(camera.position.y,world.floors.levels[floor+1]-.36);
    if(insideHouse && transition) camera.position.y=Math.min(camera.position.y,avatar.position.y+1.88);
    if(interior)camera.position.y=Math.min(camera.position.y,2.65);
    if(apartmentBuilding)camera.position.y=Math.min(camera.position.y,avatar.position.y+2.55);
    if(marineMode&&marineMode.depth<0)camera.position.y=Math.max(-7.5,Math.min(-.55,camera.position.y));
    else if(!flight&&floor===1)camera.position.y=Math.max(camera.position.y,world.surfaceHeight(camera.position.x,camera.position.z)+.55);
    camera.lookAt(lookTarget);
    if((insideHouse || interior) && !flight) {
      scene.updateMatrixWorld();
      const partitions=(insideHouse ? [world.house,...world.floors.groups] : interior.occluders).filter(group=>group.visible);
      for(const height of [.45,1,1.52]) {
        sightPoint.copy(avatar.position).y+=height;
        sight.subVectors(sightPoint,camera.position);
        cameraRay.far=sight.length()-.13;
        cameraRay.set(camera.position,sight.normalize());
        for(const hit of cameraRay.intersectObjects(partitions,true)) {
          const mesh=hit.object;
          if(mesh.visible && (mesh.geometry.parameters?.height>.58 || interior?.occluders.includes(mesh))) blockedView.add(mesh);
        }
      }
    }
    for(const mesh of blockedView) mesh.visible=false;
    const diving=marineMode&&marineMode.depth<0,oldFog=scene.fog.color.clone(),oldNear=scene.fog.near,oldFar=scene.fog.far;if(diving){scene.fog.color.setHex(0x367d94);scene.fog.near=5;scene.fog.far=25;renderer.setClearColor(0x367d94);}
    renderer.render(scene,camera);
    if(diving){scene.fog.color.copy(oldFog);scene.fog.near=oldNear;scene.fog.far=oldFar;renderer.setClearColor(oldFog);}
    for(const mesh of blockedView) mesh.visible=true;
    blockedView.clear();
    if(flight?.role==='attendant') mounted.passengers.forEach((passenger,index)=>{
      const label=orderLabels[index];
      projected.set(passenger.side*1.01,2.32,passenger.z);
      mounted.rig.localToWorld(projected);
      projected.project(camera);
      label.hidden=flight.served.has(index)||Math.abs(flight.walk-passenger.z)>4.4||
        projected.z<0||projected.z>1||Math.abs(projected.x)>.88||Math.abs(projected.y)>.91;
      if(!label.hidden) {
        label.style.left=(projected.x+1)*50+'%';
        label.style.top=(1-projected.y)*50+'%';
      }
    });
    for (const pin of pins) {
      projected.copy(pin.point).project(camera);
      const visible = !flight && !insideHouse && !interior && projected.z < 1 && Math.abs(projected.x) < .91 &&
        Math.abs(projected.y) < .9 && pin.point.distanceTo(camera.position) < 35;
      pin.element.hidden = !visible;
      if (visible) {
        pin.element.style.left = (projected.x + 1) * 50 + '%';
        pin.element.style.top = (1 - projected.y) * 50 + '%';
      }
    }
    requestAnimationFrame(frame);
  }

  select(avatarIds.includes(life.selectedNeeds)?life.selectedNeeds:'mohammad');
  bindControls();
  resize();
  camera.position.set(position.x,3.9,position.z+7.25);
  requestAnimationFrame(frame);
}

initialize().catch(error=>{
  console.error(error);
  status.textContent=text('failed');
});
