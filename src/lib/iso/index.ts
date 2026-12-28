/**
 * Small isometric drawing kit. Scenes are plain lists of shapes, so the same
 * scene can become a static image (share cards) or animated SVG elements.
 * x runs down to the right, y down to the left, z up.
 */
export type Vec2 = [number, number];
export type Vec3 = [number, number, number];

export interface IsoShape {
  /** SVG path data */
  d: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  dash?: string;
  opacity?: number;
}

export interface Material {
  top: string;
  /** Faces towards the viewer's left */
  left: string;
  /** Faces towards the viewer's right */
  right: string;
  stroke: string;
}

const COS_30 = Math.cos(Math.PI / 6);

export const project = ([x, y, z]: Vec3): Vec2 => [
  (x - y) * COS_30,
  (x + y) / 2 - z,
];

export const path = (points: Vec3[], closed = true) =>
  points
    .map(project)
    .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join('') + (closed ? 'Z' : '');

export const line = (
  points: Vec3[],
  style: Omit<IsoShape, 'd' | 'fill'>
): IsoShape => ({ d: path(points, false), ...style });

/** Corners of a rectangle on the ground, rounded when `radius` is set */
export const rect = (
  x: number,
  y: number,
  w: number,
  h: number,
  radius = 0
): Vec2[] => {
  if (!radius)
    return [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ];
  const STEPS = 8;
  const centres: Vec2[] = [
    [x + radius, y + radius],
    [x + w - radius, y + radius],
    [x + w - radius, y + h - radius],
    [x + radius, y + h - radius],
  ];
  return centres.flatMap(([cx, cy], corner) =>
    Array.from({ length: STEPS + 1 }, (_, step): Vec2 => {
      const angle = Math.PI + (corner + step / STEPS) * (Math.PI / 2);
      return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
    })
  );
};

/** A flat shape lying at height z */
export const plate = (
  outline: Vec2[],
  z: number,
  style: Omit<IsoShape, 'd'>
): IsoShape => ({
  d: path(outline.map(([x, y]): Vec3 => [x, y, z])),
  ...style,
});

/** Extrudes a convex outline (clockwise on screen) from z to z + height */
export const prism = (
  outline: Vec2[],
  z: number,
  height: number,
  material: Material,
  strokeWidth = 1.5
): IsoShape[] => {
  const sides = outline.flatMap(([ax, ay], i): IsoShape[] => {
    const [bx, by] = outline[(i + 1) % outline.length];
    // Outward normal of this edge; only edges facing the viewer are visible
    const nx = by - ay;
    const ny = ax - bx;
    if (nx + ny <= 1e-6) return [];
    const fill = nx > ny ? material.right : material.left;
    return [
      {
        d: path([
          [ax, ay, z],
          [bx, by, z],
          [bx, by, z + height],
          [ax, ay, z + height],
        ]),
        fill,
        // Curved corners are many thin faces: outlining each would look noisy
        stroke: outline.length > 4 ? fill : material.stroke,
        strokeWidth: outline.length > 4 ? 0.5 : strokeWidth,
      },
    ];
  });
  return [
    ...sides,
    plate(outline, z + height, {
      fill: material.top,
      stroke: material.stroke,
      strokeWidth,
    }),
  ];
};

export const box = (
  [x, y, z]: Vec3,
  [w, h, height]: Vec3,
  material: Material
) => prism(rect(x, y, w, h), z, height, material);

const attributes = (shape: IsoShape) =>
  Object.entries({
    d: shape.d,
    fill: shape.fill ?? 'none',
    opacity: shape.opacity,
    stroke: shape.stroke,
    'stroke-dasharray': shape.dash,
    'stroke-linejoin': 'round',
    'stroke-width': shape.strokeWidth,
  })
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => `${name}="${value}"`)
    .join(' ');

/** Data URI of an SVG; `origin` is where the scene's [0, 0, 0] lands */
export const toDataUri = (
  shapes: IsoShape[],
  width: number,
  height: number,
  [originX, originY]: Vec2
) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${-originX} ${-originY} ${width} ${height}">${shapes
    .map((shape) => `<path ${attributes(shape)}/>`)
    .join('')}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
};
