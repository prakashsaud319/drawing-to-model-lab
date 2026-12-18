// Pure geometry for the multi-floor Drawing-to-Model builder.
// Guided workflow: the user traces each floor's outside corners on their
// uploaded plan and tells us the known overall width; elevations supply
// window counts per facade. Nothing here recognises drawings automatically.

export const FLOOR_NAMES = ['Ground Floor', 'First Floor', 'Second Floor', 'Third Floor', 'Fourth Floor', 'Fifth Floor', 'Sixth Floor'];
export const ELEVATIONS = ['front', 'back', 'left', 'right'];

export function floorName(index) {
  return FLOOR_NAMES[index] || `Floor ${index + 1}`;
}

export function polygonArea(points) {
  return Math.abs(points.reduce((s, a, i) => {
    const b = points[(i + 1) % points.length];
    return s + a[0] * b[1] - b[0] * a[1];
  }, 0)) / 2;
}

function segmentsCross(a, b, c, d) {
  const orient = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  const o1 = orient(a, b, c), o2 = orient(a, b, d), o3 = orient(c, d, a), o4 = orient(c, d, b);
  return o1 !== o2 && o3 !== o4 && o1 !== 0 && o3 !== 0;
}

export function validateTrace(points, label = 'floor') {
  if (!Array.isArray(points) || points.length < 4)
    throw new Error(`${label}: trace at least 4 outside corners on the plan image.`);
  if (points.length > 60) throw new Error(`${label}: too many corners (maximum 60). Undo a few.`);
  if (points.some(p => !Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite)))
    throw new Error(`${label}: a traced corner is invalid. Clear and trace again.`);
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6)
      throw new Error(`${label}: two corners are in the same place. Undo the duplicate.`);
    for (let j = i + 1; j < points.length; j++) {
      if (j === i + 1 || (i === 0 && j === points.length - 1)) continue;
      if (segmentsCross(a, b, points[j], points[(j + 1) % points.length]))
        throw new Error(`${label}: the outline crosses itself. Trace corners in order around the outside.`);
    }
  }
  if (polygonArea(points) < 1e-9) throw new Error(`${label}: traced outline has no area.`);
  return points;
}

// points are in image pixels. knownWidthM is the real left-to-right width of
// the traced outline. Returns footprint in metres, origin at min corner,
// x = east (right on plan), y = south (down on plan, the front side).
export function calibrateFootprint(points, knownWidthM, label = 'floor') {
  validateTrace(points, label);
  if (!Number.isFinite(knownWidthM) || knownWidthM < 1 || knownWidthM > 200)
    throw new Error(`${label}: enter the known overall width in metres (1–200).`);
  const minX = Math.min(...points.map(p => p[0])), minY = Math.min(...points.map(p => p[1]));
  const maxX = Math.max(...points.map(p => p[0])), maxY = Math.max(...points.map(p => p[1]));
  const scale = knownWidthM / (maxX - minX);
  const footprint = points.map(([x, y]) => [(x - minX) * scale, (y - minY) * scale]);
  const width = knownWidthM, depth = (maxY - minY) * scale;
  if (depth < 0.5 || depth > 200)
    throw new Error(`${label}: calibrated depth is ${depth.toFixed(1)} m — check the known width.`);
  return { footprint, width, depth, area: polygonArea(footprint), metresPerPixel: scale };
}

// Which facade an edge faces, from its outward normal. Plan y grows south,
// so an edge whose outward normal points +y faces the front (south).
export function edgeFacade(a, b, centroid) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  let nx = -(b[1] - a[1]), ny = b[0] - a[0];
  if ((mx - centroid[0]) * nx + (my - centroid[1]) * ny < 0) { nx = -nx; ny = -ny; }
  if (Math.abs(ny) >= Math.abs(nx)) return ny > 0 ? 'front' : 'back';
  return nx > 0 ? 'right' : 'left';
}

function centroidOf(points) {
  return [points.reduce((s, p) => s + p[0], 0) / points.length,
          points.reduce((s, p) => s + p[1], 0) / points.length];
}

// Distribute `count` windows across the edges facing one facade, in
// proportion to edge length (largest remainder), evenly spaced per edge.
export function placeWindows(footprint, facade, count, floorIndex, zBase, floorHeight, rows = 1) {
  const centroid = centroidOf(footprint);
  const edges = [];
  for (let i = 0; i < footprint.length; i++) {
    const a = footprint[i], b = footprint[(i + 1) % footprint.length];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length > 1.2 && edgeFacade(a, b, centroid) === facade) edges.push({ a, b, length });
  }
  if (!edges.length || count <= 0) return [];
  const total = edges.reduce((s, e) => s + e.length, 0);
  const quotas = edges.map(e => count * e.length / total);
  const counts = quotas.map(q => Math.floor(q));
  let left = count - counts.reduce((s, c) => s + c, 0);
  quotas.map((q, i) => [q - counts[i], i]).sort((x, y) => y[0] - x[0])
    .forEach(([, i]) => { if (left > 0) { counts[i]++; left--; } });
  const windows = [];
  const rowCount = Math.max(1, Math.min(3, Math.round(rows) || 1));
  edges.forEach((edge, ei) => {
    for (let k = 0; k < counts[ei]; k++) {
      const t = (k + 1) / (counts[ei] + 1);
      const x = edge.a[0] + (edge.b[0] - edge.a[0]) * t;
      const y = edge.a[1] + (edge.b[1] - edge.a[1]) * t;
      for (let r = 0; r < rowCount; r++) {
        const sill = zBase + floorHeight * (0.32 + 0.55 * (rowCount === 1 ? 0 : r / rowCount));
        windows.push({
          kind: 'window', facade, floor: floorIndex, x, y, z: sill,
          width: 1.2, height: Math.min(1.4, floorHeight * 0.42),
          angle: Math.atan2(edge.b[1] - edge.a[1], edge.b[0] - edge.a[0]),
        });
      }
    }
  });
  return windows;
}

export function placeDoor(footprint, zBase) {
  const centroid = centroidOf(footprint);
  let best = null;
  for (let i = 0; i < footprint.length; i++) {
    const a = footprint[i], b = footprint[(i + 1) % footprint.length];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (edgeFacade(a, b, centroid) === 'front' && (!best || length > best.length)) best = { a, b, length };
  }
  if (!best) return null;
  return {
    kind: 'door', facade: 'front', floor: 0,
    x: (best.a[0] + best.b[0]) / 2, y: (best.a[1] + best.b[1]) / 2, z: zBase,
    width: 1.1, height: 2.2,
    angle: Math.atan2(best.b[1] - best.a[1], best.b[0] - best.a[0]),
  };
}

// floors: [{points (px), knownWidthM, heightM, visible}]
// elevations: {front:{windows,rows}, back:{...}, left:{...}, right:{...}}
export function buildScene(floors, elevations = {}) {
  if (!Array.isArray(floors) || !floors.length) throw new Error('Add at least one floor.');
  if (floors.length > 12) throw new Error('Maximum 12 floors.');
  const scene = { floors: [], windows: [], door: null, totalHeight: 0, maxWidth: 0, maxDepth: 0 };
  let z = 0;
  floors.forEach((floor, i) => {
    const label = floorName(i);
    const height = Number(floor.heightM);
    if (!Number.isFinite(height) || height < 2 || height > 8)
      throw new Error(`${label}: floor height must be between 2 and 8 m.`);
    const cal = calibrateFootprint(floor.points, Number(floor.knownWidthM), label);
    const ox = Number(floor.offsetX) || 0, oy = Number(floor.offsetY) || 0;
    if (ox || oy) cal.footprint = cal.footprint.map(([x, y]) => [x + ox, y + oy]);
    const entry = {
      index: i, name: label, footprint: cal.footprint, width: cal.width,
      depth: cal.depth, area: cal.area, height, zBase: z, zTop: z + height,
      visible: floor.visible !== false,
    };
    scene.floors.push(entry);
    scene.maxWidth = Math.max(scene.maxWidth, cal.width);
    scene.maxDepth = Math.max(scene.maxDepth, cal.depth);
    for (const facade of ELEVATIONS) {
      const cfg = elevations[facade] || {};
      const count = Math.max(0, Math.min(30, Math.round(Number(cfg.windows) || 0)));
      scene.windows.push(...placeWindows(cal.footprint, facade, count, i, z, height, cfg.rows));
    }
    if (i === 0) scene.door = placeDoor(cal.footprint, 0);
    z += height;
  });
  scene.totalHeight = z;
  scene.roof = { footprint: scene.floors[scene.floors.length - 1].footprint, z };
  return scene;
}

export function sampleHouse() {
  // Pixel traces on a notional 1000×750 plan sheet, 12 m wide.
  const ground = [[150, 150], [850, 150], [850, 600], [550, 600], [550, 700], [150, 700]];
  const upper = [[150, 150], [850, 150], [850, 600], [150, 600]];
  const top = [[220, 180], [780, 180], [780, 560], [220, 560]];
  return {
    floors: [
      { points: ground, knownWidthM: 12, heightM: 3.2, visible: true },
      { points: upper, knownWidthM: 12, heightM: 3.0, visible: true },
      { points: top, knownWidthM: 9.6, heightM: 3.0, visible: true, offsetX: 1.2, offsetY: 0.6 },
    ],
    elevations: {
      front: { windows: 4, rows: 1 }, back: { windows: 3, rows: 1 },
      left: { windows: 2, rows: 1 }, right: { windows: 3, rows: 1 },
    },
  };
}
