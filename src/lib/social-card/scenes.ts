import { COLUMNS, ROWS, terrain } from '@/components/SkillField/shapes';

import type { IsoShape, Vec2 } from '@/lib/iso';
import type { CaseArt } from '@/lib/iso/scenes';
import { plate, prism, rect, toDataUri } from '@/lib/iso';
import { ARTBOARD, BLUE, caseScenes, DARK, floor } from '@/lib/iso/scenes';

/** Artwork for the share cards, in the colours of the site. */

export const artSize = ARTBOARD;

/** The floor is its own layer, so the card can fade it out under the text */
const layers = (shapes: IsoShape[], origin: Vec2) => {
  const { height, width } = ARTBOARD;
  return {
    floor: toDataUri(floor(-360, 360, 60), width, height, origin),
    objects: toDataUri(shapes, width, height, origin),
  };
};

const caseArt = (art: CaseArt) => () => {
  const { groups, origin } = caseScenes[art]();
  const visible = groups.filter((group) => !group.motion?.pageOnly);
  return layers(
    visible.flatMap((group) => group.shapes),
    origin
  );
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

export const scenes = {
  autopilot: caseArt('autopilot'),
  cv,
  flipRate: caseArt('flipRate'),
  migration: caseArt('migration'),
  nativeIos: caseArt('nativeIos'),
  valley,
  vat: caseArt('vat'),
  website: caseArt('website'),
};
