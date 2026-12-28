/**
 * The points behind the home page. Every point has a place in each shape, so
 * the same set can rearrange from one skill to the next as you scroll.
 */
export const COLUMNS = 220;
export const ROWS = 84;
export const POINTS = COLUMNS * ROWS;

type Vec3 = [number, number, number];

/** Small seeded generator, so the scene is the same on every visit */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const ridge = (x: number, z: number) =>
  Math.sin(x * 1.7 + z * 0.9) * 0.5 +
  Math.sin(x * 3.1 - z * 1.7) * 0.25 +
  Math.sin(x * 6.3 + z * 3.9) * 0.1 +
  Math.sin(x * 11 - z * 7.3) * 0.04;

/** A valley at night: low in the middle, ridges on both sides */
export const terrain = (index: number): Vec3 => {
  const x = ((index % COLUMNS) / (COLUMNS - 1) - 0.5) * 11;
  const z = (Math.floor(index / COLUMNS) / (ROWS - 1)) * 7 - 1.7;
  const side = Math.max(0, Math.abs(x + Math.sin(z * 0.8) * 0.5) - 0.7);
  const wall = Math.min(side * 0.62, 1.9);
  return [x, -1.05 + wall * (0.95 + ridge(x, z) * 0.6) + ridge(x, z) * 0.06, z];
};

/** Services split out of the monolith: twelve small blocks in a grid */
const service = (random: () => number): Vec3 => {
  const id = Math.floor(random() * 12);
  const cell = () => (Math.floor(random() * 7) / 6 - 0.5) * 0.2;
  return [
    0.22 + (id % 3) * 0.42 + cell(),
    (Math.floor(id / 3) - 1.5) * 0.42 + cell(),
    cell(),
  ];
};

const CLUSTERS: Vec3[] = [
  [0.1, 0.05, 0],
  [-0.75, 0.5, 0.2],
  [0.8, 0.55, -0.3],
  [-0.65, -0.55, -0.2],
  [0.75, -0.5, 0.3],
  [0.05, 0.8, 0.5],
  [-0.05, -0.85, 0.4],
];

/** An embedding space: papers about the same thing sit close together */
const cluster = (random: () => number): Vec3 => {
  const [x, y, z] = CLUSTERS[Math.floor(random() * CLUSTERS.length)];
  const spread = () => (random() + random() + random() + random() - 2) * 0.32;
  return [x + spread(), y + spread(), z + spread()];
};

/** The harness: three lanes round a loop, with four stations on it */
const loop = (random: () => number, isStation: boolean): Vec3 => {
  const lane = Math.floor(random() * 3);
  const angle = isStation
    ? (Math.floor(random() * 4) * Math.PI) / 2
    : random() * Math.PI * 2;
  const radius = isStation ? 0.85 : 0.78 + lane * 0.07;
  const u = random() * Math.PI * 2;
  const v = Math.acos(random() * 2 - 1);
  const r = isStation ? 0.15 : 0.012;
  return [
    Math.cos(angle) * radius + Math.sin(v) * Math.cos(u) * r,
    Math.sin(angle) * radius + Math.sin(v) * Math.sin(u) * r,
    Math.cos(v) * r,
  ];
};

export const buildShapes = () => {
  const random = seeded(20260907);
  const shapes = {
    cluster: new Float32Array(POINTS * 3),
    loop: new Float32Array(POINTS * 3),
    random: new Float32Array(POINTS * 4),
    service: new Float32Array(POINTS * 3),
    terrain: new Float32Array(POINTS * 3),
  };
  for (let index = 0; index < POINTS; index += 1) {
    const noise = [random(), random(), random(), random()];
    shapes.random.set(noise, index * 4);
    shapes.terrain.set(terrain(index), index * 3);
    shapes.service.set(service(random), index * 3);
    shapes.cluster.set(cluster(random), index * 3);
    // Same threshold as the shader: these points are stations, not lanes
    shapes.loop.set(loop(random, noise[3] < 0.4), index * 3);
  }
  return shapes;
};

/** Joins neighbours along each terrain row, which reads as contour lines */
export const buildLines = () => {
  const lines = new Uint16Array((COLUMNS - 1) * ROWS * 2);
  let at = 0;
  for (let index = 0; index < POINTS; index += 1) {
    if (index % COLUMNS === COLUMNS - 1) continue;
    lines[at++] = index;
    lines[at++] = index + 1;
  }
  return lines;
};
