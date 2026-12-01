import * as THREE from 'three';
import { CSS3DRenderer, CSS3DSprite } from 'three/addons/renderers/CSS3DRenderer.js';

/** A draggable 3D sphere of skill tags rendered with CSS3DRenderer. */
export function initSkillsCloud(container) {
  const TAGS = [
    'Java', 'Python', 'TypeScript', 'JavaScript', 'C#', 'C', 'SQL',
    'React', 'Next.js', 'Tailwind', 'Storybook', 'Three.js',
    '.NET 9', 'EF Core', 'Prisma', 'PostgreSQL', 'MongoDB', 'Supabase',
    'REST APIs', 'WebSockets', 'SignalR', 'LLM Agents', 'Prompt Eng.',
    'Git', 'Docker', 'Linux', 'Vercel', 'Render', 'fly.io', 'Agile', 'AWS'
  ];
  const HOT = new Set(['React', 'TypeScript', 'Java', '.NET 9', 'LLM Agents', 'Next.js', 'PostgreSQL']);

  const w = container.clientWidth, h = container.clientHeight;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, w / h, 1, 5000);
  camera.position.z = 1000;

  const renderer = new CSS3DRenderer();
  renderer.setSize(w, h);
  Object.assign(renderer.domElement.style, { position: 'absolute', inset: '0' });
  container.appendChild(renderer.domElement);

  const group = new THREE.Group();
  scene.add(group);

  const R = Math.min(w * 0.42, h * 0.78);
  const n = TAGS.length;
  const phi = Math.PI * (3 - Math.sqrt(5));
  const sprites = [];
  TAGS.forEach((label, i) => {
    const el = document.createElement('div');
    el.className = 'tag' + (HOT.has(label) ? ' hot' : '');
    el.textContent = label;
    const obj = new CSS3DSprite(el);
    const y = 1 - (i / (n - 1)) * 2;
    const rad = Math.sqrt(1 - y * y);
    const th = phi * i;
    obj.position.set(Math.cos(th) * rad * R, y * R, Math.sin(th) * rad * R);
    group.add(obj);
    sprites.push(obj);
  });

  const state = { rx: 0.1, ry: 0, vx: 0, vy: 0.004, dragging: false, lx: 0, ly: 0 };

  container.addEventListener('pointerdown', (e) => {
    state.dragging = true; state.lx = e.clientX; state.ly = e.clientY;
    container.setPointerCapture(e.pointerId);
  });
  container.addEventListener('pointermove', (e) => {
    if (!state.dragging) return;
    state.vy = (e.clientX - state.lx) * 0.005;
    state.vx = (e.clientY - state.ly) * 0.005;
    state.lx = e.clientX; state.ly = e.clientY;
  });
  const stop = () => { state.dragging = false; };
  container.addEventListener('pointerup', stop);
  container.addEventListener('pointercancel', stop);

  const ro = new ResizeObserver(() => {
    const w2 = container.clientWidth, h2 = container.clientHeight;
    renderer.setSize(w2, h2);
    camera.aspect = w2 / h2; camera.updateProjectionMatrix();
  });
  ro.observe(container);

  const tmp = new THREE.Vector3();
  let visible = false;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.05 });
  io.observe(container);

  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    if (!state.dragging) {
      state.vx *= 0.95; state.vy *= 0.95;
      if (Math.abs(state.vy) < 0.003) state.vy = 0.003;
    }
    state.rx += state.vx; state.ry += state.vy;
    state.rx = THREE.MathUtils.clamp(state.rx, -0.9, 0.9);
    group.rotation.set(state.rx, state.ry, 0);
    group.updateMatrixWorld();

    for (const s of sprites) {
      tmp.setFromMatrixPosition(s.matrixWorld);
      const depth = (tmp.z / R + 1) / 2;         // 0 (back) .. 1 (front)
      s.element.style.opacity = (0.18 + depth * 0.82).toFixed(2);
      s.element.style.filter = `blur(${((1 - depth) * 1.6).toFixed(1)}px)`;
      s.scale.setScalar(0.7 + depth * 0.5);
    }
    renderer.render(scene, camera);
  }
  frame();
}
