import { buildScene, sampleHouse, floorName, ELEVATIONS } from './builder-core.js';

const $ = id => document.getElementById(id);
const floorsEl = $('floors'), elevationsEl = $('elevations'), statusEl = $('builder-status');
const canvas = $('builder-canvas'), ctx = canvas.getContext('2d');

// State: points are normalised 0..1 over the plan image (×1000 → "pixels").
let floors = [];
let elevations = { front: { windows: 4, rows: 1 }, back: { windows: 3, rows: 1 }, left: { windows: 2, rows: 1 }, right: { windows: 3, rows: 1 } };
let scene = null;
const view = { yaw: -0.65, pitch: 0.62, zoom: 1 };

function newFloor() { return { img: null, imgName: '', points: [], knownWidthM: 12, heightM: 3.1, visible: true }; }

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('error', isError);
}

/* ---------- floor cards ---------- */
function renderFloors() {
  floorsEl.innerHTML = '';
  floors.forEach((floor, i) => {
    const card = document.createElement('article');
    card.className = 'floor-card';
    card.innerHTML = `
      <div class="floor-head"><h3>${floorName(i)}<span class="badge">${i === 0 ? 'START HERE' : 'STACKS ON TOP'}</span></h3>
      ${floors.length > 1 ? '<button class="remove-floor" type="button">Remove floor</button>' : ''}</div>
      <div class="floor-grid">
        <canvas class="trace-canvas" width="900" height="620" aria-label="Trace outside corners of ${floorName(i)} plan"></canvas>
        <div class="floor-fields">
          <label>${floorName(i)} plan image (PNG / JPG / WebP)
            <input type="file" accept="image/png,image/jpeg,image/webp" class="plan-file"></label>
          <label>Known overall width — leftmost to rightmost corner (metres)
            <input type="number" class="known-width" min="1" max="200" step="0.1" value="${floor.knownWidthM}"></label>
          <label>Floor height (metres)
            <input type="number" class="floor-height" min="2" max="8" step="0.1" value="${floor.heightM}"></label>
          <div class="trace-actions">
            <button type="button" class="undo">Undo corner</button>
            <button type="button" class="clear">Clear trace</button>
            <button type="button" class="rect">Use rectangle</button>
          </div>
          <p class="floor-status"></p>
        </div>
      </div>`;
    floorsEl.appendChild(card);
    const trace = card.querySelector('.trace-canvas');
    const floorStatus = card.querySelector('.floor-status');
    const draw = () => drawTrace(trace, floor, floorStatus);
    card.querySelector('.plan-file').addEventListener('change', e => loadImage(e.target.files[0], img => {
      floor.img = img; floor.imgName = e.target.files[0].name; floor.points = []; draw();
      setStatus(`${floorName(i)} plan loaded. Click its outside corners in order, starting anywhere.`);
    }));
    card.querySelector('.known-width').addEventListener('input', e => { floor.knownWidthM = Number(e.target.value); draw(); });
    card.querySelector('.floor-height').addEventListener('input', e => { floor.heightM = Number(e.target.value); });
    card.querySelector('.undo').addEventListener('click', () => { floor.points.pop(); draw(); });
    card.querySelector('.clear').addEventListener('click', () => { floor.points = []; draw(); });
    card.querySelector('.rect').addEventListener('click', () => {
      floor.points = [[0.15, 0.18], [0.85, 0.18], [0.85, 0.82], [0.15, 0.82]]; draw();
    });
    const remove = card.querySelector('.remove-floor');
    if (remove) remove.addEventListener('click', () => { floors.splice(i, 1); renderFloors(); });
    trace.addEventListener('click', e => {
      const rect = trace.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width, py = (e.clientY - rect.top) / rect.height;
      const box = imageBox(trace, floor);
      const nx = (px * trace.width - box.x) / box.w, ny = (py * trace.height - box.y) / box.h;
      if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
      floor.points.push([nx, ny]); draw();
    });
    draw();
  });
}

function imageBox(trace, floor) {
  if (!floor.img) return { x: 40, y: 40, w: trace.width - 80, h: trace.height - 80 };
  const scale = Math.min(trace.width / floor.img.naturalWidth, trace.height / floor.img.naturalHeight);
  const w = floor.img.naturalWidth * scale, h = floor.img.naturalHeight * scale;
  return { x: (trace.width - w) / 2, y: (trace.height - h) / 2, w, h };
}

function drawTrace(trace, floor, floorStatus) {
  const c = trace.getContext('2d'), box = imageBox(trace, floor);
  c.clearRect(0, 0, trace.width, trace.height);
  c.fillStyle = '#e8edf0'; c.fillRect(0, 0, trace.width, trace.height);
  if (floor.img) c.drawImage(floor.img, box.x, box.y, box.w, box.h);
  else {
    c.strokeStyle = '#c3ced6'; c.lineWidth = 1;
    for (let x = box.x; x <= box.x + box.w; x += 41) { c.beginPath(); c.moveTo(x, box.y); c.lineTo(x, box.y + box.h); c.stroke(); }
    for (let y = box.y; y <= box.y + box.h; y += 41) { c.beginPath(); c.moveTo(box.x, y); c.lineTo(box.x + box.w, y); c.stroke(); }
    c.fillStyle = '#5a7186'; c.font = '600 25px system-ui'; c.textAlign = 'center';
    c.fillText('Upload this floor’s plan, then click its outside corners', trace.width / 2, 62);
    c.font = '21px system-ui'; c.fillText('No plan handy? “Use rectangle” gives a quick footprint.', trace.width / 2, 94);
  }
  const pts = floor.points.map(([x, y]) => [box.x + x * box.w, box.y + y * box.h]);
  if (pts.length) {
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    if (pts.length > 2) c.closePath();
    c.fillStyle = 'rgba(94,234,212,.28)'; c.fill();
    c.strokeStyle = '#0b7c6c'; c.lineWidth = 4; c.stroke();
    pts.forEach(([x, y], i) => {
      c.beginPath(); c.arc(x, y, 11, 0, Math.PI * 2); c.fillStyle = '#0b2b28'; c.fill();
      c.fillStyle = '#5eead4'; c.font = 'bold 15px system-ui'; c.textAlign = 'center'; c.fillText(String(i + 1), x, y + 5);
    });
  }
  const n = floor.points.length;
  floorStatus.textContent = n === 0 ? 'No corners yet — click around the outside wall line, in order.'
    : n < 4 ? `${n} corner${n > 1 ? 's' : ''} traced — keep going around the outside (at least 4).`
    : `${n} corners traced · known width ${floor.knownWidthM || '—'} m · ready to generate.`;
}

function loadImage(file, done) {
  if (!file) return;
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { setStatus('Please choose a PNG, JPG or WebP image. Convert PDF/DWG pages to an image first.', true); return; }
  if (file.size > 15 * 1024 * 1024) { setStatus('That image is over 15 MB. Please use a smaller export.', true); return; }
  const img = new Image();
  img.onload = () => done(img);
  img.onerror = () => setStatus('That image could not be read. Try a PNG or JPG export.', true);
  img.src = URL.createObjectURL(file);
}

/* ---------- elevation cards ---------- */
function renderElevations() {
  elevationsEl.innerHTML = '';
  for (const side of ELEVATIONS) {
    const cfg = elevations[side];
    const card = document.createElement('article');
    card.className = 'elevation-card';
    card.innerHTML = `
      <h3>${side} elevation</h3>
      <div class="elevation-preview">No ${side} elevation uploaded yet<br>(optional reference)</div>
      <label>${side[0].toUpperCase() + side.slice(1)} elevation image
        <input type="file" accept="image/png,image/jpeg,image/webp"></label>
      <label>Windows across (per floor, from this elevation)
        <input type="number" class="win-count" min="0" max="30" step="1" value="${cfg.windows}"></label>
      <label>Window rows
        <input type="number" class="win-rows" min="1" max="3" step="1" value="${cfg.rows}"></label>`;
    elevationsEl.appendChild(card);
    card.querySelector('input[type=file]').addEventListener('change', e => loadImage(e.target.files[0], img => {
      const preview = card.querySelector('.elevation-preview');
      const el = document.createElement('img');
      el.className = 'elevation-preview'; el.src = img.src; el.alt = `${side} elevation reference`;
      preview.replaceWith(el);
      setStatus(`${side[0].toUpperCase() + side.slice(1)} elevation loaded — now set its window count from the drawing.`);
    }));
    card.querySelector('.win-count').addEventListener('input', e => { cfg.windows = Number(e.target.value); });
    card.querySelector('.win-rows').addEventListener('input', e => { cfg.rows = Number(e.target.value); });
  }
}

/* ---------- 3D rendering (canvas painter) ---------- */
function project([x, y, z], centre, scale) {
  const dx = x - centre[0], dy = y - centre[1];
  const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw);
  const rx = dx * cy - dy * sy, ry = dx * sy + dy * cy;
  const cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
  return { x: rx * scale, y: (ry * sp - (z - centre[2]) * cp) * scale, depth: ry * cp + (z - centre[2]) * sp };
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, (n >> 16) * f), g = Math.min(255, ((n >> 8) & 255) * f), b = Math.min(255, (n & 255) * f);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function render() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  canvas.width = w * dpr; canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const grad = ctx.createRadialGradient(w / 2, h * 0.42, 60, w / 2, h * 0.5, Math.max(w, h) * 0.75);
  grad.addColorStop(0, '#1d3345'); grad.addColorStop(1, '#0e1924');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  if (!scene) {
    ctx.fillStyle = '#9db2c4'; ctx.font = '16px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('Generate a model, or press “Sample house”.', w / 2, h / 2);
    return;
  }
  const centre = [scene.maxWidth / 2, scene.maxDepth / 2, scene.totalHeight / 2];
  const scale = Math.min(w, h * 1.25) / (Math.max(scene.maxWidth, scene.maxDepth) * 1.55 + scene.totalHeight * 0.7) * view.zoom;
  const faces = [];
  const push = (pts, fill, stroke = 'rgba(10,20,28,.35)') => {
    const projected = pts.map(p => project(p, centre, scale));
    faces.push({ projected, depth: projected.reduce((s, p) => s + p.depth, 0) / projected.length, fill, stroke });
  };
  // ground
  const g = Math.max(scene.maxWidth, scene.maxDepth) * 0.85;
  push([[centre[0] - g, centre[1] - g, 0], [centre[0] + g, centre[1] - g, 0], [centre[0] + g, centre[1] + g, 0], [centre[0] - g, centre[1] + g, 0]], '#16262f', 'rgba(94,234,212,.18)');
  const wallTones = { front: 1.0, right: 0.82, back: 0.66, left: 0.9 };
  for (const floor of scene.floors) {
    if (!floor.visible) continue;
    const fp = floor.footprint;
    const cx = fp.reduce((s, p) => s + p[0], 0) / fp.length, cyv = fp.reduce((s, p) => s + p[1], 0) / fp.length;
    // slab top
    push(fp.map(([x, y]) => [x, y, floor.zBase + 0.02]), '#3d5568');
    for (let i = 0; i < fp.length; i++) {
      const a = fp[i], b = fp[(i + 1) % fp.length];
      let nx = -(b[1] - a[1]), ny = b[0] - a[0];
      const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
      if (((a[0] + b[0]) / 2 - cx) * nx + ((a[1] + b[1]) / 2 - cyv) * ny < 0) { nx = -nx; ny = -ny; }
      const facade = Math.abs(ny) >= Math.abs(nx) ? (ny > 0 ? 'front' : 'back') : (nx > 0 ? 'right' : 'left');
      push([[a[0], a[1], floor.zBase], [b[0], b[1], floor.zBase], [b[0], b[1], floor.zTop], [a[0], a[1], floor.zTop]],
        shade('#e8dfd2', wallTones[facade]));
      // slab band at top of each floor
      push([[a[0], a[1], floor.zTop - 0.18], [b[0], b[1], floor.zTop - 0.18], [b[0], b[1], floor.zTop], [a[0], a[1], floor.zTop]],
        shade('#8fa6b8', wallTones[facade]));
    }
  }
  // roof on top floor footprint
  const top = scene.floors[scene.floors.length - 1];
  if (top.visible) push(scene.roof.footprint.map(([x, y]) => [x, y, scene.roof.z + 0.04]), '#b5654d');
  // windows + door, nudged outward
  const openings = [...scene.windows, ...(scene.door ? [scene.door] : [])];
  for (const o of openings) {
    const floor = scene.floors[o.floor];
    if (!floor || !floor.visible) continue;
    const fp = floor.footprint;
    const cx = fp.reduce((s, p) => s + p[0], 0) / fp.length, cyv = fp.reduce((s, p) => s + p[1], 0) / fp.length;
    let nx = -Math.sin(o.angle), ny = Math.cos(o.angle);
    if ((o.x - cx) * nx + (o.y - cyv) * ny < 0) { nx = -nx; ny = -ny; }
    const dx = Math.cos(o.angle) * o.width / 2, dy = Math.sin(o.angle) * o.width / 2;
    const ox = nx * 0.03, oy = ny * 0.03;
    push([[o.x - dx + ox, o.y - dy + oy, o.z], [o.x + dx + ox, o.y + dy + oy, o.z],
          [o.x + dx + ox, o.y + dy + oy, o.z + o.height], [o.x - dx + ox, o.y - dy + oy, o.z + o.height]],
      o.kind === 'door' ? '#6b4632' : '#274b63', 'rgba(230,245,255,.65)');
  }
  faces.sort((a, b) => a.depth - b.depth);
  ctx.save(); ctx.translate(w / 2, h / 2 + 10);
  for (const face of faces) {
    ctx.beginPath();
    face.projected.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.closePath(); ctx.fillStyle = face.fill; ctx.fill();
    ctx.strokeStyle = face.stroke; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.restore();
}

/* ---------- generate / sample / toggles ---------- */
function showScene(next, message) {
  scene = next;
  const toggles = $('floor-toggles');
  toggles.innerHTML = '';
  scene.floors.forEach(floor => {
    const label = document.createElement('label');
    label.innerHTML = `<input type="checkbox" ${floor.visible ? 'checked' : ''}> ${floor.name}`;
    label.querySelector('input').addEventListener('change', e => { floor.visible = e.target.checked; render(); });
    toggles.appendChild(label);
  });
  $('scene-summary').innerHTML =
    `<div class="stat"><b>${scene.floors.length}</b>floors stacked</div>` +
    `<div class="stat"><b>${scene.totalHeight.toFixed(1)} m</b>total height</div>` +
    scene.floors.map(f => `<div class="stat"><b>${f.area.toFixed(0)} m²</b>${f.name} · ${f.width.toFixed(1)} × ${f.depth.toFixed(1)} m</div>`).join('') +
    `<div class="stat"><b>${scene.windows.length}</b>windows placed</div>`;
  setStatus(message);
  render();
}

function generate() {
  try {
    const input = floors.map(f => ({
      points: f.points.map(([x, y]) => [x * 1000, y * 1000]),
      knownWidthM: f.knownWidthM, heightM: f.heightM, visible: f.visible,
    }));
    showScene(buildScene(input, elevations),
      `Model generated — ${floors.length} floor${floors.length > 1 ? 's' : ''} stacked. Drag to orbit, scroll to zoom, toggle floors below. Compare sizes with your drawings.`);
    canvas.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch (err) {
    setStatus(err.message, true);
  }
}

function loadSample() {
  const sample = sampleHouse();
  floors = sample.floors.map(f => ({
    img: null, imgName: 'sample',
    points: f.points.map(([x, y]) => [x / 1000, y / 1000]),
    knownWidthM: f.knownWidthM, heightM: f.heightM, visible: true,
    offsetX: f.offsetX || 0, offsetY: f.offsetY || 0,
  }));
  elevations = JSON.parse(JSON.stringify(sample.elevations));
  renderFloors(); renderElevations();
  try {
    const input = floors.map(f => ({
      points: f.points.map(([x, y]) => [x * 1000, y * 1000]),
      knownWidthM: f.knownWidthM, heightM: f.heightM, visible: true, offsetX: f.offsetX, offsetY: f.offsetY,
    }));
    showScene(buildScene(input, elevations),
      'Sample house loaded — 3 floors stacked instantly. Now replace each plan with your own drawings, re-trace, and Generate.');
  } catch (err) { setStatus(err.message, true); }
}

$('add-floor').addEventListener('click', () => {
  if (floors.length >= 12) { setStatus('Maximum 12 floors.', true); return; }
  floors.push(newFloor()); renderFloors();
  floorsEl.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'center' });
});
$('generate').addEventListener('click', generate);
$('sample').addEventListener('click', loadSample);
$('sample-top').addEventListener('click', () => { loadSample(); canvas.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
$('zoom-in').addEventListener('click', () => { view.zoom = Math.min(3, view.zoom * 1.2); render(); });
$('zoom-out').addEventListener('click', () => { view.zoom = Math.max(0.35, view.zoom / 1.2); render(); });
$('reset-view').addEventListener('click', () => { view.yaw = -0.65; view.pitch = 0.62; view.zoom = 1; render(); });

let dragging = null, pinch = 0;
canvas.addEventListener('pointerdown', e => { dragging = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (!dragging) return;
  view.yaw += (e.clientX - dragging.x) * 0.008;
  view.pitch = Math.max(0.12, Math.min(1.35, view.pitch + (e.clientY - dragging.y) * 0.006));
  dragging = { x: e.clientX, y: e.clientY }; render();
});
canvas.addEventListener('pointerup', () => { dragging = null; });
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  view.zoom = Math.max(0.35, Math.min(3, view.zoom * (e.deltaY < 0 ? 1.1 : 0.9))); render();
}, { passive: false });
canvas.addEventListener('touchmove', e => {
  if (e.touches.length === 2) {
    const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    if (pinch) { view.zoom = Math.max(0.35, Math.min(3, view.zoom * d / pinch)); render(); }
    pinch = d;
  }
}, { passive: true });
canvas.addEventListener('touchend', () => { pinch = 0; });
window.addEventListener('resize', render);

// Start with three empty floors ready (ground/first/second) and the sample
// model visible so people see the result instantly.
floors = [newFloor(), newFloor(), newFloor()];
renderFloors(); renderElevations();
loadSample();
