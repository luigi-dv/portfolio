import React from 'react';

import type { IsoShape, Material, Vec3 } from '@/lib/iso';
import { BLUE, DARK, EDGE, PALE } from '@/lib/iso/scenes';
import { box, line, prism, project, rect } from '@/lib/iso';

import type { Decision } from './api';

/** Positions along the lane; requests travel from START, through the gate */
const START = -270;
const GATE = 70;
const SERVER = 190;

/** Amber, as everywhere on this site: it waits for a person */
const WAITING: Material = {
  left: '#C98F3C',
  right: '#96672A',
  stroke: '#FFE3B5',
  top: '#FFC46B',
};

const Shapes = ({ shapes }: { shapes: IsoShape[] }) =>
  shapes.map((shape, index) => (
    <path
      key={index}
      d={shape.d}
      fill={shape.fill ?? 'none'}
      stroke={shape.stroke}
      strokeDasharray={shape.dash}
      strokeLinejoin='round'
      strokeWidth={shape.strokeWidth}
    />
  ));

const move = (offset: Vec3) => {
  const [x, y] = project(offset);
  return `${x.toFixed(1)}px, ${y.toFixed(1)}px`;
};

const lane = [
  ...prism(rect(START - 30, -46, SERVER - START + 130, 92, 20), -14, 14, DARK),
  line(
    [
      [START, 0, 0],
      [SERVER, 0, 0],
    ],
    { dash: '5 7', stroke: EDGE, strokeWidth: 1.5 }
  ),
];
const gateBack = box([GATE, -44, 0], [12, 12, 78], BLUE);
const gateFront = [
  ...box([GATE, 32, 0], [12, 12, 78], BLUE),
  ...box([GATE, -44, 78], [12, 88, 12], BLUE),
];
const server = [0, 34, 68].flatMap((z) => [
  ...box([SERVER, -34, z], [68, 68, 28], DARK),
  ...box([SERVER + 68, -20, z + 11], [2, 26, 5], PALE),
]);
const packet = box([START - 15, -15, 4], [30, 30, 30], WAITING);

const TRAVEL = GATE - 40 - START;

interface LaneProps {
  /** Restarts the animation for every new request */
  packetKey: number;
  /** Milliseconds until the request arrives, or `null` to wait at the gate */
  limit: number | null;
  /** Set once the player has decided; `progress` is how far it had come */
  leaving?: { decision: Decision; progress: number };
  isEmpty: boolean;
}

/** The road to the server. Purely visual: the request is also written out. */
export const Lane = ({ isEmpty, leaving, limit, packetKey }: LaneProps) => {
  const from = TRAVEL * (leaving?.progress ?? 0);
  const to: Vec3 =
    leaving?.decision === 'block'
      ? [from - 30, 120, 40]
      : [leaving ? SERVER - START : TRAVEL, 0, 0];
  const style = {
    '--from': move([from, 0, 0]),
    '--limit': `${limit ?? 0}ms`,
    '--to': move(to),
  } as React.CSSProperties;
  const motion = leaving
    ? leaving.decision === 'block'
      ? 'lane-blocked'
      : 'lane-through'
    : limit === null
      ? 'lane-waiting'
      : 'lane-travel';

  return (
    <svg
      viewBox='-290 -190 580 372'
      className='block h-auto w-full'
      aria-hidden='true'
    >
      <Shapes shapes={lane} />
      <Shapes shapes={gateBack} />
      {!isEmpty && (
        <g key={`${packetKey}-${motion}`} className={motion} style={style}>
          <Shapes shapes={packet} />
        </g>
      )}
      <Shapes shapes={gateFront} />
      <Shapes shapes={server} />
    </svg>
  );
};
