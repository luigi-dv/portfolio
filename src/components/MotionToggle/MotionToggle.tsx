'use client';

import React, { useState } from 'react';

import { Button } from '@/components/ui/button';

import { PauseIcon, PlayIcon } from 'lucide-react';

/** Stops everything that moves by itself (WCAG 2.2.2) */
export const MotionToggle = () => {
  const [isStopped, setIsStopped] = useState(false);
  const Icon = isStopped ? PlayIcon : PauseIcon;

  const toggle = () => {
    document.documentElement.dataset.motion = isStopped ? 'on' : 'off';
    setIsStopped(!isStopped);
  };

  return (
    <Button
      variant='ghost'
      type='button'
      size='icon'
      aria-label='Stop animations'
      aria-pressed={isStopped}
      onClick={toggle}
    >
      <Icon className='size-4' aria-hidden='true' />
    </Button>
  );
};
