import React from 'react';

import { cn } from '@/lib/utils';
import type { IsoShape, Material, Vec3 } from '@/lib/iso';
import { BLUE, DARK, EDGE, PALE } from '@/lib/iso/scenes';
import { box, line, prism, project, rect } from '@/lib/iso';

/** Positions along the lane; requests travel from START, through the gate */
export const START = -270;
export const GATE = 70;
export const SERVER = 190;

/** Amber, as everywhere on this site: it needs a person */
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

export const move = (offset: Vec3) => {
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
const packets = {
  /** Can go through without anybody looking at it */
  calm: box([START - 15, -15, 4], [30, 30, 30], PALE),
  waiting: box([START - 15, -15, 4], [30, 30, 30], WAITING),
};

/** A request, standing at the start of the road */
export const Packet = ({ kind }: { kind: keyof typeof packets }) => (
  <Shapes shapes={packets[kind]} />
);

interface RoadProps {
  className?: string;
  /** The requests on the road, drawn between the two sides of the gate */
  children?: React.ReactNode;
}

/** The road to the server, shared by both games. Purely visual. */
export const Road = ({ children, className }: RoadProps) => (
  <svg
    viewBox='-290 -190 580 372'
    className={cn('block h-auto w-full', className)}
    aria-hidden='true'
  >
    <Shapes shapes={lane} />
    <Shapes shapes={gateBack} />
    {children}
    <Shapes shapes={gateFront} />
    <Shapes shapes={server} />
  </svg>
);
