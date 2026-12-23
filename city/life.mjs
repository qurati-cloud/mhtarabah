import {sites as industrySites,raw as industryRaw,prices as industryPrices,products as industryProducts,industryPlaces,route as industryRoute,cleanIndustry,load as industryLoad,deliver as industryDeliver,produce as industryProduce,sell as industrySell,rank as industryRank,supplier as industrySupplier,buySupply as industryBuySupply,recordFinance as industryRecordFinance,startShift,advanceShift,cancelShift,nextShift,machineKinds,shiftPoints,freightDock,freightSession,finishFreight as completeFreight} from './industry.mjs?v=360-rahhala';
import {animalSpecies,animalServices,animalPlaces,animalProducts,capacity,cleanAnimals,adoptAnimal,renameAnimal,careAnimal,collectAnimal,breedAnimal,sellAnimalProduct} from './animals.mjs?v=363-rahhala';
import {sportSites,sportDestinations,cleanSports,recordSport} from './sport.mjs?v=352-rahhala';
import {stations,transportModes,cleanTransport,beginTransport,finishTransport,cargoFor,transportRoute} from './transport.mjs?v=351-rahhala';
import {ports,modes,species,cleanMarine,discoverSea,visitPort,coast,islands} from './marine.mjs?v=370-rahhala';
import {towns as townAreas,townTitles,chests,cleanTowns,openChest} from './towns.mjs?v=370-rahhala';
import {natureAreas,naturePoints,cleanNature,startNature,nextNature,natureTarget} from './nature.mjs?v=370-rahhala';
import {river,lake} from './terrain.mjs?v=370-rahhala';
import {mapMode,mapExtent,outerRoads,insideCore} from './atlas.mjs?v=347-rahhala';
import {dailyPlan,cleanDaily,recordDaily,claimDaily,guidance} from './daily.mjs?v=341-city';
import {airports,cleanAviation,beginAviation,serveAviation,finishAviation} from './aviation.mjs?v=351-rahhala';
import {cleanProperty,buyApartment,buyFurniture,placeFurniture,removeFurniture,moveHome} from './property-state.mjs?v=339-city';
import {jobRank,cleanJobs,beginJob,advanceJob,completeJob,makeJobPlan,makeSale,validChange,carriedJobItem,lessonQuestion} from './jobs.mjs?v=348-rahhala';
import {cleanGarage,buyVehicle,driveVehicle,serviceVehicle,carSpeed} from './garage-state.mjs?v=337-city';
import {cleanFarm,cropStage,plant,water,harvest,feed,collect,sellStock,farmContractOffer,acceptFarmContract,fulfillFarmContract} from './farm-state.mjs?v=366-rahhala';
import {avatarIds,outfitDefaults,cleanOutfit,familyTasks,familyDone,finishFamily} from './family.mjs?v=358-rahhala';
import {newNeeds,tickNeeds,restoreNeeds} from './needs.mjs?v=333-city';
import {loadRoadLessons,nextLesson,numberSetting,loadQuranCatalog} from './education.mjs?v=328-city';
import {districts,cityRoads} from './districts.mjs?v=331-city';
import {mountLessons} from './lesson.mjs?v=343-city';
const cityDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Beirut',year:'numeric',month:'2-digit',day:'2-digit'});
const today=()=>cityDate.format(new Date());
function dailyDistrict(day) {
  const dayIndex=Date.parse(day)/86_400_000;
  return districts[((dayIndex%districts.length)+districts.length)%districts.length];
}
const storageKey='mh-city-life-v1';
const number=new Intl.NumberFormat('ar', {numberingSystem:'arab'});
const amounts=[5,10,20];
const legacyTaxiRoutes=[
  {title:'school',x:-26,z:-11.35},
  {title:'clinic',x:-21,z:-24.8},
  {title:'supermarket',x:31,z:-6},
  {title:'park',x:-10,z:6.3}
];
const taxiRoutes=[...legacyTaxiRoutes,
  {title:'bakery',x:-20,z:13.4},
  {title:'bookshop',x:20,z:16.7},
  {title:'pharmacy',x:-12,z:-23.9},
  {title:'clothing',x:17,z:-23.9},
  {title:'mosque',x:9,z:18.2},
  {title:'harbor',x:-111,z:79,long:true},
  {title:'farm',x:-111,z:-8,long:true},
  {title:'museum',x:111,z:-79,long:true},
  {title:'market',x:55,z:-50,long:true}
];
const sales=[
  {total:80,paid:100,stock:[4,1,0]},
  {total:65,paid:100,stock:[2,1,1]},
  {total:45,paid:50,stock:[2,1,0]},
  {total:35,paid:50,stock:[1,2,0]}
];
const purchases={
  grocer:[['apples',15],['rice',20],['milk',10],['soap',10]],
  clothing:[['coat',25],['scarf',15]],
  bakery:[['breadItem',10]],
  bookshop:[['notebook',12]]
};
const lessons={
  young:[['hygieneQuestion',['washHands','leaveHands','wipeClothes'],0],['libraryQuestion',['tearPage','returnBook','throwBook'],1]],
  adult:[['budgetQuestion',['coins15','coins30','coins20'],2],['careQuestion',['shareMedicine','askDoctor','guessDose'],1]]
};

function loadState(storage) {
  const initial={money:0,sales:0,graded:0,inventory:{},care:0,delivered:0,deliveryDay:"",districtWins:{},completedActivities:[],taxiTrips:0,taxiActive:false,taxiDay:"",taxiRoute:null,taxiPark:null,schoolSeen:[],schoolSession:null,farm:cleanFarm(null),garage:cleanGarage(null),jobs:cleanJobs(null),property:cleanProperty(null),aviation:cleanAviation(null),daily:cleanDaily(null,today()),nature:cleanNature(null),marine:cleanMarine(null),transport:cleanTransport(null),sports:cleanSports(null),animals:cleanAnimals(null),industry:cleanIndustry(null),towns:cleanTowns(null),ledger:[]};
  try {
    const saved=JSON.parse(storage.getItem(storageKey));
    if(saved && typeof saved==='object') {
      for(const key of ['money','sales','graded','delivered','taxiTrips']) {
        if(Number.isSafeInteger(saved[key]) && saved[key]>=0) initial[key]=saved[key];
      }
      for(const area of districts) if(typeof saved.districtWins?.[area.id]==="string") initial.districtWins[area.id]=saved.districtWins[area.id];
      if(Array.isArray(saved.schoolSeen))initial.schoolSeen=saved.schoolSeen.filter(v=>typeof v==='string').slice(0,1000);
      const lesson=saved.schoolSession;
      if(lesson&&typeof lesson.phrase==='string'&&['young','adult'].includes(lesson.group)&&[0,1,2,3].includes(lesson.stage)&&Number.isFinite(lesson.started))initial.schoolSession=lesson;
      initial.farm=cleanFarm(saved.farm);
      initial.garage=cleanGarage(saved.garage);
      initial.jobs=cleanJobs(saved.jobs);
      initial.property=cleanProperty(saved.property);
      initial.aviation=cleanAviation(saved.aviation);
      initial.daily=cleanDaily(saved.daily,today());initial.nature=cleanNature(saved.nature);initial.marine=cleanMarine(saved.marine);initial.transport=cleanTransport(saved.transport);initial.sports=cleanSports(saved.sports);initial.animals=cleanAnimals(saved.animals);initial.industry=cleanIndustry(saved.industry);initial.towns=cleanTowns(saved.towns);
      if(Array.isArray(saved.ledger))initial.ledger=saved.ledger.filter(e=>e&&Number.isSafeInteger(e.amount)&&typeof e.reason==='string'&&Number.isFinite(e.at)).slice(-100);
      initial.taxiActive=saved.taxiActive===true;
      if(saved.taxiRoute&&Number.isInteger(saved.taxiRoute.index)&&saved.taxiRoute.index>=0&&saved.taxiRoute.index<taxiRoutes.length&&Number.isSafeInteger(saved.taxiRoute.fare)&&saved.taxiRoute.fare>=0&&saved.taxiRoute.fare<=1000)initial.taxiRoute=saved.taxiRoute;
      if(saved.taxiPark&&[saved.taxiPark.x,saved.taxiPark.z,saved.taxiPark.angle].every(Number.isFinite))initial.taxiPark=saved.taxiPark;
      // Active trips created before this release keep their original destination and fare.
      if(initial.taxiActive&&!initial.taxiRoute)initial.taxiRoute={index:initial.taxiTrips%legacyTaxiRoutes.length,fare:20,id:'legacy-'+initial.taxiTrips};
      if(typeof saved.taxiDay==="string") initial.taxiDay=saved.taxiDay;
      if(typeof saved.deliveryDay==="string") initial.deliveryDay=saved.deliveryDay;
      if(Array.isArray(saved.completedActivities)) initial.completedActivities=saved.completedActivities.filter(x=>['studySchool','parkTask','libraryTask','parkCleanup'].includes(x));
      if([0,1,2,3,4].includes(saved.care)) initial.care=saved.care;
      for(const items of Object.values(purchases)) for(const [key] of items) {
        if(Number.isSafeInteger(saved.inventory?.[key]) && saved.inventory[key]>0) initial.inventory[key]=saved.inventory[key];
      }
    }
  } catch {}
  return initial;
}

export function bindLife(panel,{text,locations,bounds,position,motherNearby,travel,recitationAudio,cityTime,homeAction,applyOutfit,onCarPurchase,serviceCar,propertyLift,propertyTV,environment,storage,animateWork,teachingSeated=()=>false,toggleTeachingSeat=()=>false,beginMarine,beginTransit,beginFreight,beginSport,isDrivingTaxi=()=>false}) {
  const state=loadState(storage);
  // New needs data belongs to the selected child profile. Never move or overwrite the legacy wallet.
  const identity=[localStorage.getItem('mh-selected-owner')||'local',localStorage.getItem('mh-selected-profile')||'guest'].map(encodeURIComponent).join(':');
  const needsKey=storage.householdKey??('mh-city-needs-v1:'+identity);
  let household={needs:{},pantry:{},meals:{},outfits:{},family:{},selected:'mohammad'};
  try{const old=JSON.parse(storage.getItem(needsKey));if(old&&typeof old==='object'){household.needs=old.needs&&typeof old.needs==='object'?old.needs:{};household.pantry=old.pantry&&typeof old.pantry==='object'?old.pantry:{};household.meals=old.meals&&typeof old.meals==='object'?old.meals:{};household.selected=avatarIds.includes(old.selected)?old.selected:'mohammad';household.outfits=old.outfits&&typeof old.outfits==='object'?old.outfits:{};household.family=old.family&&typeof old.family==='object'?old.family:{};}}catch{}
  const needsButton=document.getElementById('city-needs');
  const personal=()=>household.needs[household.selected]??=newNeeds();
  function saveHousehold(){try{storage.setItem(needsKey,JSON.stringify(household));}catch{}}
  function selectNeeds(name){if(!avatarIds.includes(name))name='mohammad';household.selected=name;household.needs[name]=newNeeds(household.needs[name]);saveHousehold();updateNeedsButton();}
  function updateNeedsButton(){const v=Object.values(personal()),avg=Math.round(v.reduce((s,n)=>s+n,0)/v.length);needsButton.textContent=text('needsTitle')+' '+number.format(avg)+'٪';}
  let elapsed=0;
  function updateNeeds(minutes,activity){if(minutes<=0)return;elapsed+=minutes;tickNeeds(personal(),minutes,activity,numberSetting(text('needsRate'),1,0,3));if(elapsed>=5){elapsed=0;saveHousehold();updateNeedsButton();}}
  function completeNeed(action){restoreNeeds(personal(),action);saveHousehold();updateNeedsButton();if(['eat','drink','washHands','shower','sleep','breakfast','lunch','dinner'].includes(action))dailyEvent('care');}
  function outfitFor(id){
    const defaults=Object.fromEntries(avatarIds.map(k=>[k,[text('avatarColor_'+k)||outfitDefaults[k][0],text('avatarShoes_'+k)||outfitDefaults[k][1]]]));
    const base=cleanOutfit(id,{cloth:defaults[id]?.[0],shoes:defaults[id]?.[1]});
    return cleanOutfit(id,household.outfits[id],{[id]:[base.cloth,base.shoes]});
  }
  function wardrobe(){
    const id=household.selected,initial=outfitFor(id);
    open('wardrobe',()=>{
      const draft={...initial};
      for(const [key,labelKey] of [['cloth','wardrobeCloth'],['shoes','wardrobeShoes']]){
        const label=document.createElement('label');label.textContent=text(labelKey);
        const input=document.createElement('input');input.type='color';input.value=draft[key];input.oninput=()=>{draft[key]=input.value;};label.append(input);content.append(label);
      }
      const label=document.createElement('label');label.textContent=text('wardrobeStyle');
      const select=document.createElement('select');for(const key of ['plain','trimmed','striped']){const o=document.createElement('option');o.value=key;o.textContent=text('outfit_'+key);select.append(o);}
      select.value=draft.style;select.onchange=()=>{draft.style=select.value;};label.append(select);content.append(label);
      button(text('wardrobeSave'),()=>{household.outfits[id]=cleanOutfit(id,draft);saveHousehold();panel.close();applyOutfit(id);});
      button(text('wardrobeReset'),()=>{delete household.outfits[id];saveHousehold();panel.close();applyOutfit(id);});
    });
  }
  function familyPanel(kind='familyHome'){
    open('familyHome',()=>{
      const {day}=cityTime();
      paragraph(text('familyIntro'));
      if(kind!=='familyHome')paragraph(text(kind+'_help'));
      for(const key of kind==='familyHome'?familyTasks:[kind]){
        const done=familyDone(household.family,day,key);
        if(done)paragraph(text(key)+' · '+text('familyComplete'));
        else button(text(key),()=>{
          if(finishFamily(household.family,day,key)){saveHousehold();completeNeed('rest');dailyEvent('family');}
          familyPanel(kind);
        });
      }
      if(kind!=='familyHome')button(text('familyHome'),()=>familyPanel());
    });
  }
  function needsPanel(){open('needsTitle',()=>{
    paragraph(text('needsGentle'));
    for(const [key,value] of Object.entries(personal())){
      const label=document.createElement('label');label.textContent=text('need_'+key)+' · '+number.format(Math.round(value))+'٪';
      const bar=document.createElement('progress');bar.max=100;bar.value=value;bar.style.width='100%';label.append(bar);content.append(label);
    }
    button(text('needsGoHome'),()=>map(home));
  });}
  function kitchen(kind){
    open(kind,()=>{
      const {day,minute}=cityTime();
      if(kind==='fridge'){
        paragraph(text('pantryTitle'));
        for(const key of ['apples','rice','milk','breadItem'])paragraph(text(key)+' × '+number.format(household.pantry[key]||0));
        button(text('drink'),()=>{panel.close();homeAction('drink');});
        button(text('cookMeal'),()=>kitchen('cookMeal'));
        return;
      }
      const meal=minute<660?'breakfast':minute<1020?'lunch':'dinner';
      paragraph(text(meal));paragraph(text('mealHelp'));
      const ingredient=meal==='lunch'?'rice':meal==='breakfast'?'breadItem':'apples';
      const ready=Number(household.pantry[ingredient])>0;
      paragraph(text('mealIngredient')+' '+text(ingredient)+' × '+number.format(household.pantry[ingredient]||0));
      button(text('prepareMeal'),()=>{
        const key=household.selected+':'+day+':'+meal;
        if(household.meals[key]){paragraph(text('mealAlready'));return;}
        if(ready)household.pantry[ingredient]=Math.max(0,(household.pantry[ingredient]||0)-1);
        household.meals[key]=true;
        // A simple household meal is always available; ingredients add variety, not a paywall.
        for(const k of Object.keys(household.meals))if(!k.includes(':'+day+':'))delete household.meals[k];
        saveHousehold();panel.close();homeAction(meal);
      });
    });
  }
  selectNeeds(household.selected);
  needsButton.onclick=needsPanel;
  document.getElementById('city-wardrobe').onclick=wardrobe;
  document.getElementById('city-family').onclick=()=>familyPanel();
  addEventListener('pagehide',saveHousehold);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)saveHousehold();});
  const title=panel.querySelector('#life-title');
  const content=panel.querySelector('#life-content');
  const bank=document.getElementById('city-bank');
  const deliveryButton=document.getElementById('daily-delivery');
  const home=locations.find(place=>place.title==='home');
  const supermarket=locations.find(place=>place.title==='supermarket');
  const districtTask=document.getElementById('daily-district');
  function updateDistrictTask() {
    const day=today();
    const district=dailyDistrict(day);
    const complete=state.districtWins[district.id]===day;
    const label=text(complete?'dailyDistrictDone':'dailyDistrict')+' · '+text(district.id);
    districtTask.dataset.complete=String(complete);
    if(districtTask.textContent!==label) districtTask.textContent=label;
    return district;
  }
  districtTask.onclick=()=>{
    const district=updateDistrictTask();
    map(locations.find(place=>place.title===district.id));
  };
  const taxiTask=document.getElementById('daily-taxi');
  const taxiStand=locations.find(place=>place.title==='taxiJob');
  const trip=()=>state.taxiActive&&state.taxiRoute?taxiRoutes[state.taxiRoute.index]:null;
  const fareFor=route=>Math.floor(numberSetting(text(route.long?'taxiLongFare':'taxiBaseFare'),route.long?35:20,0,1000))+careerBonus(state.taxiTrips);
  let taxiLocation=state.taxiPark&&Math.abs(state.taxiPark.x)<bounds.x&&Math.abs(state.taxiPark.z)<bounds.z?{title:'taxiJob',...state.taxiPark}:taxiStand;
  function parkTaxi({x,z,rig}) { taxiLocation={title:'taxiJob',x,z,angle:rig?.rotation.y??0};state.taxiPark={x,z,angle:taxiLocation.angle};save(); }
  function updateTaxiTask() {
    const complete=state.taxiDay===today();
    const key=complete?'dailyTaxiDone':trip()?'dailyTaxiContinue':'dailyTaxi';
    taxiTask.dataset.complete=String(complete);
    const label=text(key);
    if(taxiTask.textContent!==label) taxiTask.textContent=label;
  }
  function showTaxiMap() {
    updateTaxiTask();
    map((isDrivingTaxi()&&trip())||taxiLocation);
  }
  taxiTask.onclick=showTaxiMap;
  const hasShopping=()=>Object.keys(state.inventory).length>0;
  function updateDelivery() {
    const complete=!hasShopping()&&state.deliveryDay===today();
    deliveryButton.dataset.complete=String(complete);
    deliveryButton.textContent=text(complete?'deliveryDone':hasShopping()?'deliveryReturn':'deliveryShop');
  }
  deliveryButton.onclick=()=>map(hasShopping()||state.deliveryDay===today()?home:supermarket);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){updateDelivery();updateTaxiTask();updateDistrictTask();}});
  const money=()=>text('wallet')+' '+number.format(state.money);
  let mapDot,mapLabel, cart=null, adventure=null, mapBounds=bounds;
  const litter=new Set();
  const dailyButton=document.getElementById('daily-lesson');
  const lessons=mountLessons(panel,()=>{earn(5);updateDaily();},storage);
  function updateDaily() {
    const complete=lessons.completedToday();
    const label=text(complete?'dailyLessonDone':'dailyLesson');
    if(dailyButton.textContent!==label) dailyButton.textContent=label;
    dailyButton.dataset.complete=String(complete);
  }
  dailyButton.onclick=()=>lessons.show(open);
  updateDaily();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateDaily();});
  function save() {
    bank.textContent=money();
    updateDelivery();
    updateTaxiTask();
    updateDistrictTask();
    try { return storage.setItem(storageKey,JSON.stringify(state))!==false; } catch { return false; }
  }
  let navGoal=null;
  function currentDaily(){if(state.daily.day!==today())state.daily=cleanDaily(null,today());return state.daily;}
  function dailyEvent(id){recordDaily(currentDaily(),id);save();}
  function missionsPanel(){
    open('phoneMissions',()=>{
      const d=currentDaily(),plan=dailyPlan(d.day);
      paragraph(text('dailyExtraHelp'));
      for(const m of plan){
        const count=Math.min(m.goal,d.counts[m.id]||0),done=d.claimed.includes(m.id);
        paragraph(text('dailyMission_'+m.id)+' · '+number.format(count)+' / '+number.format(m.goal)+(done?' · '+text('dailyClaimed'):''));
        if(!done&&count>=m.goal)button(text('dailyClaim'),()=>{
          const current=currentDaily();if(current.day!==d.day)return missionsPanel();
          // Prevent simple duplicate claims from older tabs; not a server-side transaction.
          try{const saved=JSON.parse(storage.getItem(storageKey));if(saved?.daily?.day===d.day&&saved.daily.claimed?.includes(m.id)){if(!current.claimed.includes(m.id))current.claimed.push(m.id);missionsPanel();return;}if(Number.isSafeInteger(saved?.money)&&saved.money>=0)state.money=saved.money;}catch{return;}
          if(claimDaily(current,m.id))earn(numberSetting(text('dailyExtraReward'),12,0,1000),'ledgerDailyMission');
          missionsPanel();
        });
        else if(!done){const point=locations.find(p=>p.title===m.place);if(point)button(text('navigationStart')+' · '+text(point.title),()=>map(point));}
      }
      paragraph(text('dailyClaimed')+' '+number.format(plan.filter(m=>d.claimed.includes(m.id)).length)+' / '+number.format(plan.length));
      button(text('phoneTitle'),phone);
    });
  }
  function wallet(){
    open('wallet',()=>{
      paragraph(money());for(const [key,n] of Object.entries(state.inventory))if(n)paragraph(text(key)+' × '+number.format(n));
      paragraph(text('ledgerTitle'));for(const entry of state.ledger.slice(-12).reverse())paragraph(text(entry.reason)+' · '+(entry.amount>0?'+':'')+number.format(entry.amount));
    });
  }
  function settings(){
    open('phoneSettings',()=>{
      paragraph(text('weather_'+environment.weather.kind));
      paragraph(text('qualityTitle'));
      for(const mode of ['auto','low','high'])button(text('quality_'+mode)+(environment.prefs.mode===mode?' ✓':''),()=>{environment.setMode(mode);settings();});
      button(text(environment.prefs.sound?'ambientOff':'ambientOn'),()=>{environment.setSound(!environment.prefs.sound);settings();});
      button(text('phoneTitle'),phone);
    });
  }
  function phone(){
    open('phoneTitle',()=>{
      const now=cityTime(),d=currentDaily();
      paragraph(text('cityDay')+' '+number.format(now.day)+' · '+String(Math.floor(now.minute/60)).padStart(2,'0')+':'+String(Math.floor(now.minute%60)).padStart(2,'0'));
      const grid=document.createElement('div');grid.className='city-phone-grid';
      const apps=[['phoneMissions','✓',()=>{panel.close();document.getElementById('city-missions').click();}],['cityMap','◇',()=>map(navGoal,mapMode(navGoal,position()))],['wallet','▤',wallet],['needsTitle','♡',needsPanel],['familyHome','⌂',()=>familyPanel()],['activityGuide','≡',guide],['jobGuide','▣',jobGuide],['wardrobe','◉',wardrobe],['phoneSettings','⚙',settings]];
      for(const [key,symbol,action] of apps){const b=document.createElement('button');b.type='button';const icon=document.createElement('span');icon.className='city-phone-icon';icon.setAttribute('aria-hidden','true');icon.textContent=symbol;const label=document.createElement('span');label.textContent=text(key);b.append(icon,label);b.onclick=action;grid.append(b);}
      content.append(grid);
      if(navGoal){paragraph(text('mapDestination')+' '+text(navGoal.title));button(text('navigationCancel'),()=>{navGoal=null;phone();});}
    });
  }
  function navigate(goal){navGoal=goal;panel.close();}
  function navigation(heading){
    if(!navGoal)return null;
    const data=guidance(position(),navGoal,heading);
    if(data.arrived){navGoal=null;return {...data,arrived:true};}
    return {...data,title:navGoal.title,x:navGoal.x,z:navGoal.z};
  }
  function earn(value,reason='ledgerEarn') {if(!Number.isSafeInteger(value)||value<0||storage.writable?.()===false)return false;const oldMoney=state.money,oldLedger=state.ledger.slice();state.money+=value;if(value)state.ledger.push({amount:value,reason,at:Date.now()});state.ledger=state.ledger.slice(-100);if(!save()){state.money=oldMoney;state.ledger=oldLedger;bank.textContent=money();return false;}return true;}
  function debit(value,reason='ledgerSpend'){
    if(!Number.isSafeInteger(value)||value<0||state.money<value)return false;
    state.money-=value;if(value)state.ledger.push({amount:-value,reason,at:Date.now()});state.ledger=state.ledger.slice(-100);return true;
  }
  const carInfo=id=>state.garage[id]??null;
  const carPrice=id=>numberSetting(text('carPrice_'+id),{compact:120,sedan:220,utility:350}[id],1,100000);
  let carSaveElapsed=0;
  function updateCar(item,distance,impact,dt){
    const car=carInfo(item.carId);if(!car)return;
    driveVehicle(car,distance,impact);
    car.park={x:item.rig.position.x,z:item.rig.position.z,angle:item.rig.rotation.y};
    carSaveElapsed+=dt;
    if(carSaveElapsed>=4){carSaveElapsed=0;save();}
  }
  function parkCar(item){const car=carInfo(item.carId);if(!car)return;car.park={x:item.rig.position.x,z:item.rig.position.z,angle:item.rig.rotation.y};save();}
  function showroom(){
    open('carShowroom',()=>{
      paragraph(money());paragraph(text('carShowroomHelp'));
      for(const id of ['compact','sedan','utility']){
        const price=carPrice(id);
        if(carInfo(id))paragraph(text('car_'+id)+' · '+text('carOwned'));
        else button(text('car_'+id)+' · '+number.format(price)+' '+text('coins'),()=>{
          if(!buyVehicle(state.garage,id,state.money,price)){paragraph(text('notEnough'));return;}
          if(!debit(price,'ledgerCarPurchase')){delete state.garage[id];return;}
          save();onCarPurchase?.(id);showroom();
        });
      }
    });
  }
  function garagePanel(kind,id){
    const car=carInfo(id),label='garage_'+kind;
    open(label,()=>{
      if(!car){paragraph(text('garageDriveIn'));return;}
      const field={fuel:'fuel',wash:'clean',repair:'condition'}[kind];
      if(!field)return;
      paragraph(text('car_'+id));paragraph(text('garage_'+field)+' '+number.format(Math.round(car[field]))+'٪');
      const price=numberSetting(text('garagePrice_'+kind),{fuel:12,wash:8,repair:25}[kind],0,1000);
      paragraph(money());
      if(car[field]>=99.99){paragraph(text('garageAlready'));return;}
      button(text('garageDoService')+' · '+number.format(price)+' '+text('coins'),()=>{
        if(car[field]>=99.99)return;
        if(!debit(price,'ledger_'+kind)){paragraph(text('notEnough'));return;}
        serviceVehicle(car,kind);save();garagePanel(kind,id);
      });
    });
  }
  const estate=state.property;
  const apartmentPrice=id=>numberSetting(text('apartmentPrice_'+id),{a2:450,a3:550,b2:650,b3:750}[id],1,100000);
  const furniturePrice=key=>numberSetting(text('furniturePrice_'+key),{sofa:65,table:35,bed:75,tv:100,shelf:45}[key],1,10000);
  function apartmentPanel(id){
    open('propertyInspect',()=>{
      paragraph(text('apartment_'+id));paragraph(money());
      if(estate.owned[id]){
        paragraph(text('propertyOwned'));if(estate.home===id)paragraph(text('propertyCurrentHome'));
        else button(text('propertyMove'),()=>{if(moveHome(estate,id))save();apartmentPanel(id);});
        button(text('propertyFurnish'),()=>furnish(id));
      }else{
        paragraph(text('propertyPreview'));
        const price=apartmentPrice(id);
        button(text('propertyBuy')+' · '+number.format(price)+' '+text('coins'),()=>{
          if(!buyApartment(estate,id,state.money,price)){paragraph(text('notEnough'));return;}
          if(!debit(price,'ledgerApartment')){delete estate.owned[id];return;}
          save();apartmentPanel(id);
        });
      }
    });
  }
  function furnish(id){
    open('propertyFurnish',()=>{
      if(!estate.owned[id]){paragraph(text('propertyBuyFirst'));return;}
      paragraph(text('apartment_'+id));paragraph(text('propertySlots'));
      for(const [k,n] of Object.entries(estate.stock)){
        paragraph(text('furniture_'+k)+' · '+number.format(n));
        if(estate.owned[id][k])button(text('furnitureRemove')+' '+text('furniture_'+k),()=>{if(removeFurniture(estate,id,k))save();furnish(id);});
        else if(n>0)button(text('furniturePlace')+' '+text('furniture_'+k),()=>{if(placeFurniture(estate,id,k))save();furnish(id);});
      }
      const shop=locations.find(p=>p.title==='furnitureShop');if(shop)button(text('furnitureShop'),()=>map(shop,true));
    });
  }
  function furnitureShop(){
    open('furnitureShop',()=>{
      paragraph(money());
      for(const key of Object.keys(estate.stock)){
        const price=furniturePrice(key);
        paragraph(text('furniture_'+key)+' · '+text('furnitureInventory')+' '+number.format(estate.stock[key]));
        button(text('propertyBuy')+' '+number.format(price)+' '+text('coins'),()=>{
          if(!buyFurniture(estate,key,state.money,price)){paragraph(text('notEnough'));return;}
          if(!debit(price,'ledgerFurniture')){estate.stock[key]--;return;}
          save();furnitureShop();
        });
      }
    });
  }
  function estatePanel(kind,item){
    if(kind==='propertyInspect'){apartmentPanel(item.apartment);return;}
    if(kind==='propertyFurnish'){furnish(item.apartment);return;}
    if(kind==='furnitureShop'){furnitureShop();return;}
    if(kind==='propertyTV'){if(estate.owned[item.apartment]?.tv){panel.close();propertyTV?.();}return;}
    open(kind,()=>{
      if(kind==='propertyOffice'){
        paragraph(text('propertyOfficeHelp'));
        for(const floor of [2,3]){const id=item.building+floor;paragraph(text('apartment_'+id)+' · '+(estate.owned[id]?text('propertyOwned'):number.format(apartmentPrice(id))+' '+text('coins')));}
        return;
      }
      for(const floor of [1,2,3])if(floor!==item.floor)button(text('propertyFloor_'+floor),()=>{panel.close();propertyLift?.(item,floor);});
    });
  }
  const aviation=state.aviation;
  const flightFare=()=>numberSetting(text('flightFare'),20,0,1000);
  const flightWage=role=>Math.floor(numberSetting(text(role==='pilot'?'flightPilotWage':'flightAttendantWage'),role==='pilot'?40:15,0,1000))+careerBonus(aviation.counts[role]);
  const flightTip=()=>numberSetting(text('flightTip'),5,0,100);
  function startFlight(role,from,to){
    if(aviation.active){const a=aviation.active;return a.role===role&&a.from===from&&a.to===to?a:null;}
    const fare=role==='passenger'?flightFare():0,wage=role==='passenger'?0:flightWage(role);
    if(state.money<fare)return null;
    const request={id:globalThis.crypto?.randomUUID?.()??String(Date.now()),role,from,to,fare,wage,tip:Math.floor(flightTip()),orderSeed:aviation.counts.attendant+aviation.counts.pilot+aviation.counts.passenger};
    if(!beginAviation(aviation,request))return null;
    if(fare&&!debit(fare,'ledgerFlightTicket')){aviation.active=null;return null;}
    save();return aviation.active;
  }
  function flightSaved(id){try{return JSON.parse(storage.getItem(storageKey))?.aviation?.active?.id===id;}catch{return false;}}
  function flightServe(id,index){
    try{const saved=JSON.parse(storage.getItem(storageKey));if(saved?.aviation?.active?.id!==id||saved.aviation.active.served?.includes(index))return false;if(Number.isSafeInteger(saved.money)&&saved.money>=0)state.money=saved.money;}catch{return false;}
    if(storage.writable?.()===false||!serveAviation(aviation,id,index))return false;
    if(!earn(aviation.active.tip,'ledgerFlightTip')){aviation.active.served=aviation.active.served.filter(i=>i!==index);return false;}return true;
  }
  function flightFinish(id){
    if(storage.writable?.()===false||!flightSaved(id))return false;
    try{const saved=JSON.parse(storage.getItem(storageKey));if(Number.isSafeInteger(saved.money)&&saved.money>=0)state.money=saved.money;}catch{return false;}
    const previous=aviation.parked,a=finishAviation(aviation,id);if(!a)return false;
    const wage=a.role==='attendant'&&a.served.length<6?0:a.wage;
    if(!earn(wage,'ledgerFlightWage')){aviation.active=a;aviation.parked=previous;aviation.counts[a.role]--;return false;}dailyEvent('flight');if(a.role!=='passenger'&&(a.role!=='attendant'||a.served.length===6))dailyEvent('work');return true;
  }
  function flightPark(id){if(airports.some(a=>a.id===id)&&!aviation.active){aviation.parked=id;save();}}
  const farmNow=()=>{const t=cityTime();return (t.day-1)*1440+t.minute;};
  const growth=()=>numberSetting(text('farmGrowth'),25,1,1440);
  const animalDelay=()=>numberSetting(text('farmAnimalDelay'),20,1,1440);
  const harvestCount=()=>numberSetting(text('farmYield'),3,1,20);
  const farmView=()=>state.farm.plots.map(p=>p?{crop:p.crop,stage:cropStage(p,farmNow(),growth())}:{stage:0});
  const prices=()=>Object.fromEntries(['wheat','tomato','carrot','eggs','milkFarm','wool'].map((k,i)=>[k,numberSetting(text('farmPrice_'+k),[4,6,5,4,7,8][i],1,1000)]));
  function farmContractPanel(){
    open('farmContracts',()=>{
      const farm=state.farm,a=farm.contracts.active;
      if(a){
        paragraph(text('farmContractOrder')+' '+text(a.product)+' × '+number.format(a.qty));
        paragraph(text('farmContractAvailable')+' '+number.format(farm.stock[a.product])+' / '+number.format(a.qty));
        paragraph(text('jobReward')+' '+number.format(a.reward));
        button(text('farmContractDeliver'),()=>{
          // Recheck the saved order and balance before applying the delivery.
          try{const saved=JSON.parse(storage.getItem(storageKey));if(saved?.farm?.contracts?.active?.id!==a.id||saved.farm.stock[a.product]<a.qty){open('farmContracts',()=>paragraph(text('jobAlreadyPaid')));return;}if(Number.isSafeInteger(saved.money)&&saved.money>=0)state.money=saved.money;}catch{return;}
          const done=fulfillFarmContract(farm,a.id);if(!done)return;
          earn(done.reward,'ledgerFarmSale');dailyEvent('sale');dailyEvent('work');
          open('farmContracts',()=>{paragraph(text('farmContractDelivered')+' '+number.format(done.reward));careerLine(farm.contracts.counts[done.kind]);button(text('jobResume'),farmContractPanel);});
        }).disabled=farm.stock[a.product]<a.qty;
        button(text('jobCancel'),()=>{if(farm.contracts.active===a){farm.contracts.active=null;save();}farmContractPanel();});
        const place=locations.find(p=>p.title===(a.kind==='grower'?'farmFields':'farmAnimals'));
        if(place)button(text('navigationStart')+' · '+text(place.title),()=>navigate(place));
        return;
      }
      for(const kind of ['grower','keeper']){
        paragraph(text('career_'+kind));careerLine(farm.contracts.counts[kind]);
        const product=({grower:['wheat','tomato','carrot'],keeper:['eggs','milkFarm','wool']})[kind][farm.contracts.counts[kind]%3];
        const qty=Math.floor(numberSetting(text('farmContractQty_'+kind),kind==='grower'?3:2,1,20));
        const o=farmContractOffer(farm,kind,careerRank(farm.contracts.counts[kind]),qty,Math.floor(prices()[product]),Math.floor(numberSetting(text('farmContractBonus'),8,0,1000))+careerBonus(farm.contracts.counts[kind]),globalThis.crypto?.randomUUID?.()??String(Date.now()));
        if(!o)continue;
        paragraph(text('farmContractOrder')+' '+text(o.product)+' × '+number.format(o.qty)+' · '+text('jobReward')+' '+number.format(o.reward));
        button(text('farmContractAccept')+' · '+text('career_'+kind),()=>{if(acceptFarmContract(farm,o)){save();farmContractPanel();}});
      }
    });
  }
  function farmAct(item,kind,action){panel.close();animateWork(item,()=>{if(storage.writable?.()===false)return;action();save();},kind);}
  function farmPanel(kind,item){
    open(kind,()=>{
      const now=farmNow(),farm=state.farm;
      if(kind==='farmPlot'){
        const i=item.plot,p=farm.plots[i],stage=cropStage(p,now,growth());
        paragraph(text('farmPlot')+' '+number.format(i+1));
        if(stage===0){paragraph(text('farmChooseSeed'));for(const k of ['wheat','tomato','carrot'])button(text(k),()=>farmAct(item,'plant',()=>plant(farm,i,k,farmNow())));}
        else{
          paragraph(text(p.crop)+' · '+text('farmStage'+stage));
          if(stage===1)button(text('farmWater'),()=>farmAct(item,'water',()=>water(farm,i,farmNow())));
          if(stage===2)paragraph(text('farmWait')+' '+number.format(Math.max(0,Math.ceil(growth()-(now-p.watered))))+' '+text('farmMinutes'));
          if(stage===3)button(text('farmHarvest'),()=>farmAct(item,'harvest',()=>{if(harvest(farm,i,farmNow(),growth(),harvestCount()))dailyEvent('harvest');}));
        }
      }else if(kind==='farmAnimal'){
        const k=item.animal,a=farm.animals[k],product={chicken:'eggs',cow:'milkFarm',sheep:'wool'}[k];if(!a)return;
        paragraph(text(k)+' · '+text(product));
        if(a.fed===null||a.collected===a.fed)button(text('farmFeed'),()=>farmAct(item,'feed',()=>feed(farm,k,farmNow())));
        else if(now-a.fed<animalDelay())paragraph(text('farmWait')+' '+number.format(Math.ceil(animalDelay()-(now-a.fed)))+' '+text('farmMinutes'));
        else button(text('farmCollect')+' '+text(product),()=>farmAct(item,'collect',()=>{if(collect(farm,k,farmNow(),animalDelay()))dailyEvent('animal');}));
      }else{
        const price=prices();paragraph(text('farmSaleHelp'));button(text('farmContracts'),farmContractPanel);industryPickup('farm',farm.stock,()=>farmPanel(kind,item));
        let has=false;
        for(const [k,n] of Object.entries(farm.stock))if(n>0){
          has=true;paragraph(text(k)+' × '+number.format(n)+' · '+number.format(price[k])+' '+text('coins'));
          button(text('farmSellOne')+' '+text(k),()=>{const v=sellStock(farm,k,1,price[k]);if(v){earn(v,'ledgerFarmSale');dailyEvent('sale');}farmPanel(kind,item);});
          if(n>1)button(text('farmSellAll')+' '+text(k),()=>{const v=sellStock(farm,k,n,price[k]);if(v){earn(v,'ledgerFarmSale');dailyEvent('sale');}farmPanel(kind,item);});
        }
        if(!has)paragraph(text('farmEmpty'));
      }
    });
  }
  function paragraph(value) { const p=document.createElement('p');p.textContent=value;content.append(p); }
  function button(value,action) {
    const b=document.createElement('button');b.type='button';b.textContent=value;b.onclick=()=>{if(storage.writable?.()===false){paragraph(text('saveConflict'));return;}action();};
    content.append(b);return b;
  }
  function open(key,build) {
    title.textContent=text(key);
    content.replaceChildren();
    mapDot=null;
    if(!panel.open) panel.showModal();
    build();
    panel.querySelector('[data-life-close]').focus();
  }
  const jobs=state.jobs;
  const jobWage=kind=>Math.floor(numberSetting(text('jobWage_'+kind),{stock:18,cash:20,bakery:20,library:18,post:22}[kind],0,1000));
  const rankStep=()=>numberSetting(text('jobRankStep'),4,1,100);
  const rank=kind=>jobRank(jobs.counts[kind],rankStep());
  function careerRank(count){return jobRank(count,rankStep());}
  function careerBonus(count){return careerRank(count)*Math.floor(numberSetting(text('jobRankBonus'),3,0,100));}
  function careerLine(count){paragraph(text('jobRank')+' '+text('jobRank_'+careerRank(count))+' · '+text('jobCompleted')+' '+number.format(count));}
  const jobPoint=()=>jobs.active?.steps[jobs.active.index]??null;
  function jobPlan(kind){return makeJobPlan(kind,jobs.counts[kind],rank(kind));}
  function advanceWork(a,point){
    if(jobs.active!==a||storage.writable?.()===false)return;
    try{const saved=JSON.parse(storage.getItem(storageKey));if(saved?.jobs?.active?.id!==a.id||saved.jobs.active.index!==a.index)return;}catch{return;}
    if(!advanceJob(jobs,point))return;
    if(a.index===a.steps.length){finishWork();return;}
    save();
  }
  function jobGuide(){
    open('jobGuide',()=>{
      for(const [kind,title] of [['stock','supermarket'],['cash','supermarket'],['bakery','bakery'],['library','bookshop'],['post','post']]){
        paragraph(text('job_'+kind)+' · '+text('jobRank_'+rank(kind)));
        const place=locations.find(p=>p.title===title);
        if(place)button(text('navigationStart')+' · '+text(title),()=>map(place));
      }
      for(const [key,count,title] of [['grower',state.farm.contracts.counts.grower,'farmFields'],['keeper',state.farm.contracts.counts.keeper,'farmAnimals'],['teacher',state.graded,'school'],['taxi',state.taxiTrips,'taxiJob'],['pilot',aviation.counts.pilot,'airport_central'],['attendant',aviation.counts.attendant,'airport_central']]){
        paragraph(text('career_'+key));careerLine(count);const place=key==='taxi'?taxiLocation:locations.find(p=>p.title===title);if(place)button(text('navigationStart')+' · '+text(place.title),()=>map(place));
      }
      for(const site of industrySites.filter(s=>s.input)){paragraph(text('industryCareer_'+site.id)+' · '+text('industryRank_'+industryRank(state.industry.counts[site.id])));const p=industryPlaces.find(p=>p.title==='industry_'+site.id);if(p)button(text('navigationStart')+' · '+text(p.title),()=>map(p,'world'));}
      shiftInfo();button(text('farmContracts'),farmContractPanel);
      if(jobs.active)button(text('jobResume'),()=>jobPanel(jobs.active.kind));
    });
  }
  function jobPanel(kind){
    open('job_'+kind,()=>{
      paragraph(text('jobRank')+' '+text('jobRank_'+rank(kind))+' · '+text('jobCompleted')+' '+number.format(jobs.counts[kind]));
      const a=jobs.active;
      if(a){
        paragraph(text('job_'+a.kind)+' · '+text('jobNext')+' '+text('jobPoint_'+jobPoint()));
        if(a.variant)paragraph(text('jobOrder')+' '+text('jobVariant_'+a.variant));
        paragraph(number.format(a.index)+' / '+number.format(a.steps.length));
        button(text('jobResume'),()=>panel.close());
        button(text('jobCancel'),()=>{jobs.active=null;save();jobPanel(kind);});return;
      }
      const wage=jobWage(kind)+careerBonus(jobs.counts[kind]);
      const plan=jobPlan(kind);
      paragraph(text('jobOrder')+' '+text('jobVariant_'+plan.variant));paragraph(text('jobReward')+' '+number.format(wage));
      button(text('jobStart'),()=>{
        if(beginJob(jobs,kind,plan.steps,wage,globalThis.crypto?.randomUUID?.()??String(Date.now()),plan.variant)){save();panel.close();}
      });
    });
  }
  function finishWork(){
    const a=jobs.active;if(!a||a.index!==a.steps.length)return;
    try{const saved=JSON.parse(storage.getItem(storageKey));if(saved?.jobs?.active?.id!==a.id){jobs.active=null;paragraph(text('jobAlreadyPaid'));return;}if(Number.isSafeInteger(saved.money)&&saved.money>=0)state.money=saved.money;}catch{return;}
    const result=completeJob(jobs,a.id);if(!result)return;if(!earn(result.wage,'ledgerJob')){jobs.counts[a.kind]--;jobs.active=a;a.index=Math.max(0,a.index-1);return;}dailyEvent('work');
    open('job_'+result.kind,()=>{paragraph(text('jobReward')+' '+number.format(result.wage));paragraph(text('jobRank')+' '+text('jobRank_'+rank(result.kind)));button(text('jobResume'),()=>panel.close());});
  }
  function workPoint(item){
    const a=jobs.active,point=item.jobPoint;if(!a||point!==jobPoint())return;
    if(a.kind==='cash'){cash(true);return;}
    open('job_'+a.kind,()=>{
      paragraph(text('jobPoint_'+point));paragraph(number.format(a.index+1)+' / '+number.format(a.steps.length));
      if(a.variant)paragraph(text('jobOrder')+' '+text('jobVariant_'+a.variant));
      button(text('jobDoStep'),()=>{
        if(jobs.active!==a)return;panel.close();
        animateWork(item,()=>advanceWork(a,point));
      });
    });
  }
  function cash(work=false) {
    const order=makeSale(state.sales,rank('cash')), count=[0,0,0];
    const session=jobs.active;let paid=false;
    let feedback='';
    function render() {
      open('cashier',()=>{
        const sum=count.reduce((total,n,i)=>total+n*amounts[i],0);
        paragraph(text('salePrice')+' '+number.format(order.total)+' · '+text('salePaid')+' '+number.format(order.paid));
        amounts.forEach((value,i)=>{
          if(!order.stock[i]) return;
          button(number.format(value)+' × '+number.format(order.stock[i]-count[i]),()=>{
            if(count[i]<order.stock[i]) count[i]++;
            render();
          }).disabled=count[i]>=order.stock[i];
        });
        paragraph(text('changeGiven')+' '+number.format(sum));
        button(text('resetChange'),()=>{count.fill(0);feedback='';render();});
        button(text('confirmChange'),()=>{
          if(paid||work&&jobs.active!==session)return;
          if(!validChange(order,count)) {feedback=text('tryChange');render();return;}
          paid=true;state.sales++;
          if(work&&jobs.active?.kind==='cash'){advanceWork(session,'cashDesk');if(jobs.active){open('cashier',()=>{paragraph(text('jobCustomerDone'));button(text('nextCustomer'),()=>cash(true));});}return;}
          earn(15,'ledgerJob');
          open('cashier',()=>{
            paragraph(text('changeSuccess')+' '+number.format(15));
            button(text('nextCustomer'),cash);
          });
        });
        if(feedback) paragraph(feedback);
      });
    }
    render();
  }
  function buy(kind) {
    open(kind,()=>{
      paragraph(money());
      for(const [key,price] of purchases[kind]) {
        button(text(key)+' · '+number.format(price),()=>{
          if(state.money<price) {
            let notice=content.querySelector('[role=status]');
            if(!notice) {notice=document.createElement('p');notice.setAttribute('role','status');content.append(notice);}
            notice.textContent=text('notEnough');
            return;
          }
          if(!debit(price,'ledgerShopping'))return;
          state.inventory[key]=(state.inventory[key]??0)+1;
          save();
          homeDeliveryNotice(key,kind);
        });
      }
      if(kind==='grocer') {
        button(text('cashier'),()=>jobPanel('cash'));
        button(text('stockJob'),()=>jobPanel('stock'));
      }
    });
  }
  function homeDeliveryNotice(key,kind) {
    open(kind,()=>{
      paragraph(text('boughtItem')+' '+text(key));
      deliveryDirections();
      button(text('backToShop'),()=>buy(kind));
    });
  }
  function deliveryDirections() {
    paragraph(text('deliverHome'));
    if(home) button(text('showHome'),()=>map(home));
  }
  function shopping(kind) {
    if(kind==='takeCart') {
      if(!cart) cart={};
      open(kind,()=>paragraph(text('cartInstructions')));
      return;
    }
    if(kind==='checkoutCart') {
      open(kind,()=>{
        paragraph(money());
        const entries=Object.entries(cart??{});
        const prices=Object.fromEntries(purchases.grocer);
        const total=entries.reduce((sum,[key,count])=>sum+count*prices[key],0);
        paragraph(text('cartTotal')+' '+number.format(total));
        entries.forEach(([key,count])=>button(text(key)+' × '+number.format(count)+' −',()=>{
          if(--cart[key]===0) delete cart[key];
          shopping(kind);
        }));
        if(total>0) button(text('cartPay'),()=>{
          if(total>state.money) {paragraph(text('notEnough'));return;}
          for(const [key,count] of entries) state.inventory[key]=(state.inventory[key]??0)+count;
          if(!debit(total,'ledgerShopping'))return;cart=null;save();
          open(kind,deliveryDirections);
        });
        button(text('cashier'),()=>jobPanel('cash'));
        button(text('stockJob'),()=>jobPanel('stock'));
      });
      return;
    }
    const key=kind.slice(5), price=Object.fromEntries(purchases.grocer)[key];
    open('cartAdd',()=>{
      if(!cart){paragraph(text('cartFirst'));return;}
      paragraph(text(key)+' · '+number.format(price));paragraph(money());
      button(text('cartPut'),()=>{
        const prices=Object.fromEntries(purchases.grocer);
        const total=Object.entries(cart).reduce((sum,[item,count])=>sum+count*prices[item],0);
        if(total+price>state.money){paragraph(text('notEnough'));return;}
        cart[key]=(cart[key]??0)+1;
        panel.close();
      });
    });
  }
  function taxiOffer(canBoard=()=>true,onBoard=()=>{}) {
    if(trip())return;
    const index=state.taxiTrips%taxiRoutes.length,next=taxiRoutes[index],fare=fareFor(next);
    open('taxiJob',()=>{
      careerLine(state.taxiTrips);paragraph(text(next.long?'taxiTripLong':'taxiTripShort'));
      paragraph(text('taxiPassengerWants')+' '+text(next.title));
      paragraph(text('taxiFare')+' '+number.format(fare));
      button(text('taxiBegin'),()=>{
        if(state.taxiActive)return;
        if(!canBoard()){paragraph(text('taxiNoExit'));return;}
        state.taxiActive=true;
        state.taxiRoute={index,fare,id:globalThis.crypto?.randomUUID?.()??String(Date.now())};
        save();
        panel.close();onBoard();
      });
    });
  }
  function arriveTaxi() {
    if(!trip()||!state.taxiRoute||storage.writable?.()===false)return false;
    const active=state.taxiRoute;
    try{
      const saved=JSON.parse(storage.getItem(storageKey));
      if(!saved?.taxiActive||(saved.taxiRoute?.id!==active.id&&!(saved.taxiRoute==null&&active.id==='legacy-'+saved.taxiTrips))){
        state.taxiActive=false;state.taxiRoute=null;
        open('taxiJob',()=>paragraph(text('taxiAlreadyPaid')));return false;
      }
      if(Number.isSafeInteger(saved.money)&&saved.money>=0)state.money=saved.money;
    }catch{return false;}
    state.taxiActive=false;state.taxiRoute=null;
    state.taxiTrips++;
    const previousDay=state.taxiDay;state.taxiDay=today();
    if(!earn(active.fare,'ledgerJob')){state.taxiActive=true;state.taxiRoute=active;state.taxiTrips--;state.taxiDay=previousDay;return false;}dailyEvent('work');
    open('taxiJob',()=>{paragraph(text('taxiPaid')+' '+number.format(active.fare));careerLine(state.taxiTrips);});
    return true;
  }

  function stockJob() {
    const rounds=[['milk','fridgeShelf','bookShelf','clothesShelf'],['rice','foodShelf','fridgeShelf','clothesShelf'],['coat','clothesShelf','foodShelf','bookShelf']];
    let n=0,feedback='';
    function step() {
      const [item,...targets]=rounds[n];
      open('stockJob',()=>{
        paragraph(text('placeProduct')+' '+text(item));
        if(feedback) paragraph(feedback);
        [targets[1],targets[0],targets[2]].forEach(target=>button(text(target),()=>{
          if(target!==targets[0]) {feedback=text('tryAgain');step();return;}
          if(++n===rounds.length) {earn(10);open('stockJob',()=>paragraph(text('jobReward')+' '+number.format(10)));return;}
          feedback='';step();
        }));
      });
    }
    step();
  }
  const schoolSettings=()=>({wage:Math.floor(numberSetting(text('schoolWage'),20,0,1000))+careerBonus(state.graded),duration:numberSetting(text('schoolDuration'),30,5,1800),students:numberSetting(text('schoolStudentCount'),4,1,6)});
  let schoolRequest=0;
  let schoolAudio=null;
  panel.addEventListener('close',()=>{schoolRequest++;schoolAudio?.pause();});
  async function teaching(group,item) {
    if(state.schoolSession){
      if(group&&state.schoolSession.group!==group){open('teach',()=>paragraph(text('schoolOtherRoom')+' · '+text(state.schoolSession.group)));return;}
      showSchool(item);return;
    }
    const request=++schoolRequest;
    open('teach',()=>paragraph(text('schoolLoading')));
    let items;
    try{items=await loadRoadLessons();}catch{}
    if(request!==schoolRequest||!panel.open)return;
    if(!items?.length){open('teach',()=>paragraph(text('schoolUnavailable')));return;}
    open('teach',()=>{
      careerLine(state.graded);paragraph(text('chooseClass'));
      for(const chosenGroup of group?[group]:['young','adult'])button(text(chosenGroup),()=>{
        if(state.schoolSession)return showSchool(item);
        const chosen=nextLesson(items,state.schoolSeen);
        if(!chosen.item)return;
        state.schoolSeen=chosen.seen;
        state.schoolSession={...chosen.item,id:globalThis.crypto?.randomUUID?.()??String(Date.now()),group:chosenGroup,stage:0,started:Date.now(),...schoolSettings()};
        save();panel.close();
      });
    });
  }
  function showSchool(item){
    const s=state.schoolSession;if(!s)return;
    open('teach',()=>{
      careerLine(state.graded);paragraph(s.phrase);
      paragraph(text(s.group));
      if(item?.teachingChair)button(text(teachingSeated()?'schoolStand':'schoolSit'),()=>{if(toggleTeachingSeat(item))showSchool(item);else paragraph(text('schoolSeatUnavailable'));});
      if(s.audio&&/^https:\/\//.test(s.audio))button(text('schoolAudio'),()=>{schoolAudio?.pause();schoolAudio=new Audio(s.audio);schoolAudio.play().catch(()=>paragraph(text('schoolAudioUnavailable')));});
      const key=['schoolExplain','schoolRepeat','schoolFinish','schoolFinish'][s.stage];
      if(s.stage<2)button(text(key),()=>{if(state.schoolSession!==s)return;panel.close();animateWork(item,()=>{if(state.schoolSession===s&&storage.writable?.()!==false){s.stage++;save();}},'teach');});
      else {
        const q=lessonQuestion(s.phrase,state.graded);if(q&&!s.questionDone){paragraph(text('schoolQuestion'));paragraph(q.prompt);for(const choice of q.choices)button(choice,()=>{if(state.schoolSession!==s)return;if(choice!==q.answer){paragraph(text('tryAgain'));return;}s.questionDone=true;save();showSchool(item);});return;}
        const remaining=Math.max(0,Math.ceil(s.duration-(Date.now()-s.started)/1000));
        if(remaining>0){paragraph(text('schoolWait')+' · '+text('schoolTime')+' '+number.format(remaining));button(text('schoolContinue'),()=>panel.close());}
        else button(text('schoolFinish'),()=>{
          if(state.schoolSession!==s)return;
          // A stale tab must not pay the same saved lesson twice.
          try{
            const saved=JSON.parse(storage.getItem(storageKey));
            if(!saved?.schoolSession||saved.schoolSession.id!==s.id||saved.schoolSession.started!==s.started){
              state.schoolSession=null;panel.close();return;
            }
            if(Number.isSafeInteger(saved.money)&&saved.money>=0)state.money=saved.money;
          }catch{return;}
          state.schoolSeen=[...new Set([...state.schoolSeen,s.phrase])];state.schoolSession=null;state.graded++;
          if(!earn(s.wage,'ledgerJob')){state.schoolSession=s;state.graded--;return;}dailyEvent('work');open('teach',()=>{paragraph(text('jobReward')+' '+number.format(s.wage));careerLine(state.graded);});
        });
      }
    });
  }
  let catalogPromise,mosqueSelected=1,mosqueAuto=false,mosqueView=0;
  const audio=recitationAudio;
  let updateMosqueSelection=()=>{};
  function mosqueSource(catalog,id){
    const custom=text('mosqueAudioBase');
    return (/^https:\/\/.+\/$/.test(custom)?custom:catalog.base)+id+'.mp3';
  }
  function mosquePlay(catalog,id){
    mosqueSelected=id;updateMosqueSelection();const src=mosqueSource(catalog,id);
    if(audio.src!==src)audio.src=src;
    audio.play().catch(()=>{if(panel.open)paragraph(text('soundError'));});
  }
  audio.addEventListener('ended',()=>{
    if(!mosqueAuto||mosqueSelected>=114||!catalogPromise)return;
    catalogPromise.then(c=>mosquePlay(c,mosqueSelected+1)).catch(()=>{});
  });
  panel.addEventListener('close',()=>{mosqueView++;updateMosqueSelection=()=>{};});
  async function mosque(){
    const view=++mosqueView;
    open('listen',()=>paragraph(text('mosqueLoading')));
    let catalog;
    try{catalog=await (catalogPromise??=loadQuranCatalog().catch(e=>{catalogPromise=null;throw e;}));}catch{}
    if(view!==mosqueView||!panel.open)return;
    if(!catalog){open('listen',()=>paragraph(text('mosqueUnavailable')));return;}
    open('listen',()=>{
      const reader=document.createElement('select');reader.setAttribute('aria-label',text('mosqueReader'));reader.style.cssText='width:100%;padding:10px;font:inherit;margin:4px 0';
      const reciter=document.createElement('option');reciter.textContent=catalog.reader;reciter.value='minshawi';reader.append(reciter);
      paragraph(text('mosqueReader'));content.append(reader);
      const search=document.createElement('input');search.type='search';search.placeholder=text('mosqueSearch');search.setAttribute('aria-label',text('mosqueSearch'));
      const current=document.createElement('p');current.className='mosque-current';current.setAttribute('aria-live','polite');
      content.append(current,search);
      const controls=document.createElement('div');controls.className='mosque-controls';
      function control(key,action){const b=document.createElement('button');b.type='button';b.textContent=text(key);b.onclick=action;controls.append(b);return b;}
      control('mosquePause',()=>audio.pause());
      control('mosqueResume',()=>mosquePlay(catalog,mosqueSelected));
      control('mosqueStop',()=>{audio.pause();try{audio.currentTime=0;}catch{}});
      control('mosqueNext',()=>{if(mosqueSelected<114){search.value='';filter();mosquePlay(catalog,mosqueSelected+1);}});
      content.append(controls);
      const label=document.createElement('label'),auto=document.createElement('input');auto.type='checkbox';auto.checked=mosqueAuto;auto.onchange=()=>{mosqueAuto=auto.checked;};label.className='mosque-auto';label.append(auto,document.createTextNode(text('mosqueAuto')));content.append(label);
      paragraph(text('mosqueChooseSurah'));
      const list=document.createElement('ol');list.className='mosque-surahs';list.setAttribute('aria-label',text('mosqueChooseSurah'));content.append(list);
      const empty=document.createElement('p');empty.textContent=text('mosqueNoMatch');empty.hidden=true;content.append(empty);
      const norm=v=>v.normalize('NFD').replace(/[\u064b-\u065f\u0670]/g,'').replace(/[أإآ]/g,'ا').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));
      const rows=catalog.surahs.map(s=>{
        const li=document.createElement('li'),b=document.createElement('button'),index=document.createElement('span'),name=document.createElement('span');
        li.value=s.id;b.type='button';b.dataset.surah=String(s.id);index.className='mosque-surah-number';index.textContent=number.format(s.id);name.textContent=s.name;
        b.append(index,name);b.onclick=()=>mosquePlay(catalog,s.id);li.append(b);list.append(li);return {s,li,b};
      });
      updateMosqueSelection=()=>{
        if(!list.isConnected)return;
        const s=catalog.surahs.find(s=>s.id===mosqueSelected);
        current.textContent=text('mosqueSelectedSurah')+' '+(s?.name??'');
        for(const row of rows)row.b.setAttribute('aria-pressed',String(row.s.id===mosqueSelected));
      };
      function filter(){
        const q=norm(search.value.trim());let matches=0;
        for(const row of rows){const match=!q||norm(row.s.name).includes(q)||String(row.s.id)===q;row.li.hidden=!match;if(match)matches++;}
        empty.hidden=matches!==0;
      }
      search.oninput=filter;filter();updateMosqueSelection();
    });
  }
  function care(kind) {
    open(kind,()=>{
      const stage=state.care;
      if(kind==='homeLife') {
        const items=Object.entries(state.inventory).filter(([,n])=>n>0);
        for(const [item,n] of items) button(text('storeItem')+' '+text(item)+' × '+number.format(n),()=>{
          delete state.inventory[item];
          if(['apples','rice','milk','breadItem'].includes(item)){household.pantry[item]=(household.pantry[item]||0)+n;saveHousehold();}
          state.delivered+=n;
          if(!hasShopping()) state.deliveryDay=today();
          save();
          care(kind);
        });
        if(state.delivered) paragraph(text('delivered')+' '+number.format(state.delivered));
        if(items.length) paragraph(text('homeStorageHelp'));
        else {
          paragraph(text(state.deliveryDay===today()?'deliveryCompleteMessage':'homeStorageEmpty'));
          if(supermarket) button(text('showSupermarket'),()=>map(supermarket));
        }
      } else if(kind==='mother') {
        paragraph(text(['motherAtHome','careClinic','carePharmacy','careReturn','careDone'][stage]));
        if(stage===0) button(text('checkMother'),()=>{state.care=1;save();care(kind);});
        if(stage===3) button(text('handPrescription'),()=>{state.care=4;earn(10);care(kind);});
      } else if(kind==='clinic' && stage===1) {
        if(motherNearby()) {
          paragraph(text('careAtClinic'));
          button(text('escortMother'),()=>{state.care=2;save();care(kind);});
        } else paragraph(text('waitForMother'));
      } else if(kind==='pharmacy' && stage===2) {
        paragraph(text('pharmacistChecks'));
        button(text('collectPrescription'),()=>{state.care=3;save();care(kind);});
      } else paragraph(text(stage===4?'careDone':stage===0?'careStart':kind==='clinic'?'carePharmacy':'careClinic'));
    });
  }
  const exercises={
    studySchool:[
      ['studentMath','studentMathCorrect','studentMathWrong'],
      ['studentFocus','studentFocusCorrect','studentFocusWrong']
    ],
    libraryTask:[
      ['readerLoan','readerLoanCorrect','readerLoanWrong'],
      ['readerCare','readerCareCorrect','readerCareWrong']
    ],
    parkTask:[
      ['parkClean','parkCleanCorrect','parkCleanWrong'],
      ['parkTurn','parkTurnCorrect','parkTurnWrong']
    ]
  };
  function activity(kind, index=0,retry=false) {
    const list=exercises[kind];
    open(kind,()=>{
      if(kind==='parkTask' && index===0) paragraph(text('parkPhysical'));
      paragraph(text(list[index][0]));
      if(retry) paragraph(text('tryAgain'));
      const options=list[index].slice(1);
      if(index%2===0) options.reverse();
      options.forEach(option=>button(text(option),()=>{
        if(option!==list[index][1]) return activity(kind,index,true);
        if(index+1<list.length) return activity(kind,index+1);
        if(!state.completedActivities.includes(kind)) {
          state.completedActivities.push(kind);
          save();
        }
        open(kind,()=>{
          paragraph(text('activityDone'));
          button(text('activityReplay'),()=>activity(kind));
        });
      }));
    });
  }
  function parkAction(kind,item) {
    if(kind==='parkCollect') {
      if(state.completedActivities.includes('parkCleanup')) return;
      litter.add(item.id);
      item.litter.visible=false;
      open('parkTask',()=>paragraph(text('parkPhysical')+' '+number.format(litter.size)+' / '+number.format(3)));
    } else {
      open('parkTask',()=>{
        if(litter.size<3) {paragraph(text('parkPhysical')+' '+number.format(litter.size)+' / '+number.format(3));return;}
        state.completedActivities.push('parkCleanup');
        litter.clear();
        save();
        paragraph(text('parkCleanDone'));
      });
    }
  }
  const chestCount=()=>text('townChests')+' '+number.format(state.towns.chests.length)+' / '+number.format(chests.length);
  function townTalk(item){
    open('nature_'+item.townId,()=>{
      paragraph(text('townTalk_'+item.townId+'_'+item.index));paragraph(chestCount());
      const next=chests.find(c=>c.id.startsWith(item.townId+'-')&&!state.towns.chests.includes(c.id));
      if(next)button(text('townChestHint'),()=>navigate({x:next.x,z:next.z,title:'townChest'}));else paragraph(text('townChestsHere'));
      const area=townAreas.find(a=>a.id===item.townId);button(text('townTour'),()=>natureAction({kind:'natureStart',areaId:area.id}));
    });
  }
  function townChest(item){
    if(storage.writable?.()===false||state.towns.chests.includes(item.id))return;
    const old=cleanTowns(state.towns),result=openChest(state.towns,item.id);if(!result)return;
    const reward=Math.floor(numberSetting(text('townChestReward'),15,0,1000))+(result.complete?Math.floor(numberSetting(text('townAllReward'),100,0,1000)):0);
    if(!earn(reward,'ledgerTown')){state.towns=old;return;}
    item.hidden=true;
    open('townChest',()=>{paragraph(text(result.complete?'townChestAll':'townChestFound'));paragraph(text('jobReward')+' '+number.format(reward));paragraph(chestCount());});
  }
  function natureAction(item){
    const a=natureAreas.find(a=>a.id===item.areaId);if(!a)return;
    open(a.title,()=>{
      const stateNature=state.nature,active=stateNature.active;
      if(item.kind==='natureStart'){
        paragraph(text('natureIntro_'+a.id));paragraph(text('jobCompleted')+' '+number.format(stateNature.done[a.id]??0));
        if(active){paragraph(text('natureActive')+' '+text('nature_'+active.areaId));const p=natureTarget(stateNature);if(p)button(text('navigationStart'),()=>navigate({...p,title:'natureStep_'+p.step}));button(text('jobCancel'),()=>{stateNature.active=null;save();natureAction(item);});}
        else button(text('districtStart'),()=>{if(startNature(stateNature,a.id,globalThis.crypto?.randomUUID?.()??String(Date.now()))){if(!save()){stateNature.active=null;return;}const p=natureTarget(stateNature);navigate({...p,title:'natureStep_'+p.step});}});
      }else if(active?.areaId===a.id&&active.index===item.index){
        paragraph(text('natureStep_'+item.step));paragraph(text('natureInfo_'+item.step));paragraph(number.format(item.index+1)+' / '+number.format(a.steps.length));
        button(text('natureObserve'),()=>{if(storage.writable?.()===false)return;const old=cleanNature(stateNature);const result=nextNature(stateNature,a.id,item.index);if(!result)return;
          if(result.complete){const reward=result.first?Math.floor(numberSetting(text('natureReward'),12,0,1000)):0;if(!earn(reward,'ledgerNature')){state.nature=old;return;}open(a.title,()=>{paragraph(text('natureDone'));if(reward)paragraph(text('jobReward')+' '+number.format(reward));});}
          else{if(!save()){state.nature=old;return;}const p=natureTarget(state.nature);navigate({...p,title:'natureStep_'+p.step});}
        });
      }
    });
  }
  function natureGuide(){open('natureGuide',()=>{for(const a of natureAreas){paragraph(text(a.title)+' · '+number.format(state.nature.done[a.id]??0));button(text('navigationStart')+' · '+text(a.title),()=>map(a,'world'));}const p=natureTarget(state.nature);if(p)button(text('jobResume'),()=>navigate({...p,title:'natureStep_'+p.step}));});}
  function seaPort(item){const p=ports.find(p=>p.id===item.portId);if(!p)return;open(p.title,()=>{paragraph(text('seaGuide'));for(const mode of modes)button(text('seaMode_'+mode),()=>{panel.close();if(!beginMarine(mode,p.id))open(p.title,()=>paragraph(text('travelUnavailable')));});});}
  function observeSea(id){if(!species.some(p=>p.id===id))return;const old=cleanMarine(state.marine),first=discoverSea(state.marine,id);if(first&&!earn(Math.floor(numberSetting(text('seaReward'),5,0,1000)),'ledgerSea'))state.marine=old;open('seaSpecies_'+id,()=>{paragraph(text('seaInfo_'+id));paragraph(text('seaDiscovered')+' '+number.format(state.marine.seen.length)+' / '+number.format(species.length));});}
  function visitSeaPort(id){const old=cleanMarine(state.marine);if(visitPort(state.marine,id)&&!save())state.marine=old;}
  function seaGuide(){open('seaWorld',()=>{paragraph(text('seaGuide'));button(text('seaHarbor'),()=>map(ports[0],'world'));paragraph(text('seaDiscovered')+' '+number.format(state.marine.seen.length)+' / '+number.format(species.length));for(const p of species)if(state.marine.seen.includes(p.id))paragraph(text('seaSpecies_'+p.id)+' · '+text('seaInfo_'+p.id));});}
  function startTransit(mode,from,to){
    const s=state.transport;if(s.active)return s.active.mode===mode&&s.active.from===from&&s.active.to===to?s.active:null;
    if(storage.writable?.()===false)return null;const oldMoney=state.money,oldLedger=state.ledger.slice();
    const fare=mode==='truck'?0:Math.floor(numberSetting(text('transportFare_'+mode),0,0,1000)),wage=mode==='truck'?Math.floor(numberSetting(text('transportTruckWage'),30,0,1000))+careerBonus(s.counts.truck):0;
    if(state.money<fare||!beginTransport(s,{id:globalThis.crypto?.randomUUID?.()??String(Date.now()),mode,from,to,fare,wage,cargo:cargoFor(s.counts.truck)}))return null;
    if(!debit(fare,'ledgerTransportFare')||!save()){s.active=null;state.money=oldMoney;state.ledger=oldLedger;return null;}return s.active;
  }
  function finishTransit(id){const s=state.transport;if(storage.writable?.()===false)return false;try{if(JSON.parse(storage.getItem(storageKey))?.transport?.active?.id!==id)return false;}catch{return false;}const a=finishTransport(s,id);if(!a)return false;if(!earn(a.wage,'ledgerTransportWage')){s.active=a;s.counts[a.mode]--;return false;}if(a.mode==='truck')dailyEvent('work');return true;}
  function transportStation(item){const p=stations.find(p=>p.id===item.stationId);if(!p)return;open(p.title,()=>{const active=state.transport.active;paragraph(text('transportIntro'));if(active){paragraph(text('transportMode_'+active.mode)+' · '+text(stations.find(p=>p.id===active.to).title));if(active.from===p.id)button(text('jobResume'),()=>{panel.close();beginTransit(active);});else button(text('navigationStart'),()=>map(stations.find(p=>p.id===active.from),'world'));button(text('jobCancel'),()=>{state.transport.active=null;if(!save())state.transport.active=active;transportStation(item);});return;}for(const mode of transportModes){paragraph(text('transportMode_'+mode));if(mode==='truck')paragraph(text('transportCargo')+' '+text('transportCargo_'+cargoFor(state.transport.counts.truck)));for(const dest of stations.filter(d=>d!==p))button(text(dest.title),()=>{const s=startTransit(mode,p.id,dest.id);if(!s){paragraph(text('notEnough'));return;}panel.close();beginTransit(s);});}});}
  function transportGuide(){open('transportStation',()=>{for(const p of stations)button(text(p.title),()=>map(p,'world'));for(const m of transportModes)paragraph(text('transportMode_'+m)+' · '+number.format(state.transport.counts[m]));if(state.transport.active)button(text('jobResume'),()=>map(stations.find(p=>p.id===state.transport.active.from),'world'));});}
  function finishSport(id,elapsed){if(storage.writable?.()===false)return false;const old=cleanSports(state.sports),result=recordSport(state.sports,id,Math.round(elapsed*10)/10);if(!result)return false;const reward=result.first?Math.floor(numberSetting(text('sportReward'),15,0,1000)):0;if(!earn(reward,'ledgerSport')){state.sports=old;return false;}open('sport_'+id,()=>{paragraph(text('sportComplete'));paragraph(text('sportBest')+' '+result.best.toFixed(1)+' '+text('sportSeconds'));if(reward)paragraph(text('jobReward')+' '+number.format(reward));});return true;}
  function sportStation(item){const a=sportSites.find(a=>a.id===item.sportId);if(!a)return;open(a.title,()=>{paragraph(text('sportInfo_'+a.id));const score=state.sports[a.id];if(score){paragraph(text('sportBest')+' '+score.best.toFixed(1)+' '+text('sportSeconds'));paragraph(text('jobCompleted')+' '+number.format(score.count));}button(text('districtStart'),()=>{panel.close();if(!beginSport(a.id))open(a.title,()=>paragraph(text('travelUnavailable')));});});}
  function sportGuide(){open('sportGuide',()=>{for(const a of sportDestinations){const s=state.sports[a.id];paragraph(text(a.title)+(s?' · '+text('sportBest')+' '+s.best.toFixed(1):''));button(text('navigationStart')+' · '+text(a.title),()=>map(a,'world'));}});}
  const animalId=()=>globalThis.crypto?.randomUUID?.()??String(Date.now())+'-'+Math.random().toString(36).slice(2);
  function animalCommit(action){if(storage.writable?.()===false)return false;const old=cleanAnimals(state.animals);if(!action(state.animals))return false;if(!save()){state.animals=old;return false;}return true;}
  function animalNameField(value=''){const input=document.createElement('input');input.type='text';input.maxLength=24;input.value=value;input.placeholder=text('animalName');input.setAttribute('aria-label',text('animalName'));content.append(input);return input;}
  function animalDetail(a,item){const species=animalSpecies.find(p=>p.id===a.species);open(species.title,()=>{paragraph((a.name||text(species.title))+' · '+text(a.sex==='male'?'animalMale':'animalFemale')+' · '+text(a.young?'animalYoung':'animalAdult'));paragraph(text('animalCareCount')+' '+number.format(a.care));paragraph(text('animalCheckups')+' '+number.format(a.checkups));const name=animalNameField(a.name);button(text('animalRename'),()=>{if(animalCommit(s=>renameAnimal(s,a.id,name.value)))animalPen(item);});for(const kind of ['feed','brush','play']){const b=button(text('animalCare_'+kind),()=>{panel.close();animateWork(item,()=>{if(animalCommit(s=>careAnimal(s,a.id,kind))){dailyEvent('animal');animalPen(item);}else animalPen(item);},kind==='feed'?'feed':'collect');});if(kind==='feed')b.disabled=a.fed;}
    if(species.product&&a.ready>0)button(text('animalCollect')+' · '+text('animalProduct_'+species.product),()=>{if(animalCommit(s=>collectAnimal(s,a.id))){dailyEvent('animal');animalPen(item);}});
    if(!a.young&&a.care-a.bredAt>=5){const partners=state.animals.animals.filter(b=>b.species===a.species&&b.sex!==a.sex&&!b.young&&b.care-b.bredAt>=5);if(partners.length&&state.animals.animals.filter(b=>b.species===a.species).length<capacity){paragraph(text('animalBreed'));const babyName=animalNameField();for(const b of partners)button((b.name||text(species.title))+' · '+text('animalBreed'),()=>{if(animalCommit(s=>breedAnimal(s,a.id,b.id,animalId(),babyName.value,s.animals.length%2?'female':'male')))animalPen(item);});}}
    button(text('animalBack'),()=>animalPen(item));
  });}
  function animalPen(item){const a=animalSpecies.find(p=>p.id===item.speciesId);if(!a)return;open(a.title,()=>{paragraph(text('animalInfo_'+a.id));if(a.reserve){paragraph(text('animalReserveOnly'));const b=button(text(state.animals.reserveSeen?'animalReserveSeen':'animalObserve'),()=>{if(animalCommit(s=>{if(s.reserveSeen)return false;s.reserveSeen=true;return true;}))animalPen(item);});b.disabled=state.animals.reserveSeen;return;}const owned=state.animals.animals.filter(p=>p.species===a.id);paragraph(number.format(owned.length)+' / '+number.format(capacity));for(const p of owned)button((p.name||text(a.title))+' · '+text(p.sex==='male'?'animalMale':'animalFemale')+' · '+text(p.young?'animalYoung':'animalAdult'),()=>animalDetail(p,item));if(owned.length>=capacity)return;const price=Math.floor(numberSetting(text('animalPrice_'+a.id),a.price,0,10000));paragraph(text('animalAdopt')+' · '+number.format(price)+' '+text('coins'));const name=animalNameField();for(const sex of ['male','female'])button(text('animalAdopt')+' · '+text(sex==='male'?'animalMale':'animalFemale'),()=>{const old=cleanAnimals(state.animals),moneyBefore=state.money,ledger=state.ledger.slice();if(state.money<price){paragraph(text('notEnough'));return;}if(!adoptAnimal(state.animals,a.id,sex,name.value,animalId())||!debit(price,'ledgerAnimalAdopt')||!save()){state.animals=old;state.money=moneyBefore;state.ledger=ledger;return;}animalPen(item);});});}
  function animalService(item){const vet=item.serviceId==='vet';open(vet?'animalVet':'animalMarket',()=>{if(vet){paragraph(text('animalVetInfo'));for(const a of state.animals.animals)button((a.name||text('animal_'+a.species))+' · '+text('animalCheckup'),()=>{if(animalCommit(s=>careAnimal(s,a.id,'vet')))animalService(item);});}else{industryPickup('animals',state.animals.stock,()=>animalService(item));for(const p of animalProducts){const qty=state.animals.stock[p],price=Math.floor(numberSetting(text('animalProductPrice_'+p),5,0,1000));paragraph(text('animalProduct_'+p)+' · '+number.format(qty));if(qty>0)button(text('animalSell')+' · '+number.format(qty*price)+' '+text('coins'),()=>{const old=cleanAnimals(state.animals),amount=sellAnimalProduct(state.animals,p,qty,price);if(amount===null)return;if(!earn(amount,'ledgerAnimalSale')){state.animals=old;return;}dailyEvent('sale');animalService(item);});}}});}
  function animalGuide(){open('animalGuide',()=>{paragraph(text('animalNoPenalty'));for(const a of animalPlaces){const sp=animalSpecies.find(s=>s.title===a.title);if(sp&&!sp.reserve)paragraph(text(a.title)+' · '+number.format(state.animals.animals.filter(p=>p.species===sp.id).length));button(text(a.title),()=>map(a,'world'));}});}
  function industryCommit(action,amount=0,reason='ledgerIndustryWork'){
    if(storage.writable?.()===false||!Number.isSafeInteger(amount)||!Number.isSafeInteger(state.money+amount)||state.money+amount<0)return false;
    try{const saved=JSON.parse(storage.getItem(storageKey));if(saved?.industry&&cleanIndustry(saved.industry).seq!==state.industry.seq)return false;}catch{return false;}
    const old=cleanIndustry(state.industry),farmOld={...state.farm.stock},animalOld={...state.animals.stock},moneyOld=state.money,ledgerOld=state.ledger.slice();
    const rollback=()=>{state.industry=old;Object.assign(state.farm.stock,farmOld);Object.assign(state.animals.stock,animalOld);state.money=moneyOld;state.ledger=ledgerOld;bank.textContent=money();};
    if(!action(state.industry))return false;
    if(!industryRecordFinance(state.industry,amount)){rollback();return false;}
    const ok=amount>0?earn(amount,reason):amount<0?(debit(-amount,reason)&&save()):save();
    if(!ok){rollback();return false;}return true;
  }
  const industryQty=(p,n)=>text('industryProduct_'+p)+' × '+number.format(n);
  const industryLimit=()=>Math.floor(numberSetting(text('industryCargoLimit'),5,1,20));
  function industryCargoInfo(){
    const c=state.industry.cargo;if(!c){paragraph(text('industryCargoEmpty'));return;}
    paragraph(text('industryCargo')+' · '+industryQty(c.product,c.qty)+' · '+text('industry_'+c.to));
    if(c.truckId){
      paragraph(text('industryFreightHelp'));
      const source=freightDock(c.from),wage=Math.floor(numberSetting(text('industryDeliveryWage'),3,0,1000)),session=freightSession(state.industry,wage);
      if(source&&Math.hypot(position().x-source.x,position().z-source.z)<3.5&&session){
        button(text('industryFreightStart')+' · '+number.format(wage)+' '+text('coins'),()=>{panel.close();if(!beginFreight(session))open('industryGuide',()=>paragraph(text('industryFailed')));});
      }else if(source)button(text('industryFreightReturn')+' · '+text(source.title),()=>map({...source,travel:true,outer:true},'world'));
    }else{const dest=industryPlaces.find(p=>p.title==='industry_'+c.to);if(dest)button(text('navigationStart')+' · '+text(dest.title),()=>map(dest,'world'));}
  }
  function finishIndustryFreight(session){
    const s=state.industry;if(!industryCommit(v=>completeFreight(v,s.seq,session),session.wage,'ledgerIndustryDelivery'))return false;dailyEvent('work');return true;
  }
  function industryPickup(from,inventory,back){paragraph(text('industryPickup'));industryCargoInfo();if(state.industry.cargo)return;const seq=state.industry.seq;for(const p of industryRaw){const n=Math.min(inventory[p]||0,industryLimit());if(n)button(text('industryLoad')+' · '+industryQty(p,n),()=>{if(industryCommit(s=>industryLoad(s,seq,from,p,n,inventory)))back();else paragraph(text('industryFailed'));});}}
  function industrySupplierPanel(item){open('industrySupplier',()=>{
    paragraph(text('industrySupplierHelp'));paragraph(text('industryBalance')+' '+money());
    const seq=state.industry.seq;
    for(const p of Object.keys(industrySupplier)){
      const price=Math.floor(numberSetting(text('industrySupplyPrice_'+p),industrySupplier[p],0,10000)),stock=state.industry.stock.depot[p];
      paragraph(industryQty(p,stock)+' · '+number.format(price)+' '+text('coins'));
      for(const n of [...new Set([1,industryLimit()])]){
        const b=button(text('industryBuy')+' · '+industryQty(p,n)+' · '+number.format(n*price)+' '+text('coins'),()=>{
          if(industryCommit(s=>industryBuySupply(s,seq,p,n,price,state.money),-n*price,'ledgerIndustrySupply'))industrySupplierPanel(item);else paragraph(text('industryFailed'));
        });
        b.disabled=state.money<n*price||stock+n>9999;
      }
    }
    button(text('industryBack'),()=>industryPanel(item));
  });}
  function industryFinancePanel(){open('industryFinance',()=>{
    const a=state.industry.finance;
    paragraph(text('industryFinanceHelp'));
    paragraph(text('industryIncome')+' '+number.format(a.income)+' '+text('coins'));
    paragraph(text('industryExpenses')+' '+number.format(a.expense)+' '+text('coins'));
    paragraph(text('industryNet')+' '+number.format(a.income-a.expense)+' '+text('coins'));
    button(text('industryBack'),industryGuide);
  });}
  function industryGuide(){open('industryGuide',()=>{paragraph(text('industryHelp'));button(text('industryFinance'),industryFinancePanel);industryCargoInfo();shiftInfo();for(const a of industryPlaces)button(text(a.title),()=>map(a,'world'));for(const k of ['farmSell','animalMarket']){const p=locations.find(p=>p.title===k);if(p)button(text(k),()=>map(p,k==='farmSell'?true:'world'));}paragraph(text('industryDeliveries')+' '+number.format(state.industry.deliveries));for(const r of [...state.industry.receipts].reverse().slice(0,10))paragraph(text('industryReceipt')+' '+number.format(r.id)+' · '+industryQty(r.product,r.qty)+' · '+number.format(r.amount)+' '+text('coins'));});}
  function shiftInfo(){const a=state.industry.shift;if(!a)return;
    const next=nextShift(state.industry),p=shiftPoints.find(p=>p.siteId===next.site&&p.stage===next.stage);
    paragraph(text('industryCareer_'+a.site)+' · '+text('industryStage_'+next.stage)+' · '+number.format(a.step+1)+' / 4');
    paragraph(text('jobReward')+' '+number.format(a.wage)+' '+text('coins'));
    if(p)button(text('navigationStart')+' · '+text('industryStage_'+next.stage),()=>map({...p,title:'industryStage_'+next.stage},'world'));
    const seq=state.industry.seq;button(text('jobCancel'),()=>{if(industryCommit(s=>cancelShift(s,seq,a.id)))industryGuide();else paragraph(text('industryFailed'));});
  }
  function shiftPanel(item){
    const a=state.industry.shift,next=nextShift(state.industry);if(!a||next.site!==item.siteId||next.stage!==item.stage)return;
    open('industryCareer_'+a.site,()=>{
      paragraph(text('industryStage_'+item.stage)+' · '+number.format(a.step+1)+' / 4');
      paragraph(text(item.stage==='process'?'industryOperation_'+machineKinds[a.site]:'industryTask_'+item.stage));
      const seq=state.industry.seq,duration=numberSetting(text('industryDuration_'+a.site),2,.5,5),amount=a.step===3?a.wage:0;
      button(text('jobDoStep'),()=>{panel.close();animateWork(item,()=>{
        if(industryCommit(s=>advanceShift(s,seq,a.id,a.site,item.stage),amount,'ledgerIndustryWork')){
          if(item.stage==='pack'){dailyEvent('work');open('industryCareer_'+a.site,()=>{paragraph(text('jobReward')+' '+number.format(amount)+' '+text('coins'));button(text('industryGuide'),industryGuide);});}
          else open('industryCareer_'+a.site,()=>shiftInfo());
        }else open('industryCareer_'+a.site,()=>paragraph(text('industryFailed')));
      },'industry_'+item.stage,duration);});
    });
  }
  function industryPanel(item){const site=industrySites.find(s=>s.id===item.siteId);if(!site)return;open('industry_'+site.id,()=>{
    const s=state.industry,seq=s.seq,inv=s.stock[site.id];paragraph(text('industryStock'));for(const p of industryProducts)if(inv[p])paragraph(industryQty(p,inv[p]));
    if(item.kind==='industryDock'){industryCargoInfo();if(site.id==='depot')button(text('industrySupplier'),()=>industrySupplierPanel(item));if(s.cargo?.to===site.id&&!s.cargo.truckId){const wage=Math.floor(numberSetting(text('industryDeliveryWage'),3,0,1000));button(text('industryUnload')+' · '+number.format(wage)+' '+text('coins'),()=>{if(industryCommit(v=>industryDeliver(v,seq,site.id),wage,'ledgerIndustryDelivery'))industryPanel(item);else paragraph(text('industryFailed'));});}
      if(!s.cargo)for(const p of industryProducts){if(!inv[p]||!industryRoute(site.id,p))continue;const n=Math.min(inv[p],industryLimit());button(text('industryLoad')+' · '+industryQty(p,n),()=>{if(industryCommit(v=>industryLoad(v,seq,site.id,p,n,null,true)))industryPanel(item);else paragraph(text('industryFailed'));});}if(site.id!=='depot')paragraph(text('industryEnter'));
    }else if(site.input){const rank=industryRank(s.counts[site.id]),cost=Math.floor(numberSetting(text('industryCost_'+site.id),site.cost,1,20)),batches=Math.min(1+rank,3,Math.floor(inv[site.input]/cost),9999-inv[site.output]),wage=Math.floor(numberSetting(text('industryWage_'+site.id),site.wage,0,1000)),duration=numberSetting(text('industryDuration_'+site.id),2,0.5,5);paragraph(text('industryRecipe')+' · '+industryQty(site.input,cost)+' → '+industryQty(site.output,1));paragraph(text('industryExperience')+' '+number.format(s.counts[site.id])+' · '+text('industryRank_'+rank));
      paragraph(text('industryCareer_'+site.id));paragraph(text('industryShiftHelp'));
      if(s.shift){shiftInfo();}else if(batches>0)for(let n=1;n<=batches;n++)button(text('jobStart')+' · '+industryQty(site.output,n)+' · '+number.format(wage*n)+' '+text('coins'),()=>{
        if(industryCommit(v=>startShift(v,seq,site.id,n,cost,wage*n)))industryPanel(item);else paragraph(text('industryFailed'));
      });else paragraph(text('industryMissing'));
    }else if(site.id==='market'){for(const p of Object.keys(industryPrices)){if(!inv[p])continue;const n=Math.min(20,inv[p]),price=Math.floor(numberSetting(text('industryPrice_'+p),industryPrices[p],0,10000));button(text('industrySell')+' · '+industryQty(p,n)+' · '+number.format(n*price)+' '+text('coins'),()=>{if(industryCommit(v=>Boolean(industrySell(v,seq,p,n,price)),n*price,'ledgerIndustrySale'))industryPanel(item);else paragraph(text('industryFailed'));});}for(const r of [...s.receipts].reverse().slice(0,5))paragraph(text('industryReceipt')+' '+number.format(r.id)+' · '+industryQty(r.product,r.qty)+' · '+number.format(r.amount)+' '+text('coins'));}
    button(text('industryGuide'),industryGuide);
  });}
  function guide() {
    open('activityGuide',()=>{
      paragraph(text('guideChoices'));button(text('natureGuide'),natureGuide);button(text('seaWorld'),seaGuide);button(text('transportStation'),transportGuide);button(text('sportGuide'),sportGuide);button(text('animalGuide'),animalGuide);button(text('industryGuide'),industryGuide);
      button(text('mapOverview'),()=>map(null,true));
      if(taxiLocation) button(text(trip()?'dailyTaxiContinue':'taxiJob'),showTaxiMap);
      for(const key of ['airport_central','airport_north','airport_south','airport_regionalNorth','airport_regionalEast','property_a','property_b','furnitureShop','carShowroom','garage_fuel','garage_wash','garage_repair','farmFields','farmAnimals','farmSell']){const place=locations.find(p=>p.title===key);if(place)button(text(key),()=>map(place,true));}
      button(text(lessons.completedToday()?'dailyLessonDone':'dailyLesson'),()=>lessons.show(open));
      for(const [kind,key] of [['school','studySchool'],['supermarket','takeCart'],['bookshop','libraryTask'],['park','parkTask'],['home','mother']]) {
        const place=locations.find(x=>x.title===kind);
        if(!place) continue;
        button(text(key),()=>map(place));
      }
    });
  }
  function districtWin(area) {
    adventure=null;
    const day=today();
    const first=state.districtWins[area.id]!==day;
    if(first){state.districtWins[area.id]=day;earn(15);}
    open(area.id,()=>paragraph(first?text('districtReward')+' '+number.format(15):text('districtRepeatDone')));
  }
  function districtGame(area) {
    let cursor=0, retry=false;
    function round() {
      open(area.id,()=>{
        paragraph(area.task+' · '+number.format(cursor+(area.tiles?0:1))+' / '+number.format((area.tiles??area.questions).length));
        if(retry) paragraph(text('tryAgain'));
        if(area.tiles) {
          for(const [index,label] of area.tiles.map((label,index)=>[index,label]).reverse()) {
            if(index<cursor) continue;
            button(label,()=>choose(index===cursor));
          }
        } else {
          const [prompt,correct,wrong]=area.questions[cursor];
          paragraph(prompt);
          for(const option of cursor%2?[correct,wrong]:[wrong,correct]) button(option,()=>choose(option===correct));
        }
      });
    }
    function choose(success) {
      retry=!success;
      if(success && ++cursor===(area.tiles??area.questions).length) {districtWin(area);return;}
      round();
    }
    round();
  }
  function districtAction(kind,item) {
    const {area,index}=item;
    if(kind==='districtStart') {
      open(area.id,()=>{
        paragraph(area.task);
        if(area.stops) {
          if(adventure?.area!==area) button(text('districtStart'),()=>{adventure={area,index:0};panel.close();});
          else paragraph(text('districtNextStop')+' '+area.stops[adventure.index]);
        } else button(text('districtStart'),()=>districtGame(area));
      });
    } else if(adventure?.area===area && adventure.index===index) {
      adventure.index++;
      if(adventure.index===area.stops.length) districtWin(area);
      else open(area.id,()=>paragraph(text('districtNextStop')+' '+area.stops[adventure.index]));
    }
  }
  // Activities get a picture and a name on the map so children can find them.
  const activityTitles=[...sportDestinations.map(a=>a.title),'animal_horse',...townTitles];
  const mapGroups=[['mapTowns',townTitles],['mapActivities',activityTitles.filter(t=>!townTitles.includes(t))]];
  const activityIcon=title=>activityTitles.includes(title)?text('mapIcon_'+title):'';
  function spreadPins(pins,width,height){
    for(let turn=0;turn<60;turn++)for(let i=0;i<pins.length;i++)for(let j=i+1;j<pins.length;j++){
      const a=pins[i],b=pins[j],dx=(b.left-a.left)*width/100||.1,dy=(b.top-a.top)*height/100||.1,d=Math.hypot(dx,dy),gap=33;
      if(d>=gap)continue;const push=(gap-d)/d/2;
      a.left-=dx*push*100/width;b.left+=dx*push*100/width;a.top-=dy*push*100/height;b.top+=dy*push*100/height;
    }
    for(const p of pins){p.marker.style.left=Math.max(5,Math.min(95,p.left))+'%';p.marker.style.top=Math.max(6,Math.min(94,p.top))+'%';}
  }
  function map(goal=null, overview=mapMode(goal,position())) {
    const mode=overview===true?mapMode(goal,position())==='world'?'world':'city':overview===false?'center':overview;
    open('cityMap',()=>{
      mapBounds=mapExtent(mode);
      for(const [groupTitle,titles] of mapGroups){
      const activities=document.createElement('section');activities.className='city-map-activities';
      const heading=document.createElement('strong');heading.textContent=text(groupTitle);activities.append(heading);
      const chips=document.createElement('div');activities.append(chips);
      for(const title of titles){
        const point=locations.find(p=>p.title===title);if(!point)continue;
        const chip=document.createElement('button'),icon=document.createElement('span'),name=document.createElement('small');
        chip.type='button';icon.textContent=activityIcon(title);icon.setAttribute('aria-hidden','true');name.textContent=text(title);chip.append(icon,name);
        if(goal===point)chip.setAttribute('aria-current','location');
        chip.onclick=()=>{map(point,'world');[...content.querySelectorAll('button')].find(b=>b.textContent===text('navigationStart'))?.scrollIntoView({block:'nearest'});};chips.append(chip);
      }
      content.append(activities);
      }
      const atlas=document.createElement('div');atlas.className='city-map-board';
      atlas.dataset.overview=String(mode==='city');atlas.dataset.mode=mode;
      if(mode==='world'){const sea=document.createElement('i');sea.className='city-map-sea';sea.style.left=(50+44*coast/mapBounds.x)+'%';atlas.append(sea);for(const a of islands){const isle=document.createElement('i');isle.className='city-map-island';isle.style.left=(50+44*a.x/mapBounds.x)+'%';isle.style.top=(50+44*a.z/mapBounds.z)+'%';isle.style.width=(88*a.r/mapBounds.x)+'%';isle.style.height=(88*a.r/mapBounds.z)+'%';atlas.append(isle);}}
      if(mode==='world'){const water=document.createElement('i');water.className='city-map-river';water.style.left=(50+44*river.x/mapBounds.x)+'%';water.style.width=Math.max(2,88*river.half/mapBounds.x)+'%';atlas.append(water);const pond=document.createElement('i');pond.className='city-map-lake';pond.style.left=(50+44*lake.x/mapBounds.x)+'%';pond.style.top=(50+44*lake.z/mapBounds.z)+'%';pond.style.width=(88*lake.rx/mapBounds.x)+'%';pond.style.height=(88*lake.rz/mapBounds.z)+'%';atlas.append(pond);}
      for(const [direction,values] of Object.entries(mode==='world'?outerRoads:cityRoads)) {
        for(const value of values) {
          const vertical=direction==='vertical';
          const limit=vertical?mapBounds.x:mapBounds.z;
          if(Math.abs(value)>limit) continue;
          const road=document.createElement('i');road.className='city-map-road '+direction;
          road.style[vertical?'left':'top']=(50+44*value/limit)+'%';atlas.append(road);
        }
      }
      for(const [id,label] of [['center','mapCenter'],['city','mapOverview'],['world','mapWorld']]){const b=button(text(label),()=>map(goal,id));b.disabled=mode===id;}
      const center={title:'regionCore',x:0,z:5,travel:true};
      const places=mode==='world'?[center,...locations.filter(point=>point.outer)]:mode==='city'?[center,...locations.filter(point=>!point.outer&&(point.travel||Math.abs(point.x)>47||Math.abs(point.z)>43))]:
        locations.map(point=>point===taxiStand?taxiLocation:point).filter(point=>Math.abs(point.x)<=47&&Math.abs(point.z)<=43);
      const legend=document.createElement('ul');legend.className='city-map-legend';
      const activityPins=[];
      places.forEach((point,index)=>{
        const picture=activityIcon(point.title);
        const marker=document.createElement('button');
        marker.type='button';marker.className='city-map-pin';
        marker.textContent=number.format(index+1);marker.setAttribute('aria-label',text(point.title));
        marker.dataset.name=text(point.title);
        if(picture){marker.classList.add('city-map-activity');marker.textContent=picture;}
        if(goal===point) marker.setAttribute('aria-current','location');
        marker.onclick=()=>map(point,mode);
        const row=document.createElement('li'), label=document.createElement('button');
        label.type='button';label.textContent=marker.textContent+' · '+text(point.title);
        label.onclick=marker.onclick;
        row.append(label);legend.append(row);
        place(marker,point);atlas.append(marker);
        if(picture)activityPins.push({marker,left:parseFloat(marker.style.left),top:parseFloat(marker.style.top)});
      });
      const carePlace=[null,'clinic','pharmacy','home',null][state.care];
      const adventurePlace=adventure&&locations.find(place=>place.title===adventure.area.id);
      const destination=goal??navGoal??trip()??locations.find(x=>x.title===carePlace)??adventurePlace??(hasShopping()?home:null);
      mapDot=document.createElement('span');mapDot.className='city-map-you';
      mapDot.setAttribute('aria-label',text('youAreHere'));atlas.append(mapDot);
      mapLabel=document.createElement('p');
      content.append(atlas,mapLabel);
      if(activityPins.length)spreadPins(activityPins,atlas.clientWidth||320,atlas.clientHeight||225);
      if(destination) {
        if(Math.abs(destination.x)<=mapBounds.x&&Math.abs(destination.z)<=mapBounds.z){const target=document.createElement('span');target.className='city-map-pin taxi-map-destination';
        target.textContent='◆';target.title=text(destination.title);place(target,destination);atlas.append(target);}
        paragraph(text('mapDestination')+' '+text(destination.title));
        button(text('navigationStart'),()=>navigate(destination));
        if(navGoal)button(text('navigationCancel'),()=>{navGoal=null;map(goal,mode);});
        if(destination.travel && !trip() && state.care!==1)
          button(text('travelThere'),()=>{
            if(travel(destination)) panel.close();
            else paragraph(text('travelUnavailable'));
          });
      }
      content.append(legend);
      updateMap();
    });
  }
  function place(element,point) {
    const clamp=value=>Math.max(3,Math.min(97,value));
    element.style.left=clamp(50+44*point.x/mapBounds.x)+'%';
    element.style.top=clamp(50+44*point.z/mapBounds.z)+'%';
  }
  function updateMap() {
    if(!mapDot||!panel.open) return;
    const point=position();
    const outside=Math.abs(point.x)>mapBounds.x||Math.abs(point.z)>mapBounds.z;mapDot.hidden=outside;if(!outside)place(mapDot,point);
    const label=text('youAreHere')+(outside?' · '+text('outsideMapView'):'');
    if(mapLabel.textContent!==label) mapLabel.textContent=label;
  }
  save();
  panel.querySelector('[data-life-close]').onclick=()=>panel.close();
  bank.onclick=wallet;
  document.getElementById('city-phone').onclick=phone;
  document.getElementById('daily-extra').onclick=missionsPanel;
  document.getElementById('city-map').onclick=()=>map(null,mapMode(null,position()));
  document.getElementById('city-activities').onclick=guide;
  return {get foundChests(){return state.towns.chests;},navigation,phone,missionsPanel,animalView:()=>state.animals,industryView:()=>state.industry,finishIndustryFreight,nextIndustryWork:()=>nextShift(state.industry),observeSea,visitSeaPort,finishTransit,finishSport,get natureTarget(){return natureTarget(state.nature);},carriedJobItem:()=>carriedJobItem(jobs.active),get jobSales(){return state.sales;},get aviation(){return aviation;},flightFare,startFlight,flightServe,flightFinish,flightPark,get property(){return estate;},get job(){return jobs.active;},jobPoint,farmView,carInfo,carSpeed:id=>carSpeed(carInfo(id)),updateCar,parkCar,garagePanel,get selectedNeeds(){return household.selected;},outfitFor,wardrobe,selectNeeds,updateNeeds,completeNeed,needsPanel,get schoolSession(){return state.schoolSession;},schoolSettings,get open(){return panel.open;},get trip(){return trip();},get taxiLocation(){return taxiLocation;},get taxiTrips(){return state.taxiTrips;},parkTaxi,get cart(){return cart;},get careStage(){return state.care;},get parkComplete(){return state.completedActivities.includes('parkCleanup');},earn,spend(value){if(!debit(value))return false;save();return true;},map,updateMap,taxiOffer,arriveTaxi,get adventure(){return adventure;},show(kind,item) {
    if(kind.startsWith('property')||kind==='furnitureShop'){estatePanel(kind,item);return;}
    if(kind==='jobDesk'){jobPanel(item.jobKind);return;}
    if(kind==='jobPoint'){workPoint(item);return;}
    if(kind==='carShowroom'){showroom();return;}
    if(kind.startsWith('garage_')){garagePanel(item.service,serviceCar?.(item.service));return;}
    if(['farmPlot','farmAnimal','farmSell'].includes(kind)){farmPanel(kind,item);return;}
    if(kind==='animalPen'){animalPen(item);return;}
    if(kind==='animalService'){animalService(item);return;}
    if(kind==='industryWork'){shiftPanel(item);return;}
    if(kind==='industryDock'||kind==='industryMachine'){industryPanel(item);return;}
    if(kind==='sportStart'){sportStation(item);return;}
    if(kind==='transportStation'){transportStation(item);return;}
    if(kind==='seaPort'){seaPort(item);return;}
    if(kind==='natureStart'||kind==='natureStop'){natureAction(item);return;}
    if(kind==='townTalk'){townTalk(item);return;}
    if(kind==='townChest'){townChest(item);return;}
    if(kind.startsWith('district')) {districtAction(kind,item);return;}
    if(kind==='parkCollect'||kind==='parkBin'){parkAction(kind,item);return;}
    if(exercises[kind]) {activity(kind);return;}
    if(kind==='wardrobe'){wardrobe();return;}
    if(kind==='familyHome'||familyTasks.includes(kind)){familyPanel(kind);return;}
    if(kind==='fridge'||kind==='cookMeal'){kitchen(kind);return;}
    if(kind==='listen') {mosque();return;}
    if(kind==='lessonCircle') {lessons.show(open);return;}
    if(kind==='takeCart'||kind==='checkoutCart'||kind.startsWith('cart-')) {shopping(kind);return;}
    if(purchases[kind]) buy(kind);
    else if(kind==='teach') teaching(item?.group,item);
    else care(kind);
  }};
}
