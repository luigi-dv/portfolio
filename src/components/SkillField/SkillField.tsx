'use client';

import React, { useEffect, useRef } from 'react';

import type { FieldMessage } from './field.worker';
import type { FieldInput, FieldUpdate } from './renderer';

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Reads the scroll position against every `[data-stage]` element: which shape
 * to show, and how strongly. The scene steps back while content is on top.
 */
const readScroll = () => {
  const height = window.innerHeight;
  let stage: number | null = null;
  let strength = 0.16;
  document.querySelectorAll<HTMLElement>('[data-stage]').forEach((element) => {
    const { bottom, top } = element.getBoundingClientRect();
    const next = Number(element.dataset.stage);
    // The first element sets the shape; each later one moves towards its own
    stage ??= next;
    stage += (next - stage) * clamp((height * 0.95 - top) / (height * 0.7));
    const visible = Math.min(bottom, height) - Math.max(top, 0);
    strength = Math.max(strength, clamp(visible / (height * 0.55)));
  });
  // Whole shapes only: halfway between two is a tangle to stop on
  return { stage: Math.round(stage ?? 0), strength };
};

interface Field {
  stop: () => void;
  update: (update: FieldUpdate) => void;
}

/** Draws in a worker, so the scene never holds up scrolling or clicks */
const startInWorker = (canvas: HTMLCanvasElement, input: FieldInput): Field => {
  const worker = new Worker(new URL('./field.worker.ts', import.meta.url));
  const send = (message: FieldMessage, transfer: Transferable[] = []) =>
    worker.postMessage(message, transfer);
  const offscreen = canvas.transferControlToOffscreen();
  send({ canvas: offscreen, input }, [offscreen]);
  return {
    stop: () => worker.terminate(),
    update: (update) => send({ update }),
  };
};

/** For browsers that cannot hand a canvas to a worker */
const startOnPage = (canvas: HTMLCanvasElement, input: FieldInput): Field => {
  let renderer: Field | null = null;
  let isStopped = false;
  import('./renderer').then(({ createRenderer }) => {
    if (!isStopped) renderer = createRenderer(canvas, input);
  });
  return {
    stop: () => {
      isStopped = true;
      renderer?.stop();
    },
    update: (update) => {
      if (renderer) renderer.update(update);
      else Object.assign(input, update);
    },
  };
};

/**
 * One set of points that rearranges into each skill as you scroll: a valley,
 * a monolith splitting into services, a search space, and the harness loop.
 * Purely decorative; without WebGL the page is simply black.
 */
export const SkillField = () => {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    // A canvas can be handed over only once, so every start gets a new one
    const canvas = document.createElement('canvas');
    canvas.className = 'size-full';
    host.append(canvas);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const readSize = () => {
      const ratio = Math.min(window.devicePixelRatio, 1.5);
      return {
        height: Math.round(host.clientHeight * ratio),
        width: Math.round(host.clientWidth * ratio),
      };
    };
    const readMotion = () => ({
      isHidden: document.hidden,
      isStill:
        reduced.matches || document.documentElement.dataset.motion === 'off',
    });

    const input = {
      ...readScroll(),
      ...readSize(),
      ...readMotion(),
      pointerX: 0,
      pointerY: 0,
    };
    const start =
      'transferControlToOffscreen' in canvas ? startInWorker : startOnPage;
    const field = start(canvas, input);

    let frame = 0;
    const scroll = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        field.update(readScroll());
      });
    };
    const resize = () => field.update({ ...readSize(), ...readScroll() });
    const motion = () => field.update(readMotion());
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      field.update({
        pointerX: (event.clientX / window.innerWidth) * 2 - 1,
        pointerY: (event.clientY / window.innerHeight) * 2 - 1,
      });
    };

    const motionChange = new MutationObserver(motion);
    motionChange.observe(document.documentElement, {
      attributeFilter: ['data-motion'],
    });
    // Opening a section moves everything below it without a scroll
    const layoutChange = new ResizeObserver(scroll);
    layoutChange.observe(document.body);
    reduced.addEventListener('change', motion);
    document.addEventListener('visibilitychange', motion);
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', move, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      motionChange.disconnect();
      layoutChange.disconnect();
      reduced.removeEventListener('change', motion);
      document.removeEventListener('visibilitychange', motion);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', move);
      field.stop();
      canvas.remove();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      aria-hidden='true'
      className='pointer-events-none fixed inset-0 -z-10 h-lvh w-full'
    />
  );
};
