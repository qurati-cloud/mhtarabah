import * as THREE from '../runner/vendor/three.module.min.js';

// Face landmarks refer to the published front portrait in each turnaround board.
const faceReferences = {
  mohammad: {center:[1082,249], radius:[104,113]},
  habiba: {center:[1069,253], radius:[99,114]}
};
const colors = {
  mohammad: {cloth:0x193c83, trim:0x254f9e, shoes:0x1c2b48, skin:0xe7aa7b, hair:0x3e291f},
  habiba: {cloth:0xd83694, trim:0xa82376, shoes:0x913568, skin:0xedaf85, hair:0x542c23}
};

export function mountCityCharacter(scene, name) {
  const palette = colors[name] ?? colors.mohammad;
  const girl = name === 'habiba';
  const avatar = new THREE.Group();
  const torso = new THREE.Group();
  torso.position.y = .72;
  avatar.add(torso);
  scene.add(avatar);

  const geometries = new Set();
  let disposed = false;
  let portrait;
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

  profile(torso, [[0,-.50],[girl?.34:.29,-.50],[girl?.35:.30,-.46],[.29,-.15],[.25,.32],[.25,.47],[.18,.55],[0,.55]], palette.cloth,.77);
  profile(torso, [[.29,-.49],[.296,-.48],[.295,-.455],[.29,-.448]],palette.trim,.77);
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
  const faceGeometry = sphere.clone();
  const vertices = faceGeometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i);
    const y = vertices.getY(i);
    const z = vertices.getZ(i);
    if (z <= 0) continue;
    const nose = .14 * Math.exp(-((x / .17) ** 2 + ((y + .14) / .19) ** 2));
    const cheek = .04 * Math.exp(-(((Math.abs(x) - .52) / .24) ** 2 + ((y + .18) / .27) ** 2));
    vertices.setZ(i, z + nose + cheek);
  }
  faceGeometry.computeVertexNormals();
  const face = mesh(head,faceGeometry,palette.skin,0,-.014,.077);
  face.scale.set(.218,.246,.179);
  const reference = faceReferences[name] ?? faceReferences.mohammad;
  const faceMaterial = face.material.clone();
  materials.set('face', faceMaterial);
  face.material = faceMaterial;
  const portraitUniform = {value:null};
  const hasPortrait = {value:0};
  faceMaterial.onBeforeCompile = shader => {
    shader.uniforms.facePortrait = portraitUniform;
    shader.uniforms.hasFacePortrait = hasPortrait;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
varying vec3 facePosition;`).replace('#include <begin_vertex>', `#include <begin_vertex>
facePosition = position;`);
    const [cx,cy] = reference.center;
    const [rx,ry] = reference.radius;
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 facePosition;
uniform sampler2D facePortrait;
uniform float hasFacePortrait;`).replace('#include <color_fragment>', `#include <color_fragment>
vec2 portraitUV = vec2((${cx}.0 + facePosition.x * ${rx}.0) / 1250.0,
  1.0 - (${cy}.0 - facePosition.y * ${ry}.0) / 833.0);
float coverage = smoothstep(0.28, 0.65, facePosition.z) * hasFacePortrait;
if (coverage > 0.0) {
  vec3 referenceColor = texture2D(facePortrait, portraitUV).rgb;
  diffuseColor.rgb = mix(diffuseColor.rgb, referenceColor, coverage);
}`);
  };
  faceMaterial.customProgramCacheKey = () => 'city-face-' + name;
  const fallbackFeatures = new THREE.Group();
  head.add(fallbackFeatures);
  portrait = new THREE.TextureLoader().load(
    new URL('./designs/' + (girl ? 'habiba' : 'mohammad') + '-turn.webp', import.meta.url).href,
    texture => {
      if (disposed) return;
      texture.colorSpace = THREE.SRGBColorSpace;
      portraitUniform.value = texture;
      hasPortrait.value = 1;
      fallbackFeatures.visible = false;
    }, undefined, () => {}
  );
  if(!girl) {
    oval(head,0,.215,-.042,.267,.115,.224,palette.cloth);
    profile(head,[[.248,.168],[.254,.179],[.253,.205],[.248,.213]],palette.trim,.84);
    line(head,[[-.207,.153,.099],[-.102,.173,.180],[.028,.162,.196],[.157,.181,.136]],palette.hair,.031);
    profile(torso,[[.093,.515],[.096,.558],[.075,.568]],palette.trim,.89);
    line(torso,[[-.09,.541,.044],[-.058,.529,.075],[-.020,.515,.083],[-.012,.451,.091]],0xc79443,.007);
    line(torso,[[.09,.541,.044],[.058,.529,.075],[.020,.515,.083],[.012,.451,.091]],0xc79443,.007);
    for (const side of [-1,1]) {
      for (let layer=0;layer<3;layer++) {
        oval(head,side*(.227-layer*.009),-.071-layer*.054,-.033-layer*.024,.068,.075,.074,palette.hair);
      }
    }
  } else {
    line(head,[[-.214,.128,.113],[-.158,.211,.173],[0,.244,.189],[.157,.215,.17],[.215,.121,.112]],0xed69b6,.019);
    line(head,[[-.236,-.023,.088],[-.21,-.19,.125],[-.11,-.265,.177],[0,-.287,.194],[.11,-.265,.177],[.21,-.19,.125],[.236,-.023,.088]],0xbb2c82,.027);
  }

  for(const side of [-1,1]) {
    oval(fallbackFeatures,side*.085,.019,.235,.043,.026,.013,0xfff6e7);
    oval(fallbackFeatures,side*.083,.018,.246,.021,.025,.008,0x523425);
    oval(fallbackFeatures,side*.082,.018,.252,.011,.015,.006,0x201d24);
    oval(fallbackFeatures,side*.082-.005,.029,.257,.005,.006,.004,0xffffff);
    line(fallbackFeatures,[[side*.045,.066,.229],[side*.085,.078,.229],[side*.12,.071,.218]],palette.hair,.009);
    oval(fallbackFeatures,side*.139,-.061,.209,.031,.022,.011,0xe3967b);
  }
  oval(fallbackFeatures,0,-.042,.254,.028,.043,.036,palette.skin);
  line(fallbackFeatures,[[-.058,-.103,.232],[-.024,-.124,.24],[.026,-.124,.24],[.059,-.101,.23]],0x8f4c46,.009);

  return {avatar,arms,elbows,feet,head,
    crouch(amount) {
      torso.position.y = .72 - .42*amount;
      torso.rotation.x = .55*amount;
    },
    dispose() {
      disposed = true;
      portrait?.dispose();
      geometries.forEach(geometry=>geometry.dispose());
      materials.forEach(material=>material.dispose());
    }
  };
}
