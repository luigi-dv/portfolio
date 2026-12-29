import React from 'react';

import { GATE, Packet, Road, SERVER, START, move } from '@/components/Road';

import type { Passage } from './machine';

const AT_GATE = GATE - 24 - START;

export interface Visit extends Passage {
  id: number;
  delay: number;
}

interface TrafficProps {
  visits: Visit[];
  onLeave: (id: number) => void;
}

/** Requests on their way through the player's rules. */
export const Traffic = ({ onLeave, visits }: TrafficProps) => (
  <Road className='mx-auto max-w-md'>
    {/* Newest first: the ones further along are closer to the viewer */}
    {visits.toReversed().map(({ delay, id, isAttack, isLetIn }) => (
      <g
        key={id}
        className='lane-visit'
        style={
          {
            '--delay': `${delay}ms`,
            '--gate': move([AT_GATE, 0, 0]),
            '--to': move(
              isLetIn ? [SERVER - START, 0, 0] : [AT_GATE - 30, 120, 40]
            ),
          } as React.CSSProperties
        }
        onAnimationEnd={() => onLeave(id)}
      >
        <Packet kind={isAttack ? 'waiting' : 'calm'} />
      </g>
    ))}
  </Road>
);
