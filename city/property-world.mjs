import * as THREE from '../runner/vendor/three.module.min.js';
export function buildProperty(scene,{box,block,mark,locations,buildingRoof,cameraWalls}){
  const buildings=[],types=['sofa','table','bed','tv','shelf'];
  function structure(id,x,z,color){
    const width=11,depth=9,groups=[],furniture={},collisions={},roof=buildingRoof(scene,x,z,8.4,width,depth,color,'flat');
    const building={id,x,z,groups,roof,furniture,collisions,liftX:x+3.5,liftZ:z+2.6};buildings.push(building);
    for(let floor=1;floor<=3;floor++){
      const group=new THREE.Group();group.position.y=(floor-1)*2.8;scene.add(group);groups.push(group);collisions[floor]=[];
      const wall=(px,pz,w,d)=>{const mesh=box(group,px,1.36,pz,w,2.72,d,color);cameraWalls.push(mesh);collisions[floor].push([px,pz,w,d]);if(floor===1)block(px,pz,w,d);return mesh;};
      box(group,x,-.10,z,width,.20,depth,0xdac9aa);
      wall(x,z-4.5,11,.20);wall(x-5.5,z,.20,9);wall(x+5.5,z,.20,9);
      if(floor===1){wall(x-3.55,z+4.5,3.9,.20);wall(x+3.55,z+4.5,3.9,.20);box(group,x,2.48,z+4.5,3.15,.48,.2,color);}
      else wall(x,z+4.5,11,.20);
      for(const dx of [-3,0,3]){box(group,x+dx,1.62,z-4.62,1.45,.95,.07,0x9abecb);box(group,x+dx,1.62,z+4.62,1.45,.95,.07,0x9abecb);}
      const liftFloor=box(group,building.liftX,.02,building.liftZ,1.8,.07,1.7,0x9faeaa);
      for(const side of [-1,1])box(group,building.liftX+side*.94,1.13,building.liftZ,.12,2.25,1.78,0x879b98);
      box(group,building.liftX,1.13,building.liftZ-.89,1.9,2.25,.12,0x879b98);
      box(group,building.liftX,2.28,building.liftZ,1.9,.11,1.8,0xb3c3be);
      mark('propertyLift',building.liftX,building.liftZ+.04,{life:true,floor,building:id,range:1.15});
      if(floor===1){
        box(group,x-2.6,.53,z-1.9,2.6,1.06,.76,0xb68d64);block(x-2.6,z-1.9,2.6,.76);
        mark('propertyOffice',x-2.6,z-.9,{life:true,building:id,range:1.2});
        continue;
      }
      const aid=id+floor,slots={};furniture[aid]=slots;
      const make=(key,px,pz,w,d,build)=>{const g=new THREE.Group();g.position.set(px,0,pz);group.add(g);build(g);g.visible=false;slots[key]={g,rect:[px,pz,w,d]};};
      box(group,x-2,.035,z+.8,4.3,.055,3.5,0x93afa2);
      make('sofa',x-3.4,z-2.6,2.6,1.1,g=>{box(g,0,.34,0,2.5,.55,1,0x719a94);box(g,0,.79,-.43,2.5,.60,.20,0x5f827e);for(const side of [-1,1])box(g,side*1.15,.58,0,.23,.46,.96,0x719a94);});
      make('table',x-2.2,z-.2,1.55,.9,g=>{box(g,0,.66,0,1.55,.13,.9,0xc19c72);for(const dx of [-.65,.65])for(const dz of [-.32,.32])box(g,dx,.32,dz,.10,.64,.10,0x85684e);});
      make('bed',x+2.6,z-2.3,1.55,2.2,g=>{box(g,0,.3,0,1.55,.46,2.15,0xa97f59);box(g,0,.59,0,1.48,.18,2.05,0xf8eee0);box(g,0,.70,.35,1.43,.12,1.3,0x6e90b5);box(g,0,.70,-.75,.9,.15,.35,0xfff8ec);});
      make('tv',x-4.5,z+1.8,.65,1.5,g=>{box(g,0,.35,0,.65,.70,1.5,0x9d7b56);box(g,.16,1.12,0,.13,.85,1.36,0x253940);});
      make('shelf',x+4.5,z-.3,.6,1.55,g=>{for(const y of [.3,.9,1.5]){box(g,0,y,0,.60,.09,1.55,0xb99166);for(let n=0;n<5;n++)box(g,0,y+.18,-.56+n*.27,.35,.27,.20,[0xca805e,0x83a49b,0xd0ba7c][n%3]);}for(const dz of [-.73,.73])box(g,0,.85,dz,.62,1.7,.09,0x9d7954);});
      mark('propertyInspect',x+.2,z+1.6,{life:true,floor,building:id,apartment:aid,range:1.35});
      mark('propertyFurnish',x-.3,z-1.25,{life:true,floor,building:id,apartment:aid,range:1.1});
      mark('propertyTV',x-3.65,z+1.8,{floor,building:id,apartment:aid,range:1,life:true});
      mark('sleep',x+1.35,z-2.3,{floor,building:id,apartment:aid,requiredFurniture:'bed',range:1,seatX:x+2.6,seatZ:z-2.3,seatY:(floor-1)*2.8+.63});
    }
    locations.push({title:'property_'+id,x,z:z+5.3,travel:true});
  }
  structure('a',72,14,0xb6c3a8);structure('b',87,14,0xbfc3d0);
  const sx=74,sz=31;
  box(scene,sx,.025,sz,11,.08,7,0xd9c5a6);
  buildingRoof(scene,sx,sz,3.1,11,7,0x8f9b91,'awning');
  for(const dx of [-5,5])for(const dz of [-3,3]){box(scene,sx+dx,1.5,sz+dz,.19,3,.19,0x7b8c82);block(sx+dx,sz+dz,.22,.22);}
  for(let i=0;i<5;i++){const x=sx-4+i*2;box(scene,x,.32,sz-.5,1.4,.64,1.2,0xb4916d);box(scene,x,.85,sz-.6,1.2,.4,.85,[0x719a94,0xc19c72,0x6e90b5,0x253940,0x9d7954][i]);block(x,sz-.5,1.4,1.2);}
  mark('furnitureShop',sx,sz+1.5,{life:true,range:1.5});locations.push({title:'furnitureShop',x:sx,z:sz+2.8,travel:true});
  let state=null;
  function at(x,z){return buildings.find(b=>Math.abs(x-b.x)<5.65&&Math.abs(z-b.z)<4.65);}
  function blocked(building,x,z,floor){
    if(Math.abs(x-building.x)>5.18||Math.abs(z-building.z)>4.18)return true;
    const rects=[...building.collisions[floor],...Object.values(building.furniture[building.id+floor]??{}).filter(v=>v.g.visible).map(v=>v.rect)];
    return rects.some(([cx,cz,w,d])=>Math.abs(x-cx)<w/2+.26&&Math.abs(z-cz)<d/2+.26);
  }
  function update(p,player,floor,transition){
    state=p;
    for(const b of buildings){
      const inside=at(player.x,player.z)===b;
      b.roof.visible=!inside;
      b.groups.forEach((g,i)=>g.visible=!inside||i+1<=Math.max(floor,transition??floor));
      for(const [id,slots] of Object.entries(b.furniture))for(const [k,v] of Object.entries(slots))v.g.visible=p.owned[id]?.[k]===true;
    }
  }
  return {buildings,at,blocked,update};
}
