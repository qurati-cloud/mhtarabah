import * as THREE from '../runner/vendor/three.module.min.js';
export function buildFarm(scene,{box,round,block,mark,locations,buildingRoof}){
  const plots=[],animals=[];
  const soil=0x956945,wood=0xa4835f;
  const x=-91,z=8;
  box(scene,x,.015,z,18,.08,16,0xb7c88a);
  for(let i=0;i<8;i++){
    const px=x-6+(i%4)*4,pz=z-4+Math.floor(i/4)*5;
    box(scene,px,.08,pz,2.8,.18,3.4,soil);
    const crop=new THREE.Group();crop.position.set(px,.17,pz);scene.add(crop);
    const plants=[];
    for(const dx of [-.75,0,.75])for(const dz of [-.9,0,.9]){
      const g=new THREE.Group();g.position.set(dx,0,dz);crop.add(g);
      box(g,0,.29,0,.085,.58,.085,0x548344);
      for(const side of [-1,1]){const leaf=round(g,new THREE.SphereGeometry(.23,8,6),side*.15,.30,0,0x5e9a52);leaf.scale.set(1,.28,.65);leaf.rotation.z=side*.35;}
      const produce=round(g,new THREE.SphereGeometry(.15,8,6),0,.60,0,0xcd994b);produce.material=produce.material.clone();
      plants.push(produce);
    }
    crop.visible=false;plots.push({crop,plants,last:''});
    mark('farmPlot',px,pz+2.0,{life:true,range:1.25,plot:i});
  }
  function pen(kind,px,pz,color){
    const w=6.6,d=5.8;
    box(scene,px,.02,pz,w,.06,d,0xcdbb8a);
    for(const dx of [-w/2,w/2]){
      box(scene,px+dx,.50,pz,.13,.12,d,wood);box(scene,px+dx,.95,pz,.13,.12,d,wood);
      block(px+dx,pz,.16,d);
    }
    for(const dz of [-d/2,d/2]){
      box(scene,px,.50,pz+dz,w,.12,.13,wood);box(scene,px,.95,pz+dz,w,.12,.13,wood);block(px,pz+dz,w,.16);
    }
    for(const dx of [-w/2,0,w/2])for(const dz of [-d/2,d/2])box(scene,px+dx,.58,pz+dz,.18,1.16,.18,wood);
    buildingRoof(scene,px,pz-1.5,2.25,3.5,2.4,0xa37450,'awning');
    for(const dx of [-1.6,1.6])box(scene,px+dx,1.1,pz-1.5,.16,2.2,.16,wood);
    for(let n=0;n<(kind==='chicken'?3:2);n++){
      const rig=new THREE.Group();rig.position.set(px+Math.sin(n*2.4)*1.75,0,pz+Math.cos(n*2.4)*1.05);scene.add(rig);const legs=[];
      const chicken=kind==='chicken',cow=kind==='cow';
      const body=round(rig,new THREE.SphereGeometry(1,12,8),0,chicken?.35:.67,0,color);
      body.scale.set(chicken?.24:cow?.54:.43,chicken?.26:.43,chicken?.34:cow?.90:.63);
      const head=round(rig,new THREE.SphereGeometry(1,12,8),0,chicken?.58:.90,chicken?.25:cow?.78:.57,cow?0xb7aa92:color);
      head.scale.set(chicken?.13:.26,chicken?.14:.28,chicken?.14:.30);
      if(chicken){round(rig,new THREE.ConeGeometry(.08,.20,8),0,.56,.40,0xd5a13e).rotation.x=Math.PI/2;round(rig,new THREE.SphereGeometry(.065,8,6),0,.72,.25,0xc96446);}
      else{
        for(const side of [-1,1]){const ear=round(rig,new THREE.SphereGeometry(.13,8,6),side*.26,.98,cow?.78:.57,0x9c886b);ear.scale.set(1.4,.45,.75);}
        if(cow)for(const side of [-1,1]){const spot=round(rig,new THREE.SphereGeometry(.28,8,6),side*.46,.72,-.21,0x575448);spot.scale.set(.35,1,1.3);}
      }
      for(const dx of chicken?[-.10,.10]:[-.30,.30])for(const dz of chicken?[0]:[-.40,.40])legs.push(box(rig,dx,chicken?.11:.22,dz,chicken?.05:.13,chicken?.22:.44,chicken?.06:.15,0x76654e));
      animals.push({rig,legs,px,pz,n,kind});
    }
    box(scene,px,.32,pz+d/2+.6,1.6,.45,.46,0xb68b57);
    mark('farmAnimal',px,pz+d/2+1.25,{life:true,range:1.3,animal:kind});
  }
  pen('chicken',-98,22,0xe8d4aa);pen('cow',-90,22,0xe2d9c7);pen('sheep',-82,22,0xd9d2bc);
  const sx=-82,sz=3;
  box(scene,sx,.65,sz,3.8,1.30,1.7,wood);block(sx,sz,3.8,1.7);
  buildingRoof(scene,sx,sz,2.45,4.3,2.2,0x9c7052,'awning');
  for(const dx of [-1.8,1.8])box(scene,sx+dx,1.5,sz,.15,3,.15,wood);
  for(const dx of [-1.2,0,1.2])box(scene,sx+dx,1.42,sz,.8,.30,.65,0xbca167);
  mark('farmSell',sx,sz+1.8,{life:true,range:1.6});
  locations.push({title:'farmFields',x:-91,z:12,travel:true},{title:'farmAnimals',x:-90,z:26,travel:true},{title:'farmSell',x:sx,z:sz+1.8,travel:true});
  return {update(view,time,near){
    if(!near)return;
    plots.forEach((p,i)=>{const v=view[i],key=v?.crop+':'+v?.stage;if(key===p.last)return;p.last=key;p.crop.visible=Boolean(v?.stage);p.crop.scale.setScalar(v?.stage===1?.22:v?.stage===2?.55:1);for(const produce of p.plants){produce.visible=v?.stage===3;produce.material.color.setHex({wheat:0xdab54c,tomato:0xcd5540,carrot:0xda8b3d}[v?.crop]??0xdab54c);}});
    for(const a of animals){const t=time*.24+a.n*2.4;a.rig.position.set(a.px+Math.sin(t)*1.75,0,a.pz+Math.cos(t)*1.05);a.rig.rotation.y=Math.atan2(Math.cos(t)*1.75,-Math.sin(t)*1.05);a.legs.forEach((leg,j)=>leg.rotation.x=Math.sin(time*3+j*Math.PI)*.12);}
  }};
}
