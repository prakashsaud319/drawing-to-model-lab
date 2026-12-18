import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildScene, calibrateFootprint, sampleHouse, floorName, placeWindows } from './builder-core.js';

const rect = [[0, 0], [1000, 0], [1000, 750], [0, 750]];

test('known width calibrates footprint scale and depth', () => {
  const cal = calibrateFootprint(rect, 12);
  assert.equal(cal.width, 12);
  assert.equal(cal.depth, 9);
  assert.equal(cal.area, 108);
});

test('floors stack with cumulative heights and names', () => {
  const scene = buildScene([
    { points: rect, knownWidthM: 12, heightM: 3.2 },
    { points: rect, knownWidthM: 12, heightM: 3.0 },
    { points: rect, knownWidthM: 10, heightM: 3.0 },
    { points: rect, knownWidthM: 10, heightM: 2.8 },
  ], {});
  assert.deepEqual(scene.floors.map(f => f.name),
    ['Ground Floor', 'First Floor', 'Second Floor', 'Third Floor']);
  assert.deepEqual(scene.floors.map(f => f.zBase), [0, 3.2, 6.2, 9.2]);
  assert.equal(scene.totalHeight, 12);
  assert.equal(scene.roof.z, 12);
});

test('elevation window counts are placed per facade per floor', () => {
  const scene = buildScene([
    { points: rect, knownWidthM: 12, heightM: 3.2 },
    { points: rect, knownWidthM: 12, heightM: 3.0 },
  ], { front: { windows: 4, rows: 1 }, back: { windows: 3, rows: 1 }, left: { windows: 2, rows: 2 }, right: { windows: 0, rows: 1 } });
  const by = facade => scene.windows.filter(w => w.facade === facade).length;
  assert.equal(by('front'), 8);
  assert.equal(by('back'), 6);
  assert.equal(by('left'), 8); // 2 across × 2 rows × 2 floors
  assert.equal(by('right'), 0);
  assert.ok(scene.windows.every(w => w.z >= scene.floors[w.floor].zBase && w.z < scene.floors[w.floor].zTop));
});

test('windows land on the correct facade edges', () => {
  const cal = calibrateFootprint(rect, 12);
  const front = placeWindows(cal.footprint, 'front', 3, 0, 0, 3.2, 1);
  assert.ok(front.every(w => Math.abs(w.y - 9) < 1e-9)); // south edge
  const left = placeWindows(cal.footprint, 'left', 2, 0, 0, 3.2, 1);
  assert.ok(left.every(w => Math.abs(w.x) < 1e-9)); // west edge
});

test('door is centred on the ground-floor front', () => {
  const scene = buildScene([{ points: rect, knownWidthM: 12, heightM: 3.2 }], {});
  assert.equal(scene.door.facade, 'front');
  assert.equal(scene.door.x, 6);
  assert.equal(scene.door.y, 9);
});

test('sample house builds instantly with three floors', () => {
  const sample = sampleHouse();
  const scene = buildScene(sample.floors, sample.elevations);
  assert.equal(scene.floors.length, 3);
  assert.equal(scene.totalHeight, 9.2);
  assert.ok(scene.windows.length > 20);
  assert.ok(scene.door);
});

test('invalid traces and inputs are rejected with guidance', () => {
  assert.throws(() => buildScene([{ points: [[0, 0], [10, 0]], knownWidthM: 12, heightM: 3 }], {}), /at least 4/);
  assert.throws(() => buildScene([{ points: rect, knownWidthM: 0, heightM: 3 }], {}), /known overall width/);
  assert.throws(() => buildScene([{ points: rect, knownWidthM: 12, heightM: 9 }], {}), /floor height/);
  const bowtie = [[0, 0], [100, 100], [100, 0], [0, 100]];
  assert.throws(() => buildScene([{ points: bowtie, knownWidthM: 12, heightM: 3 }], {}), /crosses itself/);
  assert.throws(() => buildScene([], {}), /at least one floor/);
});

test('floor names continue past third floor', () => {
  assert.equal(floorName(3), 'Third Floor');
  assert.equal(floorName(9), 'Floor 10');
});
