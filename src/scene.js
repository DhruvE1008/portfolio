import * as THREE from 'three';

/**
 * Hero background: a field of ~14k particles that morphs between shapes
 * (sphere → lattice → torus knot → galaxy). Scroll or click to morph,
 * drag to rotate, move the mouse to push particles around.
 */

const SIDE = 24;                 // lattice side → 24^3 points
const COUNT = SIDE * SIDE * SIDE;

function fibonacciSphere(n, r) {
  const out = new Float32Array(n * 3);
  const phi = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const rad = Math.sqrt(1 - y * y);
    const th = phi * i;
    // small jitter so it doesn't look like a perfect grid
    const jitter = 1 + (Math.random() - 0.5) * 0.06;
    out[i * 3] = Math.cos(th) * rad * r * jitter;
    out[i * 3 + 1] = y * r * jitter;
    out[i * 3 + 2] = Math.sin(th) * rad * r * jitter;
  }
  return out;
}

function lattice(n, size) {
  const out = new Float32Array(n * 3);
  const step = size / (SIDE - 1);
  let i = 0;
  for (let x = 0; x < SIDE; x++)
    for (let y = 0; y < SIDE; y++)
      for (let z = 0; z < SIDE; z++) {
        out[i++] = x * step - size / 2;
        out[i++] = y * step - size / 2;
        out[i++] = z * step - size / 2;
      }
  return out;
}

function torusKnot(n, R, tube, p = 2, q = 3) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    // centre line of the knot
    const cx = (R + Math.cos(q * t)) * Math.cos(p * t);
    const cy = (R + Math.cos(q * t)) * Math.sin(p * t);
    const cz = Math.sin(q * t);
    // tangent for the tube frame
    const dt = 0.001;
    const t2 = t + dt;
    const nx = (R + Math.cos(q * t2)) * Math.cos(p * t2) - cx;
    const ny = (R + Math.cos(q * t2)) * Math.sin(p * t2) - cy;
    const nz = Math.sin(q * t2) - cz;
    const tan = new THREE.Vector3(nx, ny, nz).normalize();
    const up = new THREE.Vector3(0, 0, 1);
    const b = new THREE.Vector3().crossVectors(tan, up).normalize();
    const nrm = new THREE.Vector3().crossVectors(b, tan).normalize();
    const a = Math.random() * Math.PI * 2;
    const rr = tube * Math.sqrt(Math.random());
    out[i * 3] = (cx + (b.x * Math.cos(a) + nrm.x * Math.sin(a)) * rr) * 0.55;
    out[i * 3 + 1] = (cy + (b.y * Math.cos(a) + nrm.y * Math.sin(a)) * rr) * 0.55;
    out[i * 3 + 2] = (cz + (b.z * Math.cos(a) + nrm.z * Math.sin(a)) * rr) * 0.55;
  }
  return out;
}

function galaxy(n, radius, arms = 3) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = Math.pow(Math.random(), 0.6) * radius;
    const arm = i % arms;
    const spin = r * 2.2;
    const angle = (arm / arms) * Math.PI * 2 + spin;
    const spread = (1 - r / radius) * 0.35 + 0.08;
    const rx = (Math.random() - 0.5) * spread * 2;
    const ry = (Math.random() - 0.5) * spread * 0.6;
    const rz = (Math.random() - 0.5) * spread * 2;
    out[i * 3] = Math.cos(angle) * r + rx;
    out[i * 3 + 1] = ry * (1 - r / radius * 0.5);
    out[i * 3 + 2] = Math.sin(angle) * r + rz;
  }
  return out;
}

const vertexShader = /* glsl */ `
  attribute vec3 aPos1;
  attribute vec3 aPos2;
  attribute vec3 aPos3;
  attribute float aRand;

  uniform float uTime;
  uniform float uMorph;
  uniform vec3 uMouse;
  uniform float uMouseStrength;
  uniform float uPixelRatio;
  uniform float uSize;
  uniform float uOpacity;

  varying float vAlpha;
  varying float vMix;
  varying float vRand;

  float ease(float t) { return t * t * (3.0 - 2.0 * t); }

  void main() {
    float m = mod(uMorph, 4.0);
    float idx = floor(m);
    float t = ease(fract(m));

    vec3 a; vec3 b;
    if (idx < 0.5)      { a = position; b = aPos1; }
    else if (idx < 1.5) { a = aPos1;    b = aPos2; }
    else if (idx < 2.5) { a = aPos2;    b = aPos3; }
    else                { a = aPos3;    b = position; }

    // each particle takes its own slightly different route: staggered timing + arc
    float stagger = clamp((t - aRand * 0.25) / 0.75, 0.0, 1.0);
    stagger = ease(stagger);
    vec3 p = mix(a, b, stagger);
    float arc = sin(stagger * 3.14159) * 0.6;
    p += normalize(p + 0.0001) * arc * (0.4 + aRand * 0.6);

    // ambient drift
    p += 0.035 * vec3(
      sin(uTime * 0.7 + aRand * 6.2831),
      cos(uTime * 0.5 + aRand * 3.1),
      sin(uTime * 0.6 + aRand * 9.4)
    );

    vec4 world = modelMatrix * vec4(p, 1.0);

    // mouse repulsion in world space
    vec3 d = world.xyz - uMouse;
    float dist = length(d);
    float push = smoothstep(1.4, 0.0, dist) * uMouseStrength;
    world.xyz += normalize(d + 0.0001) * push * 0.9;

    vec4 mv = viewMatrix * world;
    gl_Position = projectionMatrix * mv;

    float depth = clamp((-mv.z - 2.0) / 8.0, 0.0, 1.0);
    gl_PointSize = uSize * uPixelRatio * (1.0 + aRand * 0.8) * (18.0 / -mv.z);
    vAlpha = (1.0 - depth * 0.65) * uOpacity;
    vMix = clamp(p.y * 0.25 + 0.5, 0.0, 1.0);
    vRand = aRand;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  varying float vAlpha;
  varying float vMix;
  varying float vRand;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float r = length(uv);
    if (r > 0.5) discard;
    float soft = smoothstep(0.5, 0.15, r);
    vec3 col = mix(uColorA, uColorB, vMix);
    col = mix(col, uColorC, step(0.93, vRand));  // a few accent particles
    gl_FragColor = vec4(col, soft * vAlpha * 0.62);
  }
`;

export function initHeroScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 7.5);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(fibonacciSphere(COUNT, 2.1), 3));
  geo.setAttribute('aPos1', new THREE.BufferAttribute(lattice(COUNT, 3.2), 3));
  geo.setAttribute('aPos2', new THREE.BufferAttribute(torusKnot(COUNT, 2.4, 0.55), 3));
  geo.setAttribute('aPos3', new THREE.BufferAttribute(galaxy(COUNT, 3.0), 3));
  const rand = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) rand[i] = Math.random();
  geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));

  const uniforms = {
    uTime: { value: 0 },
    uMorph: { value: 0 },
    uMouse: { value: new THREE.Vector3(999, 999, 0) },
    uMouseStrength: { value: 0 },
    uPixelRatio: { value: renderer.getPixelRatio() },
    uSize: { value: 1.5 },
    uOpacity: { value: 1 },
    uColorA: { value: new THREE.Color('#1c1916') },
    uColorB: { value: new THREE.Color('#7d776d') },
    uColorC: { value: new THREE.Color('#8f1d24') },
  };

  const mat = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, uniforms,
    transparent: true, depthWrite: false, blending: THREE.NormalBlending,
  });

  const points = new THREE.Points(geo, mat);
  const group = new THREE.Group();
  group.add(points);
  scene.add(group);

  // ---------- state ----------
  const state = {
    morphTarget: 0,
    morph: 0,
    clickOffset: 0,
    rotX: 0.25, rotY: 0,
    velX: 0, velY: 0,
    dragging: false,
    dragMoved: false,
    lastX: 0, lastY: 0,
    mouseNdc: new THREE.Vector2(999, 999),
    mouseStrengthTarget: 0,
    groupX: 0,
  };

  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();

  const isInteractive = (el) => el && el.closest && el.closest('a, button, input, textarea, .skills-cloud, .panel, .menu');

  window.addEventListener('pointermove', (e) => {
    state.mouseNdc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    state.mouseStrengthTarget = 1;
    if (state.dragging) {
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      if (Math.abs(dx) + Math.abs(dy) > 3) state.dragMoved = true;
      state.velY = dx * 0.004;
      state.velX = dy * 0.004;
      state.rotY += state.velY;
      state.rotX += state.velX;
      state.lastX = e.clientX; state.lastY = e.clientY;
    }
  }, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || isInteractive(e.target)) return;
    state.dragging = true; state.dragMoved = false;
    state.lastX = e.clientX; state.lastY = e.clientY;
  });

  window.addEventListener('pointerup', (e) => {
    if (!state.dragging) return;
    state.dragging = false;
    const inHero = e.target && e.target.closest && e.target.closest('#hero');
    if (!state.dragMoved && inHero) state.clickOffset += 1;   // click = next shape
  });

  window.addEventListener('pointerleave', () => { state.mouseStrengthTarget = 0; });
  document.addEventListener('mouseleave', () => { state.mouseStrengthTarget = 0; });

  window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    uniforms.uPixelRatio.value = renderer.getPixelRatio();
  });

  // ---------- loop ----------
  const t0 = performance.now();
  let lastFrame = 0;

  function frame() {
    requestAnimationFrame(frame);
    const t = (performance.now() - t0) / 1000;
    const dt = Math.min(t - lastFrame, 0.05);
    lastFrame = t;
    uniforms.uTime.value = t;

    // scroll drives the morph; clicks add on top
    const vh = window.innerHeight;
    const scroll = window.scrollY / vh;
    state.morphTarget = state.clickOffset + scroll * 0.9;
    state.morph += (state.morphTarget - state.morph) * (1 - Math.pow(0.001, dt));
    uniforms.uMorph.value = state.morph;

    // fade + shrink as we leave the hero, so content stays readable
    const leave = THREE.MathUtils.clamp((scroll - 0.3) / 0.6, 0, 1);
    const wide = window.innerWidth > 900;
    const baseOpacity = wide ? 0.9 : 0.5;           // phones: text sits over the cloud
    uniforms.uOpacity.value = baseOpacity * (1 - leave * 0.96);
    const scale = (wide ? 1.05 : 0.75) * (1 - leave * 0.25);
    group.scale.setScalar(scale);

    // wide: cloud sits right of the hero text, then drifts inward as a faint backdrop
    // narrow: cloud floats above the headline
    const targetX = wide ? 0.6 : 0;
    state.groupX += (targetX - state.groupX) * 0.05;
    group.position.x = state.groupX;
    group.position.y = (wide ? 0.1 : 0.6) - scroll * 0.5;

    // rotation with inertia
    if (!state.dragging) {
      state.velY *= 0.94; state.velX *= 0.94;
      state.rotY += state.velY + dt * 0.08;
      state.rotX += state.velX;
      state.rotX += (0.25 - state.rotX) * 0.01;
    }
    group.rotation.set(state.rotX, state.rotY, 0);

    // mouse → world space on the z=0 plane
    raycaster.setFromCamera(state.mouseNdc, camera);
    if (raycaster.ray.intersectPlane(plane, hit)) uniforms.uMouse.value.copy(hit);
    uniforms.uMouseStrength.value += (state.mouseStrengthTarget - uniforms.uMouseStrength.value) * 0.08;

    renderer.render(scene, camera);
  }
  frame();

  return { renderer, scene, camera };
}
