import React from 'react';

import { Arrow, Box, DiagramFigure, Label } from './diagram';

/**
 * How Autopilot was built: specs go to parallel agents in isolated worktrees,
 * every change passes through checks and review, and feedback loops back.
 */
export const HarnessDiagram = () => (
  <DiagramFigure
    name='harness'
    width={750}
    height={235}
    description='The development harness. I write the spec: architecture, requirements and UI constraints. Parallel agents each work in their own git worktree and commit after every verified piece of work. Every change is checked and reviewed. Feedback goes back to the agents, plans come back to me, and approved work is merged, with a check that the merge really happened before the worktree is removed.'
    caption='The loop around the agents. Work only leaves it once it is reviewed, merged, and confirmed as merged.'
  >
    <Box
      x={10}
      y={50}
      w={155}
      h={110}
      title='Me'
      variant='highlight'
      lines={['Architecture', 'Requirements', 'UI constraints']}
    />
    <Box
      x={225}
      y={50}
      w={155}
      h={110}
      title='Parallel agents'
      lines={['One worktree each', 'Code and tests', 'Small commits']}
    />
    <Box
      x={445}
      y={50}
      w={130}
      h={110}
      title='Review cycle'
      lines={['Tests', 'Agent review', 'My review']}
    />
    <Box
      x={635}
      y={50}
      w={105}
      h={110}
      title='Merge'
      lines={['Confirm it', 'landed, then', 'clean up']}
    />
    <Arrow d='M165,85 H223' />
    <Label x={194} y={77}>
      spec
    </Label>
    <Arrow d='M225,130 H167' />
    <Label x={196} y={122}>
      plan
    </Label>
    <Arrow d='M380,105 H443' />
    <Label x={412} y={97}>
      change
    </Label>
    <Arrow d='M575,105 H633' />
    <Label x={605} y={97}>
      passes
    </Label>
    <Arrow d='M510,160 V200 H302 V162' dashed />
    <Label x={406} y={218}>
      feedback, until it passes
    </Label>
  </DiagramFigure>
);
