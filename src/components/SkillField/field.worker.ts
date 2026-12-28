import type { FieldInput, FieldUpdate } from './renderer';

import { createRenderer } from './renderer';

export type FieldMessage =
  { canvas: OffscreenCanvas; input: FieldInput } | { update: FieldUpdate };

let renderer: ReturnType<typeof createRenderer> = null;

self.onmessage = ({ data }: MessageEvent<FieldMessage>) => {
  if ('canvas' in data) renderer = createRenderer(data.canvas, data.input);
  else renderer?.update(data.update);
};
