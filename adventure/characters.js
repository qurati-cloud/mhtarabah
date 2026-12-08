import * as THREE from '../runner/vendor/three.module.min.js';

const modelRequests = new Map();

function loadModel(name) {
  if (!modelRequests.has(name)) {
    modelRequests.set(name, fetch(new URL('./' + name + '.mesh', import.meta.url)).then(response => {
      if (!response.ok) throw new Error('Missing character model');
      return response.arrayBuffer();
    }).catch(error => {
      modelRequests.delete(name);
      throw error;
    }));
  }
  return modelRequests.get(name);
}

export function decodeCharacter(buffer) {
  const header = new DataView(buffer);
  const count = header.getUint32(0, true);
  const indexCount = header.getUint32(4, true);
  const colorOffset = 8 + count * 6;
  const indexOffset = colorOffset + count * 3 + count % 2;
  if (!count || count > 65535 || indexCount % 3 || indexOffset + indexCount * 2 !== buffer.byteLength) {
    throw new Error('Invalid character geometry');
  }

  const positions = Float32Array.from(new Int16Array(buffer, 8, count * 3), value => value / 8192);
  const pixels = new Uint8Array(buffer, colorOffset, count * 3);
  const colors = new Float32Array(count * 3);
  const joints = new Uint16Array(count * 4);
  const weights = new Float32Array(count * 4);
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const offset = i * 3;
    const x = positions[offset], y = positions[offset + 1];
    const side = x < 0 ? 0 : 1;
    const torsoWeight = THREE.MathUtils.smoothstep(y, .22, 1.32);
    color.setRGB(pixels[offset] / 255, pixels[offset + 1] / 255, pixels[offset + 2] / 255, THREE.SRGBColorSpace);
    color.toArray(colors, offset);
    let joint = 0, weight = 0;
    if (y < .24) {
      joint = 3 + side;
      weight = 1 - THREE.MathUtils.smoothstep(y, .12, .24);
    } else if (y > .79 && y < 1.53) {
      joint = 1 + side;
      weight = THREE.MathUtils.smoothstep(Math.abs(x), .19, .35);
    }
    joints[i * 4 + 1] = joint;
    joints[i * 4 + 2] = 5;
    weights[i * 4] = (1 - weight) * (1 - torsoWeight);
    weights[i * 4 + 1] = weight;
    weights[i * 4 + 2] = (1 - weight) * torsoWeight;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(buffer, indexOffset, indexCount), 1));
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('skinIndex', new THREE.BufferAttribute(joints, 4));
  geometry.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4));
  geometry.computeVertexNormals();
  return geometry;
}

function createRig(scene) {
  const group = new THREE.Group();
  const root = new THREE.Bone();
  const torso = new THREE.Bone();
  torso.position.y = .80;
  root.add(torso);
  const arms = [-1, 1].map(side => {
    const arm = new THREE.Bone();
    arm.position.set(side * .32, .54, .045);
    torso.add(arm);
    return arm;
  });
  const feet = [-1, 1].map(side => {
    const foot = new THREE.Bone();
    foot.position.set(side * .11, .12, 0);
    root.add(foot);
    return foot;
  });
  scene.add(group);
  return { group, root, torso, arms, feet, skeleton: null };
}

export function mountCharacters(scene, selected, onError) {
  const local=createRig(scene), peer=createRig(scene);
  peer.group.visible=false;
  const girl=selected==='habiba';
  const resources=[];
  const mat=c=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:.85});resources.push(m);return m;};
  const skin=mat(0xe6b28a), cloth=mat(girl?0xc95791:0x285b9d), trim=mat(girl?0xf2a9cc:0x7ca8d9), dark=mat(0x30231f), white=mat(0xfff8ee), iris=mat(0x392820), shoe=mat(0x493c35);
  const sphere=new THREE.SphereGeometry(1,24,16);resources.push(sphere);
  function oval(parent,m,x,y,z,a,b,c){const o=new THREE.Mesh(sphere,m);o.position.set(x,y,z);o.scale.set(a,b,c);o.castShadow=true;parent.add(o);return o;}
  function robe(parent,m,y,top,bottom,h){const g=new THREE.CylinderGeometry(top,bottom,h,32);resources.push(g);const o=new THREE.Mesh(g,m);o.position.y=y;o.castShadow=true;parent.add(o);return o;}
  for(const rig of [local,peer]){
    rig.group.add(rig.root);
    const t=rig.torso;
    robe(t,cloth,-.015,.25,girl?.34:.29,1.28);
    oval(t,cloth,0,.49,0,girl?.25:.29,.26,.19);
    oval(t,trim,0,.61,.015,.15,.055,.13);
    oval(t,skin,0,.68,0,.085,.11,.085);
    const head=new THREE.Group();head.position.set(0,.91,0);t.add(head);
    if(girl){
      oval(head,cloth,0,.035,-.055,.285,.32,.255);
      oval(head,cloth,0,-.23,-.015,.29,.20,.19);
      oval(head,trim,0,.025,.105,.233,.262,.155);
      oval(head,skin,0,.005,.16,.195,.218,.14);
    }else{
      oval(head,dark,0,.065,-.065,.268,.29,.245);
      oval(head,skin,0,-.015,.045,.225,.245,.205);
      for(const s of [-1,1]){
        oval(head,skin,s*.226,-.035,.035,.045,.075,.047);
        oval(head,dark,s*.207,.045,-.095,.065,.145,.14);
      }
      for(let i=0;i<5;i++){const lock=oval(head,dark,(i-2)*.079,.205,.085,.105,.085,.15);lock.rotation.z=-.18;}
    }
    const front=girl?.278:.231;
    for(const s of [-1,1]){
      oval(head,white,s*.078,.035,front,.057,.043,.023);
      oval(head,iris,s*.078,.033,front+.021,.027,.032,.013);
      oval(head,white,s*.078-.008,.046,front+.032,.009,.009,.004);
      oval(head,dark,s*.078,.102,front-.007,.051,.012,.012);
    }
    oval(head,skin,0,-.026,front+.008,.034,.044,.045);
    oval(head,mat(0x995c50),0,-.105,front-.005,.048,.012,.012);
    for(const [i,arm] of rig.arms.entries()){
      const s=i?1:-1;arm.rotation.z=s*.24;
      oval(arm,cloth,-s*.055,-.015,0,.15,.14,.13);
      oval(arm,cloth,0,-.19,0,.105,.255,.105);
      oval(arm,trim,0,-.36,0,.087,.045,.087);
      oval(arm,skin,0,-.445,.075,.09,.105,.085);
      oval(arm,skin,-s*.065,-.42,.055,.034,.055,.035);
    }
    for(const foot of rig.feet){oval(foot,cloth,0,.17,0,.115,.30,.115);oval(foot,shoe,0,-.035,.06,.11,.09,.17);}
  }
  return {avatar:local.group,arms:local.arms,feet:local.feet,peerAvatar:peer.group,
    crouch(amount){local.torso.position.y=.80-.36*amount;local.torso.rotation.x=.20*amount;for(const [i,a] of local.arms.entries()){a.rotation.z=(i?1:-1)*(.24+.18*amount);a.position.z=.045+.10*amount;}},
    dispose(){for(const rig of [local,peer])scene.remove(rig.group);for(const r of resources)r.dispose();}
  };
}
