import { COLUMNS, ROWS, terrain } from '@/components/SkillField/shapes';

import type { IsoShape, Material, Vec2, Vec3 } from '@/lib/iso';
import { box, line, plate, prism, rect, toDataUri } from '@/lib/iso';

/** Artwork for the share cards, in the colours of the site. */

const EDGE = '#5F82EE';

const DARK: Material = {
  left: '#0C1430',
  right: '#080E22',
  stroke: '#3A5199',
  top: '#131E45',
};
const BLUE: Material = {
  left: '#2A51C4',
  right: '#1D3A94',
  stroke: '#9DB5FA',
  top: '#4B76F0',
};
const PALE: Material = {
  left: '#A9BDF7',
  right: '#7F9FF2',
  stroke: '#FFFFFF',
  top: '#E4EBFF',
};
/** Amber means one thing on this site: a step that waits for a person */
const WAITING: Material = {
  left: '#C98F3C',
  right: '#96672A',
  stroke: '#FFE3B5',
  top: '#FFC46B',
};

const ART = { height: 630, width: 620 };

export const artSize = ART;

const floor = (from: number, to: number, step: number): IsoShape[] => {
  const style = { opacity: 0.5, stroke: '#1B2750', strokeWidth: 1 };
  const shapes: IsoShape[] = [];
  for (let at = from; at <= to; at += step) {
    shapes.push(
      line(
        [
          [at, from, 0],
          [at, to, 0],
        ],
        style
      ),
      line(
        [
          [from, at, 0],
          [to, at, 0],
        ],
        style
      )
    );
  }
  return shapes;
};

/** The floor is its own layer, so the card can fade it out under the text */
const layers = (shapes: IsoShape[], origin: Vec2) => ({
  floor: toDataUri(floor(-360, 360, 60), ART.width, ART.height, origin),
  objects: toDataUri(shapes, ART.width, ART.height, origin),
});

/** One block leaves the monolith and becomes a service, records following it */
const migration = () => {
  const cell = 54;
  const shapes: IsoShape[] = [];
  // Back to front, so nearer cubes cover the ones behind
  for (let z = 0; z < 3; z++)
    for (let x = 0; x < 3; x++)
      for (let y = 0; y < 3; y++) {
        const isGap = x === 2 && y === 2 && z === 2;
        if (isGap) continue;
        shapes.push(
          ...box(
            [-226 + x * cell, -108 + y * cell, z * cell],
            [cell, cell, cell],
            DARK
          )
        );
      }
  const gap: Vec3 = [-226 + 2 * cell, -108 + 2 * cell, 2 * cell];
  shapes.push(
    ...box(gap, [cell, cell, 0.1], { ...DARK, stroke: EDGE, top: '#1B2C66' })
  );
  // The records on their way
  shapes.push(
    line(
      [
        [-64, 27, 1],
        [136, 27, 1],
      ],
      { dash: '7 7', stroke: EDGE, strokeWidth: 2 }
    )
  );
  for (let i = 0; i < 5; i++)
    shapes.push(...box([-46 + i * 34, 18, 0], [18, 18, 18], PALE));
  // The new service on its own ground
  shapes.push(
    ...prism(rect(136, -46, 154, 154, 18), 0, 12, {
      ...DARK,
      stroke: EDGE,
    }),
    ...box([166, -16, 12], [94, 94, 94], BLUE)
  );
  return layers(shapes, [318, 345]);
};

/** The Action Ladder: level five waits for approval, level six is off */
const autopilot = () => {
  const shapes: IsoShape[] = [];
  const run = 64;
  const depth = 136;
  const rise = 38;
  const at = (level: number): Vec3 => [216 - level * run, -68, 0];
  // Level six, only an outline
  const [x6, y6] = at(6);
  const h6 = 6 * rise;
  const off = { dash: '6 6', stroke: '#6479B5', strokeWidth: 1.75 };
  shapes.push(
    plate(rect(x6, y6, run, depth), h6, off),
    line(
      [
        [x6, y6 + depth, h6],
        [x6, y6 + depth, 0],
        [x6 + run, y6 + depth, 0],
        [x6 + run, y6 + depth, h6],
      ],
      off
    )
  );
  for (let level = 5; level >= 1; level--) {
    const material = level === 5 ? WAITING : BLUE;
    shapes.push(...box(at(level), [run, depth, level * rise], material));
  }
  return layers(shapes, [335, 385]);
};

/** Two thin clients over one backend */
const nativeIos = () => {
  const shapes: IsoShape[] = [];
  shapes.push(
    ...prism(rect(-162, -162, 324, 324, 34), 0, 34, DARK),
    ...prism(rect(-136, -136, 272, 272, 26), 34, 12, {
      ...DARK,
      stroke: EDGE,
      top: '#1B2C66',
    })
  );
  const lift = 150;
  const phones: { x: number; draw: (x: number) => IsoShape[] }[] = [
    {
      // Syncflow: a goal broken into small steps
      draw: (x) =>
        [0, 1, 2, 3].flatMap((row) =>
          prism(
            rect(x + 18, -88 + row * 46, 90, 32, 8),
            lift + 14,
            8,
            row === 0 ? PALE : BLUE
          )
        ),
      x: -146,
    },
    {
      // Analytics: bars that grow out of the screen
      draw: (x) =>
        [96, 66, 78, 44, 30].flatMap((height, i) =>
          box(
            [x + 24, -84 + i * 36, lift + 14],
            [76, 20, height],
            i === 0 ? PALE : BLUE
          )
        ),
      x: 22,
    },
  ];
  for (const { draw, x } of phones) {
    for (const [px, py] of [
      [x + 14, 116],
      [x + 112, 116],
      [x + 112, -106],
    ])
      shapes.push(
        line(
          [
            [px, py, 46],
            [px, py, lift],
          ],
          { dash: '5 6', stroke: EDGE, strokeWidth: 1.5 }
        )
      );
    shapes.push(
      ...prism(rect(x, -130, 126, 260, 24), lift, 14, {
        left: '#26376F',
        right: '#1A2752',
        stroke: '#9DB5FA',
        top: '#050914',
      }),
      ...draw(x)
    );
  }
  return layers(shapes, [326, 385]);
};

/** A stack of pages, the top one written on */
const cv = () => {
  const shapes: IsoShape[] = [];
  const [x, y, w, h] = [-120, -170, 240, 340];
  [0, 50, 100].forEach((z) =>
    shapes.push(...prism(rect(x, y, w, h, 10), z, 8, DARK))
  );
  const top = 158;
  shapes.push(
    ...prism(rect(x, y, w, h, 10), 150, 8, BLUE),
    plate(rect(x + 24, y + 24, 56, 56, 27), top, { fill: '#FFFFFF' })
  );
  const bars: [number, number, number, number][] = [
    [98, 32, 110, 14],
    [98, 58, 74, 8],
    [24, 112, 192, 8],
    [24, 132, 192, 8],
    [24, 152, 130, 8],
    [24, 196, 192, 8],
    [24, 216, 168, 8],
    [24, 260, 192, 8],
    [24, 280, 110, 8],
  ];
  bars.forEach(([bx, by, bw, bh]) =>
    shapes.push(
      plate(rect(x + bx, y + by, bw, bh), top, {
        fill: bh > 8 ? '#FFFFFF' : '#C5D3FC',
      })
    )
  );
  return layers(shapes, [310, 390]);
};

/** The home page's valley, seen from the same place as its first screen */
const valley = () => {
  const width = 1200;
  const height = 630;
  const shapes: IsoShape[] = [];
  for (let row = ROWS - 1; row >= 0; row -= 2) {
    const points: string[] = [];
    let depth = 0;
    for (let column = 0; column < COLUMNS; column++) {
      const [x, y, z] = terrain(row * COLUMNS + column);
      depth = z + 3.1;
      const px = width / 2 + (x / depth) * 760;
      const py = 330 - ((y - 0.1) / depth) * 620;
      if (px < -80 || px > width + 80) continue;
      points.push(
        `${points.length ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`
      );
    }
    if (points.length < 2) continue;
    shapes.push({
      d: points.join(''),
      opacity: Number(Math.min(0.85, 1.7 / depth).toFixed(2)),
      stroke: '#3F6BEA',
      strokeWidth: 1.2,
    });
  }
  return toDataUri(shapes, width, height, [0, 0]);
};

export const scenes = { autopilot, cv, migration, nativeIos, valley };

export type CaseArt = 'autopilot' | 'migration' | 'nativeIos';
