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
    weights[i * 4] = 1 - weight;
    weights[i * 4 + 1] = weight;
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
  const arms = [-1, 1].map(side => {
    const arm = new THREE.Bone();
    arm.position.set(side * .19, 1.44, 0);
    root.add(arm);
    return arm;
  });
  const feet = [-1, 1].map(side => {
    const foot = new THREE.Bone();
    foot.position.set(side * .11, .12, 0);
    root.add(foot);
    return foot;
  });
  scene.add(group);
  return { group, root, arms, feet, skeleton: null };
}

export function mountCharacters(scene, selected, onError) {
  const local = createRig(scene);
  const peer = createRig(scene);
  peer.group.visible = false;
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86 });
  let geometry, disposed = false;

  loadModel(selected === 'habiba' ? 'habiba' : 'mohammad').then(buffer => {
    if (disposed) return;
    geometry = decodeCharacter(buffer);
    for (const rig of [local, peer]) {
      const mesh = new THREE.SkinnedMesh(geometry, material);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      for (const arm of rig.arms) arm.rotation.x = 0;
      for (const foot of rig.feet) foot.position.set(foot.position.x, .12, 0);
      mesh.add(rig.root);
      rig.skeleton = new THREE.Skeleton([rig.root, ...rig.arms, ...rig.feet]);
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
    dispose() {
      disposed = true;
      for (const rig of [local, peer]) rig.skeleton?.dispose();
      geometry?.dispose();
      material.dispose();
    }
  };
}
