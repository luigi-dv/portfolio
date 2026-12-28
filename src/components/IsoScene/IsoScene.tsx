import React from 'react';

import { SceneMotion } from '@/components/SceneMotion';

import { cn } from '@/lib/utils';
import { path, project } from '@/lib/iso';
import type { IsoShape } from '@/lib/iso';
import type { CaseArt, SceneGroup } from '@/lib/iso/scenes';
import { ARTBOARD, caseScenes, floor } from '@/lib/iso/scenes';

interface IsoSceneProps {
  art: CaseArt;
  /** Names the parts and describes the scene; without it the art is decorative */
  hasLabels?: boolean;
  className?: string;
}

const LAST_RECORD = 4;

const motionClass = (art: CaseArt, motion: SceneGroup['motion']) => {
  if (!motion) return undefined;
  if (motion.name === 'glow' && art === 'autopilot') return 'iso-glow iso-wait';
  if (motion.name === 'conveyor')
    return cn(
      'iso-conveyor',
      motion.step === 0 && 'iso-conveyor-first',
      motion.step === LAST_RECORD && 'iso-conveyor-last'
    );
  return `iso-${motion.name}`;
};

const Shapes = ({ shapes }: { shapes: IsoShape[] }) =>
  shapes.map((shape, index) => (
    <path
      key={index}
      d={shape.d}
      fill={shape.fill ?? 'none'}
      opacity={shape.opacity}
      stroke={shape.stroke}
      strokeDasharray={shape.dash}
      strokeLinejoin='round'
      strokeWidth={shape.strokeWidth}
    />
  ));

/**
 * A case study as a moving isometric scene. It is CSS on server-rendered
 * SVG, so it ships no JavaScript and rests as a full picture when motion is
 * reduced or stopped.
 */
export const IsoScene = ({
  art,
  className,
  hasLabels = false,
}: IsoSceneProps) => {
  const { description, groups, labels, origin } = caseScenes[art]();
  const { height, width } = ARTBOARD;
  const [originX, originY] = origin;

  return (
    <SceneMotion
      className={cn('relative', className)}
      {...(hasLabels
        ? { 'aria-label': description, role: 'img' }
        : { 'aria-hidden': true })}
    >
      <svg
        viewBox={`${-originX} ${-originY} ${width} ${height}`}
        className='block h-auto w-full overflow-visible'
      >
        <g className='[mask-image:radial-gradient(closest-side,#000_40%,transparent)]'>
          <Shapes shapes={floor(-360, 360, 60)} />
        </g>
        {groups.map((group, index) => (
          <g
            key={index}
            className={motionClass(art, group.motion)}
            style={{ '--step': group.motion?.step } as React.CSSProperties}
          >
            <Shapes shapes={group.shapes} />
          </g>
        ))}
        {hasLabels &&
          labels.map(
            (label) =>
              label.from && (
                <path
                  key={label.text}
                  d={path([label.from, label.at], false)}
                  className='fill-none stroke-muted-foreground/70'
                />
              )
          )}
      </svg>
      {hasLabels &&
        labels.map((label) => {
          const [x, y] = project(label.at);
          return (
            <span
              key={label.text}
              className={cn(
                'absolute -translate-y-1/2 whitespace-nowrap font-mono text-[11px] uppercase leading-none tracking-[0.05em] sm:text-[13px]',
                label.align === 'center'
                  ? '-translate-x-1/2'
                  : '-translate-x-full pr-1.5',
                label.tone === 'waiting' && 'text-waiting',
                label.tone === 'off' && 'text-muted-foreground',
                !label.tone && 'text-soft'
              )}
              style={{
                left: `${((x + originX) / width) * 100}%`,
                top: `${((y + originY) / height) * 100}%`,
              }}
            >
              {label.text}
            </span>
          );
        })}
    </SceneMotion>
  );
};
