'use client';

import React, { useEffect, useRef } from 'react';

import { fragmentShader, vertexShader } from './shaders';
import { buildLines, buildShapes, POINTS } from './shapes';

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const createProgram = (gl: WebGLRenderingContext) => {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexShader],
    [gl.FRAGMENT_SHADER, fragmentShader],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
};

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
  return { stage: stage ?? 0, strength };
};

/**
 * One set of points that rearranges into each skill as you scroll: a valley,
 * a monolith splitting into services, a search space, and the harness loop.
 * Purely decorative; without WebGL the page is simply black.
 */
export const SkillField = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext('webgl', {
      antialias: true,
      powerPreference: 'low-power',
    });
    const program = gl && createProgram(gl);
    if (!canvas || !gl || !program) return;

    gl.useProgram(program);
    Object.entries(buildShapes()).forEach(([name, data]) => {
      const location = gl.getAttribLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(
        location,
        data.length / POINTS,
        gl.FLOAT,
        false,
        0,
        0
      );
    });
    const lines = buildLines();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, lines, gl.STATIC_DRAW);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    const uniform = (name: string, ...values: number[]) => {
      const location = gl.getUniformLocation(program, name);
      if (values.length === 2) gl.uniform2f(location, values[0], values[1]);
      else gl.uniform1f(location, values[0]);
    };

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isStill = () =>
      reduced.matches || document.documentElement.dataset.motion === 'off';

    let frame = 0;
    let time = 8;
    let last = 0;
    let shown = readScroll();
    const pointer = { x: 0, y: 0 };
    const eased = { x: 0, y: 0 };

    const draw = (now: number) => {
      frame = 0;
      const still = isStill();
      const delta = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      const target = readScroll();
      if (still) {
        // No travel between shapes: show the nearest one, at rest
        shown = { ...target, stage: Math.round(target.stage) };
      } else {
        time += delta;
        const ease = 1 - Math.exp(-delta * 6);
        shown.stage += (target.stage - shown.stage) * ease;
        shown.strength += (target.strength - shown.strength) * ease;
        eased.x += (pointer.x - eased.x) * ease;
        eased.y += (pointer.y - eased.y) * ease;
      }

      const aspect = canvas.width / canvas.height;
      const isWide = aspect > 1.1;
      uniform('stage', shown.stage);
      uniform('strength', shown.strength);
      uniform('time', time);
      uniform('aspect', aspect);
      uniform('pointer', eased.x, eased.y);
      // Beside the heading on wide screens, above it on narrow ones
      if (isWide) uniform('shift', Math.min(aspect * 0.42, 0.85), 0.05);
      else uniform('shift', 0, 0.38);
      const scale = isWide ? 2 : Math.max(aspect * 2.1, 0.9);
      uniform('scale', scale);

      gl.clear(gl.COLOR_BUFFER_BIT);
      uniform('lines', 1);
      if (shown.stage < 1 || shown.stage > 3) {
        gl.drawElements(gl.LINES, lines.length, gl.UNSIGNED_SHORT, 0);
      }
      uniform('lines', 0);
      gl.drawArrays(gl.POINTS, 0, POINTS);
      if (!still && !document.hidden) request();
    };

    const request = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio, 1.5);
      canvas.width = canvas.clientWidth * ratio;
      canvas.height = canvas.clientHeight * ratio;
      gl.viewport(0, 0, canvas.width, canvas.height);
      request();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    };

    resize();
    const motionChange = new MutationObserver(request);
    motionChange.observe(document.documentElement, {
      attributeFilter: ['data-motion'],
    });
    reduced.addEventListener('change', request);
    document.addEventListener('visibilitychange', request);
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', move, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      motionChange.disconnect();
      reduced.removeEventListener('change', request);
      document.removeEventListener('visibilitychange', request);
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', move);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden='true'
      className='pointer-events-none fixed inset-0 -z-10 h-lvh w-full'
    />
  );
};
