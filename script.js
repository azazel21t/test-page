'use strict';

/* ---------- setup ---------- */
const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

const PALETTES = {
  neon:  ['#6ee7ff', '#b388ff', '#ff8bd1', '#8affc1'],
  ember: ['#ffb347', '#ff6b6b', '#ffd93d', '#ff8fab'],
  ocean: ['#4facfe', '#00f2fe', '#43e97b', '#7bd0ff'],
  mono:  ['#ffffff', '#c9d1e3', '#9aa4b8', '#e8ecf4'],
};

const settings = {
  mode: 'attract',
  count: 220,
  force: 10,
  palette: 'neon',
  trails: true,
  links: true,
};

let W = 0, H = 0, dpr = 1;
const mouse = { x: -9999, y: -9999, down: false };
let particles = [];

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

/* ---------- particles ---------- */
function spawn(n) {
  const colors = PALETTES[settings.palette];
  for (let i = 0; i < n; i++) {
    particles.push({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 1.2,
      vy: (Math.random() - 0.5) * 1.2,
      r: 1 + Math.random() * 2.2,
      c: colors[(Math.random() * colors.length) | 0],
    });
  }
}

function setCount(n) {
  n = Math.round(n);
  if (n > particles.length) spawn(n - particles.length);
  else particles.length = n;
}

function recolor() {
  const colors = PALETTES[settings.palette];
  for (const p of particles) p.c = colors[(Math.random() * colors.length) | 0];
}

spawn(settings.count);

/* ---------- physics ---------- */
function step() {
  const f = settings.force / 10;
  const mx = mouse.x, my = mouse.y;

  for (const p of particles) {
    const dx = mx - p.x;
    const dy = my - p.y;
    const d2 = dx * dx + dy * dy;
    const d = Math.sqrt(d2) || 0.001;

    if (d < 420) {
      if (settings.mode === 'attract') {
        const s = (f * 40) / (d2 + 900);
        p.vx += dx * s;
        p.vy += dy * s;
      } else if (settings.mode === 'repel') {
        const s = -(f * 3000) / (d2 + 400);
        p.vx += dx * s;
        p.vy += dy * s;
      } else if (settings.mode === 'orbit') {
        const s = (f * 25) / (d2 + 900);
        p.vx += -dy * s * 1.6 + dx * s * 0.3;
        p.vy += dx * s * 1.6 + dy * s * 0.3;
      } else if (settings.mode === 'gravity') {
        p.vy += 0.08 * f;
        if (p.y > H - 3) { p.y = H - 3; p.vy *= -0.55; p.vx *= 0.96; }
      }
    }

    // gentle drift + damping
    p.vx *= 0.985;
    p.vy *= 0.985;
    p.vx += (Math.random() - 0.5) * 0.02;
    p.vy += (Math.random() - 0.5) * 0.02;

    p.x += p.vx;
    p.y += p.vy;

    // wrap around edges (skip bottom bounce in gravity mode)
    if (settings.mode !== 'gravity') {
      if (p.x < -10) p.x = W + 10; else if (p.x > W + 10) p.x = -10;
      if (p.y < -10) p.y = H + 10; else if (p.y > H + 10) p.y = -10;
    } else if (p.x < -10) p.x = W + 10; else if (p.x > W + 10) p.x = -10;
  }
}

/* ---------- render ---------- */
function draw() {
  if (settings.trails) {
    ctx.fillStyle = 'rgba(11, 13, 20, 0.18)';
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.clearRect(0, 0, W, H);
  }

  if (settings.links) {
    ctx.lineWidth = 0.5;
    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];
      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 3600) {
          ctx.globalAlpha = 0.12 * (1 - d2 / 3600);
          ctx.strokeStyle = a.c;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  for (const p of particles) {
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/* ---------- burst effect ---------- */
function burst(x, y) {
  const colors = PALETTES[settings.palette];
  for (const p of particles) {
    const dx = p.x - x, dy = p.y - y;
    const d = Math.sqrt(dx * dx + dy * dy) || 1;
    const power = Math.max(0, 1 - d / 380) * 14;
    p.vx += (dx / d) * power * (0.6 + Math.random() * 0.8);
    p.vy += (dy / d) * power * (0.6 + Math.random() * 0.8);
  }
  // quick shockwave ring
  rings.push({ x, y, r: 4, a: 0.8, c: colors[(Math.random() * colors.length) | 0] });
}

const rings = [];

function drawRings() {
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.r += 6;
    r.a -= 0.03;
    if (r.a <= 0) { rings.splice(i, 1); continue; }
    ctx.globalAlpha = r.a;
    ctx.strokeStyle = r.c;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/* ---------- main loop ---------- */
function loop() {
  step();
  draw();
  drawRings();
  requestAnimationFrame(loop);
}
loop();

/* ---------- input ---------- */
window.addEventListener('pointermove', (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});
window.addEventListener('pointerleave', () => {
  mouse.x = -9999;
  mouse.y = -9999;
});
window.addEventListener('pointerdown', (e) => {
  if (e.target.closest('.panel, #panelToggle')) return;
  burst(e.clientX, e.clientY);
});

/* keyboard shortcuts */
window.addEventListener('keydown', (e) => {
  const modes = ['attract', 'repel', 'orbit', 'gravity'];
  const idx = ['1', '2', '3', '4'].indexOf(e.key);
  if (idx >= 0) setMode(modes[idx]);
  if (e.key === 'h') togglePanel();
});

/* ---------- UI wiring ---------- */
const panel = document.getElementById('panel');
const panelToggle = document.getElementById('panelToggle');

function togglePanel() {
  panel.classList.toggle('hidden');
  panelToggle.textContent = panel.classList.contains('hidden') ? '⚙' : '✕';
}
panelToggle.addEventListener('click', togglePanel);

function bindSegment(id, key, after) {
  const el = document.getElementById(id);
  el.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    el.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    settings[key] = btn.dataset[key === 'mode' ? 'mode' : 'pal'];
    if (after) after();
  });
}

function setMode(mode) {
  settings.mode = mode;
  const el = document.getElementById('modes');
  el.querySelectorAll('button').forEach((b) =>
    b.classList.toggle('active', b.dataset.mode === mode)
  );
}

bindSegment('modes', 'mode');
bindSegment('palettes', 'palette', recolor);

const countInput = document.getElementById('count');
const countOut = document.getElementById('countOut');
countInput.addEventListener('input', () => {
  countOut.textContent = countInput.value;
  setCount(+countInput.value);
});

const forceInput = document.getElementById('force');
const forceOut = document.getElementById('forceOut');
forceInput.addEventListener('input', () => {
  forceOut.textContent = (forceInput.value / 10).toFixed(1) + '×';
  settings.force = +forceInput.value;
});

document.getElementById('trails').addEventListener('change', (e) => {
  settings.trails = e.target.checked;
  if (!settings.trails) ctx.clearRect(0, 0, W, H);
});

document.getElementById('links').addEventListener('change', (e) => {
  settings.links = e.target.checked;
});

document.getElementById('reset').addEventListener('click', () => {
  particles = [];
  rings.length = 0;
  setCount(settings.count);
  ctx.clearRect(0, 0, W, H);
});
