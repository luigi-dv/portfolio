import { fragmentShader, vertexShader } from './shaders';
import { buildLines, buildShapes, POINTS } from './shapes';

/** Everything the scene needs to know about the page */
export interface FieldInput {
  /** Drawing buffer size, in device pixels */
  width: number;
  height: number;
  /** Which shape to show */
  stage: number;
  strength: number;
  pointerX: number;
  pointerY: number;
  /** Motion is reduced or switched off */
  isStill: boolean;
  isHidden: boolean;
}

export type FieldUpdate = Partial<FieldInput>;

/** The idle drift is slow, so half the usual frame rate looks the same */
const IDLE_FRAME_MS = 30;
const SETTLED = 0.002;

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

const getContext = (canvas: HTMLCanvasElement | OffscreenCanvas) => {
  const options = { antialias: true, powerPreference: 'low-power' } as const;
  // The union of both canvas types has no common getContext signature
  const get = (extra?: WebGLContextAttributes) =>
    (canvas as HTMLCanvasElement).getContext('webgl', { ...options, ...extra });
  const fast = get({ failIfMajorPerformanceCaveat: true });
  return { gl: fast ?? get(), isSlow: !fast };
};

/**
 * Draws the scene and keeps it moving. It never touches the page, so it runs
 * the same in a worker and on the main thread.
 */
export const createRenderer = (
  canvas: HTMLCanvasElement | OffscreenCanvas,
  input: FieldInput
) => {
  const { gl, isSlow } = getContext(canvas);
  const program = gl && createProgram(gl);
  if (!gl || !program) return null;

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

  const locations = new Map<string, WebGLUniformLocation | null>();
  const uniform = (name: string, ...values: number[]) => {
    if (!locations.has(name)) {
      locations.set(name, gl.getUniformLocation(program, name));
    }
    const location = locations.get(name) ?? null;
    if (values.length === 2) gl.uniform2f(location, values[0], values[1]);
    else gl.uniform1f(location, values[0]);
  };

  let frame = 0;
  let time = 8;
  let last = 0;
  let isSettled = false;
  const shown = {
    stage: input.stage,
    strength: input.strength,
    x: 0,
    y: 0,
  };

  const draw = (now: number) => {
    frame = 0;
    // Drawn by the CPU, a moving scene would slow the whole device down
    const isStill = input.isStill || isSlow;
    if (!isStill && isSettled && now - last < IDLE_FRAME_MS) return request();

    const delta = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    if (isStill) {
      // No travel between shapes
      shown.stage = input.stage;
      shown.strength = input.strength;
    } else {
      time += delta;
      const ease = 1 - Math.exp(-delta * 6);
      const gaps = {
        stage: input.stage - shown.stage,
        strength: input.strength - shown.strength,
        x: input.pointerX - shown.x,
        y: input.pointerY - shown.y,
      };
      // Slower than the rest, so the points are seen travelling
      shown.stage += gaps.stage * (1 - Math.exp(-delta * 3));
      shown.strength += gaps.strength * ease;
      shown.x += gaps.x * ease;
      shown.y += gaps.y * ease;
      isSettled = Object.values(gaps).every((gap) => Math.abs(gap) < SETTLED);
    }

    const aspect = canvas.width / canvas.height;
    const isWide = aspect > 1.1;
    uniform('stage', shown.stage);
    uniform('strength', shown.strength);
    uniform('time', time);
    uniform('aspect', aspect);
    uniform('pointer', shown.x, shown.y);
    // Beside the heading on wide screens, above it on narrow ones
    if (isWide) uniform('shift', Math.min(aspect * 0.42, 0.85), 0.05);
    else uniform('shift', 0, 0.38);
    uniform('scale', isWide ? 2 : Math.max(aspect * 2.1, 0.9));

    gl.clear(gl.COLOR_BUFFER_BIT);
    uniform('lines', 1);
    if (shown.stage < 1 || shown.stage > 3) {
      gl.drawElements(gl.LINES, lines.length, gl.UNSIGNED_SHORT, 0);
    }
    uniform('lines', 0);
    gl.drawArrays(gl.POINTS, 0, POINTS);
    if (!isStill && !input.isHidden) request();
  };

  const request = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };
  const resize = () => {
    canvas.width = input.width;
    canvas.height = input.height;
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  resize();
  request();

  return {
    stop: () => cancelAnimationFrame(frame),
    update: (update: FieldUpdate) => {
      Object.assign(input, update);
      if (update.width || update.height) resize();
      isSettled = false;
      request();
    },
  };
};
