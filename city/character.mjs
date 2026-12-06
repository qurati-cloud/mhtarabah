import * as THREE from '../runner/vendor/three.module.min.js';

const colors = {
  grocer: {cloth:0x705044, trim:0xe1c5a1, shoes:0x403223, skin:0xb97953, hair:0x3b281d},
  baker: {cloth:0x708d76, trim:0xcbe0b9, shoes:0x37473a, skin:0xdba27f, hair:0x4c4031},
  librarian: {cloth:0x835d84, trim:0x5f3c66, shoes:0x392a43, skin:0xb67b5f, hair:0x2d2523},
  pharmacist: {cloth:0x669696, trim:0x487774, shoes:0x284243, skin:0xe9af8b, hair:0x593929},
  teacher: {cloth:0x4c666f, trim:0xd7e3df, shoes:0x33414a, skin:0x956447, hair:0x30271f},
  mohammad: {cloth:0x193c83, trim:0x254f9e, shoes:0x1c2b48, skin:0xe7aa7b, hair:0x3e291f},
  habiba: {cloth:0xd83694, trim:0xa82376, shoes:0x913568, skin:0xedaf85, hair:0x542c23},
  youngMan:{cloth:0x3c786b,trim:0x285b50,shoes:0x373d42,skin:0xdba17b,hair:0x382a22},
  youngWoman:{cloth:0x8c659f,trim:0x654877,shoes:0x594360,skin:0xe5b28b,hair:0x46352d},
  father:{cloth:0x75644e,trim:0xb5a38b,shoes:0x3e342d,skin:0xbf8a64,hair:0x403329},
  mother:{cloth:0x805d84,trim:0x5f3c66,shoes:0x392a43,skin:0xd8a681,hair:0x392d29}
};

export function mountCityCharacter(scene, name, outfit=null) {
  const palette = {...(colors[name] ?? colors.mohammad)};
  if(outfit){
    if(/^#[0-9a-f]{6}$/i.test(outfit.cloth))palette.cloth=Number.parseInt(outfit.cloth.slice(1),16);
    if(/^#[0-9a-f]{6}$/i.test(outfit.shoes))palette.shoes=Number.parseInt(outfit.shoes.slice(1),16);
  }
  const girl = ['habiba','youngWoman','mother','librarian','pharmacist'].includes(name);
  const adult = !['habiba','mohammad','youngMan','youngWoman'].includes(name);
  const avatar = new THREE.Group();
  const torso = new THREE.Group();
  torso.position.y = .72;
  avatar.add(torso);
  scene.add(avatar);

  const geometries = new Set();
  const materials = new Map();
  const sphere = new THREE.SphereGeometry(1, 22, 16);
  function mesh(parent, geometry, color, x, y, z) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({color, roughness:.72}));
    geometries.add(geometry);
    const surface = new THREE.Mesh(geometry, materials.get(color));
    surface.position.set(x,y,z);
    parent.add(surface);
    return surface;
  }
  function oval(parent, x,y,z, w,h,d,color) {
    const surface = mesh(parent,sphere,color,x,y,z);
    surface.scale.set(w,h,d);
    return surface;
  }
  function profile(parent, points, color, depth = 1) {
    const geometry = new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)), 32);
    const body = mesh(parent,geometry,color,0,0,0);
    body.scale.z=depth;
    return body;
  }
  function line(parent, points, color, radius) {
    const curve = new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point)));
    return mesh(parent,new THREE.TubeGeometry(curve,10,radius,5,false),color,0,0,0);
  }

  const robe=profile(torso, [[0,-.50],[girl?.34:.29,-.50],[girl?.35:.30,-.46],[.29,-.15],[.25,.32],[.25,.47],[.18,.55],[0,.55]], palette.cloth,.77);
  const hem=profile(torso, [[.29,-.49],[.296,-.48],[.295,-.455],[.29,-.448]],palette.trim,.77);
  if(outfit?.style==='trimmed'||outfit?.style==='striped') {
    const band=profile(torso,[[.28,-.40],[.295,-.39],[.295,-.36],[.28,-.35]],palette.trim,.77);
    if(outfit.style==='striped')profile(torso,[[.275,-.27],[.295,-.26],[.295,-.23],[.275,-.22]],palette.trim,.77);
  }
  const elbows = [];
  const arms = [-1,1].map(side => {
    const arm = new THREE.Group();
    arm.position.set(side*.235,.44,0);
    arm.rotation.z=side*.16;
    torso.add(arm);
    mesh(arm,new THREE.CapsuleGeometry(.084,.12,6,12),palette.cloth,0,-.10,0);
    const elbow = new THREE.Group();
    elbow.position.y = -.205;
    arm.add(elbow);
    elbows.push(elbow);
    mesh(elbow,new THREE.CapsuleGeometry(.072,.11,6,12),palette.cloth,0,-.086,0);
    oval(elbow,0,-.216,.01,.068,.086,.064,palette.skin);
    oval(elbow,side*-.041,-.191,.035,.037,.050,.036,palette.skin);
    return arm;
  });
  const feet = [-1,1].map(side => {
    const foot = new THREE.Group();
    foot.position.set(side*.12,.12,0);
    avatar.add(foot);
    oval(foot,0,.015,0,.093,.23,.10,palette.trim);
    oval(foot,0,-.055,.033,.105,.062,.165,palette.shoes);
    oval(foot,0,-.094,.044,.109,.024,.168,0x433a47);
    return foot;
  });
  const head = new THREE.Group();
  head.position.set(0,.81,.015);
  torso.add(head);
  if(girl) {
    // A fitted hood and a single close neck fold keep the front of the dress clear.
    oval(head,0,.02,-.06,.285,.352,.248,palette.cloth);
    oval(head,0,-.255,-.012,.245,.125,.205,palette.trim);
    line(head,[[-.21,-.17,.09],[-.14,-.263,.162],[0,-.278,.185],[.14,-.253,.162],[.21,-.165,.09]],0xeb58ab,.028);
  } else {
    oval(head,0,.08,-.08,.266,.281,.226,palette.hair);
    for(const side of [-1,1]) oval(head,side*.227,-.02,-.015,.067,.086,.062,palette.skin);
    oval(head,0,-.247,-.005,.093,.115,.09,palette.skin);
  }
  oval(head,0,-.014,.077,.218,.246,.179,palette.skin);
  if(!girl) {
    oval(head,0,.215,-.042,.267,.115,.224,palette.cloth);
    profile(head,[[.248,.168],[.254,.179],[.253,.205],[.248,.213]],palette.trim,.84);
    line(head,[[-.207,.153,.099],[-.102,.173,.180],[.028,.162,.196],[.157,.181,.136]],palette.hair,.031);
    profile(torso,[[.093,.515],[.096,.558],[.075,.568]],palette.trim,.89);
  } else {
    line(head,[[-.214,.128,.113],[-.158,.211,.173],[0,.244,.189],[.157,.215,.17],[.215,.121,.112]],0xed69b6,.023);
  }

  for(const side of [-1,1]) {
    oval(head,side*.085,.019,.235,.043,.026,.013,0xfff6e7);
    oval(head,side*.083,.018,.246,.021,.025,.008,0x523425);
    oval(head,side*.082,.018,.252,.011,.015,.006,0x201d24);
    oval(head,side*.082-.005,.029,.257,.005,.006,.004,0xffffff);
    line(head,[[side*.045,.066,.229],[side*.085,.078,.229],[side*.12,.071,.218]],palette.hair,.009);
    oval(head,side*.139,-.061,.209,.031,.022,.011,0xe3967b);
  }
  if(adult && !girl) {
    oval(head,0,-.176,.159,.165,.119,.118,palette.hair);
    oval(head,0,.228,-.02,.275,.105,.24,palette.trim);
  }
  if(name==='teacher'||name==='librarian') {
    for(const side of [-1,1]) {
      const lens=mesh(head,new THREE.TorusGeometry(.052,.009,7,20),palette.hair,side*.083,.015,.261);
      lens.scale.y=.78;
    }
  }
  oval(head,0,-.042,.254,.028,.043,.036,palette.skin);
  line(head,[[-.058,-.103,.232],[-.024,-.124,.24],[.026,-.124,.24],[.059,-.101,.23]],0x8f4c46,.009);

  const lap=oval(torso,0,-.15,.16,.285,.15,.33,palette.cloth);
  const seatedLegs=[-.12,.12].map(x=>{
    const thigh=oval(torso,x,-.17,.24,.124,.115,.26,palette.cloth);
    const shin=oval(torso,x,-.32,.405,.104,.22,.11,palette.cloth);
    return [thigh,shin];
  });
  const handPoint=new THREE.Vector3(0,-.216,.01);
  const from=new THREE.Vector3(), to=new THREE.Vector3(), pivot=new THREE.Vector3();
  const rotation=new THREE.Quaternion();
  lap.visible=false;
  for(const leg of seatedLegs) for(const section of leg) section.visible=false;
  return {avatar,arms,elbows,feet,head,
    hand(out) { return elbows[1].localToWorld(out.copy(handPoint)); },
    reach(point) {
      for(let i=0;i<6;i++) for(const joint of [elbows[1],arms[1]]) {
        joint.parent.worldToLocal(elbows[1].localToWorld(from.copy(handPoint)));
        joint.parent.worldToLocal(to.copy(point));
        pivot.copy(joint.position);
        from.sub(pivot).normalize();
        to.sub(pivot).normalize();
        joint.quaternion.premultiply(rotation.setFromUnitVectors(from,to));
      }
    },
    seat(active) {
      lap.visible=active;
      for(const leg of seatedLegs) for(const section of leg) section.visible=active;
      robe.scale.y=active ? .78 : 1;
      hem.visible=!active;
      if(!active) return;
      torso.position.y=.31;
      torso.rotation.x=.05;
      for(const foot of feet) {
        foot.position.y=-.39;
        foot.position.z=.44;
      }
    },
    crouch(amount) {
      torso.position.y = .72 - .42*amount;
      torso.rotation.x = .55*amount;
    },
    dispose() {
      geometries.forEach(geometry=>geometry.dispose());
      materials.forEach(material=>material.dispose());
    }
  };
}
