import * as THREE from '../runner/vendor/three.module.min.js';
import {mountCityCharacter} from './character.mjs?v=298';
import {createWorld} from './world.mjs';

const byId = id => document.getElementById(id);
const messages = window.mhPageTextDefaults;
const text = key => window.mhGameTextValues?.['city.html:dynamic:' + key] ?? messages[key];
const viewport = byId('viewport');
const status = byId('status');
const action = byId('action');
const audio = byId('recitation');
const mission = byId('mission');
status.textContent = text('loading');

function initialize() {
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: false});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  renderer.setClearColor(0xc3e6ef);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  viewport.replaceChildren(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc3e6ef, 29, 68);
  const camera = new THREE.PerspectiveCamera(49, 1, .12, 90);
  scene.add(new THREE.HemisphereLight(0xfff4d6, 0x879da6, 2.2));
  const sun = new THREE.DirectionalLight(0xffeed0, 2);
  sun.position.set(-8, 16, 10);
  scene.add(sun);
  const world = createWorld(scene);
  const position = new THREE.Vector3(-9, 0, -2.6);
  const lookTarget = new THREE.Vector3();
  const desiredCamera = new THREE.Vector3();
  const direction = new THREE.Vector2();
  const keys = new Set();
  const stick = new THREE.Vector2();
  const completed = new Set();
  const pins = [...document.querySelectorAll('[data-position]')].map(element => ({
    element, point: new THREE.Vector3(...element.dataset.position.split(',').map(Number))
  }));
  const projected = new THREE.Vector3();
  const missions = [['listen','missionVisit'],['swing','missionPark'],['shop','missionShop']];
  const vehicleKinds = new Set(['car','bike','plane']);
  const seatKinds = new Set(['bench','swing','sleep']);
  let character, facing = 0, viewAngle = 0, elevation = .38;
  let run = false, velocity = 0, jump = 0;
  let mounted = null, animation = null, target = null, hintUntil = 0;
  let time = 0, step = 0, last = 0, lastAction, look = 0;
  const recitation = 'https://download.quranicaudio.com/qdc/siddiq_minshawi/murattal/1.mp3';

  function select(name) {
    if (character) {
      scene.remove(character.avatar);
      character.dispose();
    }
    character = mountCityCharacter(scene, name);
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
    mission.textContent = text(next?.[1] ?? 'missionDone');
  }

  function nearest() {
    if (mounted || jump > .55) return null;
    let winner = null;
    let distance = 2.05;
    for (const item of world.items) {
      if (item.kind === 'door' && item.door.open) continue;
      if (item.kind.startsWith('shelf') && !item.prop.visible) continue;
      const d = Math.hypot(position.x - item.x, position.z - item.z);
      if (d < distance) { distance = d; winner = item; }
    }
    return winner;
  }

  function use() {
    if (mounted) {
      const leaving = mounted;
      mounted = null;
      position.y = 0;
      if (vehicleKinds.has(leaving.kind)) {
        leaving.rig.position.y = 0;
        leaving.x = leaving.rig.position.x;
        leaving.z = leaving.rig.position.z;
        const x = leaving.x + (leaving.kind === 'plane' ? 2.9 : 1.15);
        if (!world.obstructed(x, leaving.z)) position.x = x;
      } else {
        position.set(leaving.x, 0, leaving.z);
      }
      return;
    }
    if (animation || !target) return;
    const item = target;
    const {kind} = item;
    if (kind === 'door') {
      item.door.open = true;
      item.pivot.rotation.y = item.openAngle;
      showHint(item.title);
    } else if (kind === 'listen') {
      if (!audio.paused) {
        audio.pause();
      } else {
        if (!audio.src) audio.src = recitation;
        audio.play().then(() => completed.add('listen'), () => showHint('soundError'));
      }
    } else if (vehicleKinds.has(kind) || seatKinds.has(kind)) {
      mounted = item;
      if (vehicleKinds.has(kind)) {
        facing = item.rig.rotation.y;
        position.set(item.x, 0, item.z);
      }
      if (kind === 'swing') completed.add('swing');
      if (kind === 'plane') showHint('planeHelp');
    } else {
      animation = {item, start:time, duration:kind === 'slide' ? 1.35 : .76};
      facing = Math.atan2(item.x - position.x, item.z - .6 - position.z);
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
  const jumpButton = () => {
    if (mounted?.kind === 'plane') {
      if (mounted.rig.position.y < 1) mounted.rig.position.y = 3.2;
      else mounted.rig.position.y = 0;
    } else if (!mounted && !animation && jump === 0) velocity = 5.8;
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
    if (event.altKey || event.ctrlKey || event.metaKey ||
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
      else if (isExpanded()) game.classList.remove('is-expanded');
      else {
        try {
          if (!game.requestFullscreen) throw new Error('Fullscreen unavailable');
          await game.requestFullscreen();
        } catch {
          game.classList.add('is-expanded');
        }
      }
      update();
    };
    document.addEventListener('fullscreenchange', update);
    addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !isExpanded()) return;
      game.classList.remove('is-expanded');
      update();
    });
    update();
  }

  function bindControls() {
    bindCameraDrag();
    byId('game').addEventListener('contextmenu', event => event.preventDefault());
    for (const button of document.querySelectorAll('[data-character]')) {
      button.onclick = () => {
        if (mounted) use();
        animation = null;
        select(button.dataset.character);
        button.blur();
      };
    }
    const resetStick = bindJoystick();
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
    new ResizeObserver(resize).observe(viewport);
  }

  function move(x, z, flying = false) {
    if (flying ? Math.abs(x) <= 29 : !world.obstructed(x, position.z)) position.x = x;
    if (flying ? Math.abs(z) <= 27 : !world.obstructed(position.x, z)) position.z = z;
  }

  function frame(now) {
    const dt = Math.min((now - (last || now)) / 1000, .033);
    last = now;
    time += dt;
    const pressed = new Set([...keys].map(key => directions[key]));
    direction.set(stick.x + Number(pressed.has('right')) - Number(pressed.has('left')),
      stick.y + Number(pressed.has('down')) - Number(pressed.has('up')));
    if (direction.lengthSq() > 1) direction.normalize();
    const fast = run || keys.has('Shift');
    const driving = mounted && vehicleKinds.has(mounted.kind);
    const moving = direction.lengthSq() > 0 && (!mounted || driving) && !animation;
    const flying = driving && mounted.kind === 'plane' && mounted.rig.position.y > 1;
    if (moving) {
      const dx = direction.x * Math.cos(viewAngle) + direction.y * Math.sin(viewAngle);
      const dz = direction.y * Math.cos(viewAngle) - direction.x * Math.sin(viewAngle);
      const speed = driving ? (flying ? 9 : 5.6) : fast ? 5.4 : 3.1;
      move(position.x + dx*speed*dt, position.z + dz*speed*dt, flying);
      facing = Math.atan2(dx,dz);
      step += dt * (fast ? 13 : 8) * direction.length();
    }
    if (velocity || jump) {
      jump = Math.max(0, jump + velocity*dt);
      velocity -= 17 * dt;
      if (!jump && velocity < 0) velocity = 0;
    }
    let posture = 0;
    const avatar = character.avatar;
    avatar.rotation.set(0, facing, 0);
    avatar.scale.setScalar(1);
    avatar.position.set(position.x, jump, position.z);
    for (let i=0;i<2;i++) {
      const swing = moving && !driving ? Math.sin(step + i*Math.PI) : 0;
      character.arms[i].rotation.x = swing * .58;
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
      if (driving) {
        mounted.rig.position.x = position.x;
        mounted.rig.position.z = position.z;
        mounted.rig.rotation.y = facing;
        avatar.position.y = mounted.rig.position.y + (mounted.kind === 'bike' ? .57 : .62);
        avatar.position.z -= mounted.kind === 'bike' ? .08 : .22;
        avatar.scale.setScalar(.66);
      } else if (mounted.kind === 'swing') {
        mounted.rig.rotation.x = Math.sin(time*2.8)*.26;
        avatar.position.copy(mounted.rig.localToWorld(new THREE.Vector3(0,-2.02,.10)));
        avatar.position.y -= .38;
        avatar.rotation.y = 0;
      } else {
        avatar.position.set(mounted.seatX, .25, mounted.seatZ);
        avatar.rotation.y = 0;
        if (mounted.kind === 'sleep') {
          posture = 0;
          avatar.rotation.x = -Math.PI/2;
          avatar.position.set(mounted.seatX,.63,mounted.seatZ+.75);
        }
      }
    }
    if (animation) {
      const {item, start, duration} = animation;
      const phase = Math.min(1,(time-start)/duration);
      const reach = Math.sin(phase*Math.PI);
      if (item.kind === 'slide') {
        avatar.position.set(item.x, Math.max(0,1.8*(1-phase)), item.z+phase*3.1);
        posture = .35;
        avatar.rotation.y = 0;
      } else {
        posture = item.kind === 'shelfLow' ? reach*.65 : 0;
        const feeding = item.kind === 'eat' || item.kind === 'drink';
        character.arms[1].rotation.x = -reach*(item.kind === 'shelfHigh' ? 2.25 : 1.45);
        character.elbows[1].rotation.x = -.12 - reach*(feeding ? 1.24 : .25);
      }
      if (phase >= 1) {
        if (item.kind === 'slide') position.set(item.x,0,item.z+3.1);
        if (item.kind.startsWith('shelf')) {
          item.prop.visible = false;
          completed.add('shop');
          showHint('take');
        }
        animation = null;
      }
    }
    look *= Math.exp(-dt * 1.4);
    character.head.rotation.y = look;
    character.crouch(posture);
    target = nearest();
    world.marker.visible = Boolean(target);
    if (target) world.marker.position.set(target.x,.10,target.z);
    const label = mounted ? (vehicleKinds.has(mounted.kind) ? 'leave' : 'stand') :
      target?.kind === 'listen' && !audio.paused ? 'stopAudio' : target?.kind ?? 'action';
    const labelText = text(label);
    if (lastAction !== labelText || action.textContent !== labelText) {
      action.textContent = labelText;
      lastAction = labelText;
    }
    action.disabled = Boolean(animation) || (!target && !mounted);
    if (now > hintUntil) status.textContent = '';
    updateMission();
    const orbitRadius = flying ? 8.5 : 7.8;
    const orbitDepth = Math.cos(elevation) * orbitRadius;
    lookTarget.set(position.x, flying ? mounted.rig.position.y + .6 : 1, position.z);
    desiredCamera.set(lookTarget.x + Math.sin(viewAngle)*orbitDepth,
      lookTarget.y + Math.sin(elevation)*orbitRadius, lookTarget.z + Math.cos(viewAngle)*orbitDepth);
    camera.position.lerp(desiredCamera, 1 - Math.exp(-dt*7));
    camera.lookAt(lookTarget);
    renderer.render(scene,camera);
    for (const pin of pins) {
      projected.copy(pin.point).project(camera);
      const insideHouse = position.x > -15 && position.x < -3 && position.z < -5.65 && position.z > -15.6;
      const visible = (!pin.element.hasAttribute('data-interior') || insideHouse) && projected.z < 1 && Math.abs(projected.x) < .91 &&
        Math.abs(projected.y) < .9 && pin.point.distanceTo(camera.position) < 35;
      pin.element.hidden = !visible;
      if (visible) {
        pin.element.style.left = (projected.x + 1) * 50 + '%';
        pin.element.style.top = (1 - projected.y) * 50 + '%';
      }
    }
    requestAnimationFrame(frame);
  }

  select('mohammad');
  bindControls();
  resize();
  camera.position.set(position.x,3.9,position.z+7.25);
  requestAnimationFrame(frame);
}

try {
  initialize();
} catch (error) {
  console.error(error);
  status.textContent = text('failed');
}
