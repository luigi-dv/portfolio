import {
  droppedShare,
  flipRateResults,
} from '@/content/case-studies/fliprate-results';

import type { IsoShape, Material, Vec2, Vec3 } from '.';

import { box, line, plate, prism, rect } from '.';

/**
 * The case studies as isometric scenes. A scene is a list of groups, drawn
 * in order: share cards print the groups flat, and IsoScene animates the
 * ones that carry a `motion`.
 */
export interface SceneGroup {
  shapes: IsoShape[];
  motion?: {
    /** One of the `iso-*` animations in globals.css */
    name: 'conveyor' | 'glow' | 'hop' | 'link' | 'lose' | 'packet';
    /** Position in a staggered sequence */
    step?: number;
    /** Only makes sense in motion, so share cards leave it out */
    pageOnly?: boolean;
  };
}

export interface Scene {
  groups: SceneGroup[];
  /** Where [0, 0, 0] lands on the 620 by 630 artboard */
  origin: Vec2;
  /** Names for the parts, placed at a point in the scene */
  labels: {
    text: string;
    at: Vec3;
    align: 'center' | 'end';
    /** Draws a thin line from this point of the scene to the label */
    from?: Vec3;
    tone?: 'off' | 'waiting';
  }[];
  /** What the picture shows, for screen readers */
  description: string;
}

export const ARTBOARD = { height: 630, width: 620 };

export const EDGE = '#5F82EE';

export const DARK: Material = {
  left: '#0C1430',
  right: '#080E22',
  stroke: '#3A5199',
  top: '#131E45',
};
export const BLUE: Material = {
  left: '#2A51C4',
  right: '#1D3A94',
  stroke: '#9DB5FA',
  top: '#4B76F0',
};
export const PALE: Material = {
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

export const floor = (from: number, to: number, step: number): IsoShape[] => {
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

/** One block leaves the monolith and becomes a service, records following it */
const migration = (): Scene => {
  const cell = 54;
  const monolith: IsoShape[] = [];
  // Back to front, so nearer cubes cover the ones behind
  for (let z = 0; z < 3; z++)
    for (let x = 0; x < 3; x++)
      for (let y = 0; y < 3; y++) {
        const isGap = x === 2 && y === 2 && z === 2;
        if (isGap) continue;
        monolith.push(
          ...box(
            [-226 + x * cell, -108 + y * cell, z * cell],
            [cell, cell, cell],
            DARK
          )
        );
      }
  const gap: Vec3 = [-226 + 2 * cell, -108 + 2 * cell, 2 * cell];
  monolith.push(
    ...box(gap, [cell, cell, 0.1], { ...DARK, stroke: EDGE, top: '#1B2C66' }),
    line(
      [
        [-64, 27, 1],
        [136, 27, 1],
      ],
      { dash: '7 7', stroke: EDGE, strokeWidth: 2 }
    )
  );
  return {
    description:
      'Records leave a large monolith one after another and arrive at a separate invoicing service. The monolith has a gap where that block used to be.',
    groups: [
      { shapes: monolith },
      ...[0, 1, 2, 3, 4].map((step): SceneGroup => ({
        motion: { name: 'conveyor', step },
        shapes: box([-46 + step * 34, 18, 0], [18, 18, 18], PALE),
      })),
      {
        shapes: [
          ...prism(rect(136, -46, 154, 154, 18), 0, 12, {
            ...DARK,
            stroke: EDGE,
          }),
          ...box([166, -16, 12], [94, 94, 94], BLUE),
        ],
      },
      {
        motion: { name: 'glow', pageOnly: true },
        shapes: [plate(rect(166, -16, 94, 94), 106, { fill: PALE.top })],
      },
    ],
    labels: [
      { align: 'center', at: [-64, 54, -26], text: 'Monolith' },
      { align: 'center', at: [290, 108, -26], text: 'Invoicing service' },
    ],
    origin: [318, 345],
  };
};

const LADDER = [
  'Research it',
  'Plan it',
  'Draft it',
  'Work with me',
  'Ask me',
  'Off',
];

/** The Action Ladder: level five waits for approval, level six is off */
const autopilot = (): Scene => {
  const run = 64;
  const depth = 136;
  const rise = 38;
  const at = (level: number): Vec3 => [216 - level * run, -68, 0];
  // Level six, only an outline
  const [x6, y6] = at(6);
  const h6 = 6 * rise;
  const off = { dash: '6 6', stroke: '#6479B5', strokeWidth: 1.75 };
  const [x5, y5] = at(5);
  const stairs: IsoShape[] = [
    plate(rect(x6, y6, run, depth), h6, off),
    line(
      [
        [x6, y6 + depth, h6],
        [x6, y6 + depth, 0],
        [x6 + run, y6 + depth, 0],
        [x6 + run, y6 + depth, h6],
      ],
      off
    ),
  ];
  for (let level = 5; level >= 1; level--) {
    const material = level === 5 ? WAITING : BLUE;
    stairs.push(...box(at(level), [run, depth, level * rise], material));
  }
  const size = 28;
  return {
    description:
      'A staircase with the six levels of autonomy. A task climbs from research to level five, shown in amber, and stops there until a person approves it. Level six, deciding alone, is only an outline because it is switched off.',
    groups: [
      { shapes: stairs },
      {
        motion: { name: 'glow', pageOnly: true, step: 1 },
        shapes: [
          plate(rect(x5, y5, run, depth), 5 * rise, { fill: '#FFF3DC' }),
        ],
      },
      {
        // Drawn where it ends up: waiting on level five
        motion: { name: 'hop', pageOnly: true },
        shapes: box(
          [x5 + (run - size) / 2, y5 + (depth - size) / 2, 5 * rise],
          [size, size, size],
          PALE
        ),
      },
    ],
    labels: LADDER.map((text, i) => {
      const [x, y] = at(i + 1);
      return {
        align: 'end',
        at: [x + run / 2, y + depth, -26],
        from: [x + run / 2, y + depth, -3],
        text,
        tone: i === 4 ? 'waiting' : i === 5 ? 'off' : undefined,
      };
    }),
    origin: [335, 385],
  };
};

/** One column per model: solid is what it kept, the outline what it gave up */
const flipRate = (): Scene => {
  const pitch = 66;
  const [width, depth] = [46, 116];
  const full = 230;
  const y = -58;
  const at = (i: number) => 152 - i * pitch;
  const lost = { dash: '5 5', stroke: '#9DB5FA', strokeWidth: 1.5 };
  const groups: SceneGroup[] = [
    {
      shapes: prism(rect(-206, y - 28, 432, depth + 56, 24), -14, 14, DARK),
    },
  ];
  // Back to front, so nearer columns cover the ones behind
  for (let i = flipRateResults.length - 1; i >= 0; i--) {
    const x = at(i);
    const kept = full * (1 - droppedShare(flipRateResults[i]));
    groups.push({ shapes: box([x, y, 0], [width, depth, kept], BLUE) });
    if (kept === full) continue;
    groups.push(
      {
        shapes: [
          plate(rect(x, y, width, depth), full, lost),
          ...[
            [x, y + depth],
            [x + width, y + depth],
            [x + width, y],
          ].map(([cx, cy]) =>
            line(
              [
                [cx, cy, kept],
                [cx, cy, full],
              ],
              lost
            )
          ),
        ],
      },
      {
        motion: { name: 'lose', pageOnly: true, step: i },
        shapes: box([x, y, kept], [width, depth, full - kept], PALE),
      }
    );
  }
  return {
    description:
      'Six columns, one per AI model, all the same height before any pressure. The solid part is the share of right answers each one kept when someone insisted. Haiku 4.5 lost more than half of its column, Opus 5.5 lost nothing.',
    groups,
    labels: flipRateResults.map(({ model }, i) => ({
      align: 'end',
      at: [at(i) + width / 2, y + depth + 28, -34],
      from: [at(i) + width / 2, y + depth + 28, -14],
      text: model,
    })),
    origin: [345, 385],
  };
};

/** Two thin clients over one backend */
const nativeIos = (): Scene => {
  const lift = 150;
  const base = 46;
  const groups: SceneGroup[] = [
    {
      shapes: [
        ...prism(rect(-162, -162, 324, 324, 34), 0, 34, DARK),
        ...prism(rect(-136, -136, 272, 272, 26), 34, 12, {
          ...DARK,
          stroke: EDGE,
          top: '#1B2C66',
        }),
      ],
    },
  ];
  const phones: {
    x: number;
    items: (x: number, material: Material) => IsoShape[][];
  }[] = [
    {
      // Syncflow: a goal broken into small steps
      items: (x, material) =>
        [0, 1, 2, 3].map((row) =>
          prism(
            rect(x + 18, -88 + row * 46, 90, 32, 8),
            lift + 14,
            8,
            row === 0 ? PALE : material
          )
        ),
      x: -146,
    },
    {
      // Analytics: bars that grow out of the screen
      items: (x, material) =>
        [96, 66, 78, 44, 30].map((height, i) =>
          box(
            [x + 24, -84 + i * 36, lift + 14],
            [76, 20, height],
            i === 0 ? PALE : material
          )
        ),
      x: 22,
    },
  ];
  phones.forEach(({ items, x }, phone) => {
    const links: [number, number][] = [
      [x + 14, 116],
      [x + 112, 116],
      [x + 112, -106],
    ];
    groups.push({
      motion: { name: 'link' },
      shapes: links.map(([px, py]) =>
        line(
          [
            [px, py, base],
            [px, py, lift],
          ],
          { dash: '5 6', stroke: EDGE, strokeWidth: 1.5 }
        )
      ),
    });
    links.forEach(([px, py], i) =>
      groups.push({
        motion: { name: 'packet', pageOnly: true, step: phone * 3 + i },
        shapes: box([px - 5, py - 5, base], [10, 10, 10], PALE),
      })
    );
    groups.push({
      shapes: prism(rect(x, -130, 126, 260, 24), lift, 14, {
        left: '#26376F',
        right: '#1A2752',
        stroke: '#9DB5FA',
        top: '#050914',
      }),
    });
    const lit = items(x, PALE);
    items(x, BLUE).forEach((shapes, i) => {
      groups.push({ shapes });
      if (i > 0)
        groups.push({
          motion: { name: 'glow', pageOnly: true, step: i },
          shapes: lit[i],
        });
    });
  });
  return {
    description:
      'Two phones float over one shared backend. One shows a list of small steps, the other a bar chart, and data moves up to both from the same place.',
    groups,
    labels: [
      { align: 'center', at: [162, 162, -28], text: 'One backend' },
      {
        align: 'center',
        at: [-146, -130, lift + 60],
        text: 'Two thin clients',
      },
    ],
    origin: [326, 385],
  };
};

/** Two invoices that agree on every line and differ by one coin */
const vat = (): Scene => {
  const top = 40;
  const groups: SceneGroup[] = [
    { shapes: prism(rect(-176, -162, 352, 324, 34), 0, 20, DARK) },
  ];
  [-150, 22].forEach((x, sheet) => {
    groups.push({
      shapes: prism(rect(x, -134, 128, 268, 12), 28, 12, {
        ...DARK,
        stroke: EDGE,
        top: '#1B2C66',
      }),
    });
    [0, 1, 2].forEach((row) => {
      const place = rect(x + 18, -112 + row * 46, 92, 26, 6);
      groups.push(
        { shapes: prism(place, top, 10, BLUE) },
        {
          motion: { name: 'glow', pageOnly: true, step: row },
          shapes: prism(place, top, 10, PALE),
        }
      );
    });
    // The totals: same width, one coin higher on the second invoice
    const coins = sheet === 0 ? 3 : 4;
    for (let coin = 0; coin < coins; coin++) {
      groups.push({
        shapes: prism(
          rect(x + 36, 48, 56, 56, 28),
          top + coin * 16,
          12,
          coin === 3 ? PALE : BLUE
        ),
      });
    }
  });
  return {
    description:
      'Two invoices side by side with the same three lines. The totals are stacks of coins, and one stack is a single coin higher.',
    groups,
    labels: [
      { align: 'center', at: [-86, -190, 60], text: 'Old code' },
      { align: 'center', at: [126, -190, 60], text: 'New code' },
      { align: 'center', at: [176, 162, -36], text: 'One cent apart' },
    ],
    origin: [310, 340],
  };
};

/** A page over the browser's rules, over the server that built it */
const website = (): Scene => {
  const [rules, page] = [118, 220];
  const legs: [number, number][] = [
    [-120, 120],
    [120, 120],
    [120, -120],
  ];
  const groups: SceneGroup[] = [
    { shapes: prism(rect(-162, -162, 324, 324, 34), 0, 34, DARK) },
  ];
  const connect = (from: number, to: number, step: number) => {
    groups.push({
      motion: { name: 'link' },
      shapes: legs.map(([x, y]) =>
        line(
          [
            [x, y, from],
            [x, y, to],
          ],
          { dash: '5 6', stroke: EDGE, strokeWidth: 1.5 }
        )
      ),
    });
    legs.forEach(([x, y], i) =>
      groups.push({
        motion: { name: 'packet', pageOnly: true, step: step + i },
        shapes: box([x - 5, y - 5, from], [10, 10, 10], PALE),
      })
    );
  };
  connect(34, rules, 0);
  groups.push({
    shapes: prism(rect(-150, -150, 300, 300, 30), rules, 10, {
      ...BLUE,
      top: '#2A51C4',
    }),
  });
  connect(rules + 10, page, 3);
  groups.push({
    shapes: prism(rect(-150, -150, 300, 300, 20), page, 12, {
      left: '#26376F',
      right: '#1A2752',
      stroke: '#9DB5FA',
      top: '#050914',
    }),
  });
  const parts: [number, number, number, number][] = [
    [-28, -118, 56, 56],
    [-92, -36, 184, 22],
    [-64, 4, 128, 12],
    [-116, 48, 104, 72],
    [12, 48, 104, 72],
  ];
  parts.forEach(([x, y, w, h], i) => {
    const place = rect(x, y, w, h, i === 0 ? 28 : 6);
    groups.push({
      shapes: prism(place, page + 12, 8, i < 2 ? PALE : BLUE),
    });
    if (i > 2)
      groups.push({
        motion: { name: 'glow', pageOnly: true, step: i },
        shapes: prism(place, page + 12, 8, PALE),
      });
  });
  return {
    description:
      'Three layers floating over each other: a server at the bottom, a sheet of browser rules in the middle, and the finished page on top. Data passes through the rules on its way up.',
    groups,
    labels: [
      { align: 'center', at: [-150, -150, page + 60], text: 'The page' },
      { align: 'center', at: [20, 112, rules + 10], text: 'The rules' },
      { align: 'center', at: [162, 162, -28], text: 'The server' },
    ],
    origin: [326, 425],
  };
};

export const caseScenes = {
  autopilot,
  flipRate,
  migration,
  nativeIos,
  vat,
  website,
};

export type CaseArt = keyof typeof caseScenes;
