import React from 'react';

import { GATE, Packet, Road, SERVER, START, move } from '@/components/Road';

import type { Vec3 } from '@/lib/iso';

import type { Decision } from './api';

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
    <Road>
      {!isEmpty && (
        <g key={`${packetKey}-${motion}`} className={motion} style={style}>
          <Packet kind='waiting' />
        </g>
      )}
    </Road>
  );
};
