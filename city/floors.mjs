import * as THREE from '../runner/vendor/three.module.min.js';

export function buildFloors(scene, {box, mark}) {
  const x=-9, z=-10.5, levels=[-2.8,0,2.8,5.6];
  const groups=levels.map(y=>{
    const group=new THREE.Group();
    group.position.y=y;
    scene.add(group);
    return group;
  });
  for (const floor of [0,2,3]) {
    const group=groups[floor];
    box(group,x,-.12,z,12.45,.24,10.2,0xb4916a);
    const wallHeight=floor===3 ? .95 : 1.55;
    for (const side of [-1,1]) {
      box(group,x+side*6.12,wallHeight/2,z,.2,wallHeight,10,0xf1dcba);
      box(group,x,wallHeight/2,z+side*5,.2+12.17,wallHeight,.2,0xf1dcba);
    }
  }
  for(const [floor,color] of [[0,0x907051],[2,0x548d85],[3,0xbd7e5a]]) {
    const group=groups[floor];
    box(group,-12.7,.02,-10,3.4,.04,3.4,color);
    for(const x of [-13.6,-11.8]) {
      box(group,x,.35,-10,.86,.10,1.15,0xd4ad7d);
      box(group,x,.19,-10,.10,.34,.10,0x6f5240);
    }
    box(group,-12.7,.65,-11.7,2.7,.12,.80,0xb98956);
    for(let j=0;j<4;j++) {
      box(group,-14+j*.54,.91,-12,.38,.42,.44,[0xdba352,0x6fa697,0xca7866,0x6085a8][j]);
    }
  }
  const [basement,,upper,roof]=groups;
  for(const x of [-13.1,-10.8,-8.5]) {
    for(const y of [.25,.74,1.23]) box(basement,x,y,-15,1.45,.10,.48,0x937053);
    for(const dx of [-.64,.64]) box(basement,x+dx,.72,-15,.08,1.45,.43,0x5d594f);
    box(basement,x,.46,-14.95,.43,.26,.39,0xd5ab6d);
  }
  box(upper,-5.45,.74,-12.75,2.12,.13,.83,0xc19567);
  for(const x of [-6.34,-4.56]) box(upper,x,.37,-12.75,.12,.74,.69,0x785944);
  box(upper,-5.5,.84,-12.8,.53,.065,.34,0xf3dfb5);
  for(const x of [-6.40,-6.18,-5.96,-5.74])
    box(upper,x,1.09,-14.9,.16,.38,.20,x<-6.1?0xd18465:0x678f81);
  box(upper,-6.06,.85,-14.9,1.26,.13,.31,0xb88659);
  for(const x of [-14.35,-3.68]) for(const z of [-14.62,-6.37]) {
    box(roof,x,.23,z,.67,.46,.68,0xa4624c);
    const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(.48,1),
      new THREE.MeshStandardMaterial({color:0x54865e}));
    shrub.position.set(x,.65,z);
    roof.add(shrub);
  }
  box(roof,-5.25,.58,-9.2,1.65,.13,.58,0xac754d);
  box(roof,-5.25,.87,-9.46,1.65,.55,.12,0xac754d);
  mark('bench',-5.25,-8.55,{floor:3,seatX:-5.25,seatZ:-9.18,seatY:6.31});
  for(const [floor,next,x] of [[1,0,-9.58],[0,1,-9.58],[1,2,-8.42],[2,1,-8.42],[2,3,-9.58],[3,2,-9.58]]) {
    const z=-13.9+(next>floor ? .65 : -.15);
    mark(next>floor ? 'stairsUp' : 'stairsDown',x,z,{floor,next,endZ:-12.4});
    const group=groups[floor];
    for(let i=0;i<8;i++) {
      const rise=(i+1)*.19*(next>floor?1:-1);
      box(group,x,rise-.09,-13.38-i*.235,.99,.18,.25,0xb67f55);
    }
    box(group,x+.54,.55,-14.15,.06,.09,1.9,0x6c5844);
  }
  // Keep inactive floors out of the interior camera's line of sight.
  return {levels, update(floor,inside) {
    groups[0].visible=floor===0;
    groups[2].visible=floor===2 || floor===3 || !inside;
    groups[3].visible=floor===3 || !inside;
  }};
}
