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
    arm.position.set(side * .19, .64, 0);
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
  const local = createRig(scene);
  const peer = createRig(scene);
  peer.group.visible = false;
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  let geometry, disposed = false;
  const girl = selected === 'habiba';
  const width = girl ? 1.1071915 : 1.1725764;
  const face = { value: null };
  const hasFace = { value: 0 };
  const texture = new THREE.TextureLoader().load(new URL(girl ? './habiba-front.webp' : './mohammad-front.webp', import.meta.url).href, image => {
    if (disposed) return;
    image.colorSpace = THREE.SRGBColorSpace;
    image.needsUpdate = true;
    face.value = image;
    hasFace.value = 1;
  }, undefined, () => {});
  const cloth = new THREE.Color(girl ? 0xd834a0 : 0x193987);
  const hair = new THREE.Color(girl ? 0xd834a0 : 0x4b2c21);
  material.onBeforeCompile = shader => {
    shader.uniforms.characterFront = face;
    shader.uniforms.hasCharacterFront = hasFace;
    shader.uniforms.garmentColor = { value: cloth };
    shader.uniforms.headSideColor = { value: hair };
    shader.uniforms.hijabCharacter = { value: girl ? 1 : 0 };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
varying vec3 characterPoint;
varying vec3 characterNormal;
varying vec2 characterUV;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
characterPoint = position;
characterNormal = normal;
characterUV = vec2(position.x / ${width.toFixed(7)} + 0.5, position.y / 1.96);`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 characterPoint;
varying vec3 characterNormal;
varying vec2 characterUV;
uniform sampler2D characterFront;
uniform float hasCharacterFront;
uniform vec3 garmentColor;
uniform vec3 headSideColor;
uniform float hijabCharacter;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 n = normalize(characterNormal);
float shade = 0.82 + 0.18 * max(0.0, dot(n, normalize(vec3(-0.35, 0.75, 0.4))));
float height = characterPoint.y;
float head = smoothstep(1.29, 1.47, height);
float cap = smoothstep(1.74, 1.84, height) * (1.0 - hijabCharacter);
vec3 clothSide = mix(garmentColor, mix(headSideColor, garmentColor, cap), head) * shade;
float extremity = max(1.0 - smoothstep(0.11, 0.19, height),
  smoothstep(0.39, 0.49, abs(characterPoint.x)) * (1.0 - smoothstep(1.08, 1.28, height)));
vec3 base = mix(clothSide, diffuseColor.rgb, extremity * (1.0 - head));
float front = smoothstep(0.13, 0.69, n.z) * smoothstep(0.015, 0.12, characterPoint.z);
if (hasCharacterFront > 0.5) {
  vec3 detail = texture2D(characterFront, characterUV).rgb;
  float fabricDetail = mix(0.38, 1.0, head);
  diffuseColor.rgb = mix(base, detail, front * fabricDetail);
} else {
  diffuseColor.rgb = mix(base, diffuseColor.rgb, front);
}`);
  };
  material.customProgramCacheKey = () => 'character-surface-' + width;

  loadModel(selected === 'habiba' ? 'habiba' : 'mohammad').then(buffer => {
    if (disposed) return;
    geometry = decodeCharacter(buffer);
    for (const rig of [local, peer]) {
      const mesh = new THREE.SkinnedMesh(geometry, material);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      for (const arm of rig.arms) arm.rotation.x = 0;
      for (const foot of rig.feet) foot.position.set(foot.position.x, .12, 0);
      rig.torso.position.y = .80;
      rig.torso.rotation.x = 0;
      mesh.add(rig.root);
      rig.skeleton = new THREE.Skeleton([rig.root, ...rig.arms, ...rig.feet, rig.torso]);
      mesh.bind(rig.skeleton);
      rig.arms[0].rotation.z = .45;
      rig.arms[1].rotation.z = -.45;
      rig.group.add(mesh);
    }
  }).catch(error => {
    if (!disposed) onError(error);
  });

  return {
    avatar: local.group, arms: local.arms, feet: local.feet, peerAvatar: peer.group,
    crouch(amount) {
      local.torso.position.y = .80 - .73 * amount;
      local.torso.rotation.x = .60 * amount;
    },
    dispose() {
      disposed = true;
      texture.dispose();
      for (const rig of [local, peer]) rig.skeleton?.dispose();
      geometry?.dispose();
      material.dispose();
    }
  };
}
