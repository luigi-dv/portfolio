/** What the simulated server answers; the types mirror adapters/shell/view.rs in rust/shop/src */
export interface Status {
  passwordsSafe: boolean;
  serverClean: boolean;
  shopOpen: boolean;
  isOver: boolean;
  totals: {
    served: number;
    turnedAway: number;
    guessesIn: number;
    guessesStopped: number;
    commands: number;
  };
  rules: string[];
  suggestions: string[];
}

export interface Passage {
  isAttack: boolean;
  isLetIn: boolean;
}

export interface Tick {
  requests: Passage[];
  notices: string[];
  status: Status;
}

export interface Reply {
  lines: string[];
  isError: boolean;
  isClear: boolean;
  folder: string;
  status: Status;
}

/** Functions of rust/shop/src/adapters/wasm.rs. The first three return a length. */
interface Exports {
  boot: (seed: number) => number;
  next_tick: () => number;
  run_line: () => number;
  write_byte: (byte: number) => void;
  read_byte: (index: number) => number;
}

export interface Machine {
  status: Status;
  tick: () => Tick;
  run: (line: string) => Reply;
}

/** Downloads the machine and starts it. Nothing is loaded before this. */
export const startMachine = async (): Promise<Machine> => {
  const response = await fetch(new URL('./shop.wasm', import.meta.url));
  if (!response.ok) throw new Error(`shop.wasm: ${response.status}`);
  const { instance } = await WebAssembly.instantiate(
    await response.arrayBuffer()
  );
  const machine = instance.exports as unknown as Exports;

  const read = <T>(length: number): T => {
    const bytes = Uint8Array.from({ length }, (_, i) => machine.read_byte(i));
    return JSON.parse(new TextDecoder().decode(bytes));
  };

  return {
    run: (line) => {
      new TextEncoder().encode(line).forEach((byte) => {
        machine.write_byte(byte);
      });
      return read<Reply>(machine.run_line());
    },
    status: read<Status>(
      machine.boot(crypto.getRandomValues(new Uint32Array(1))[0])
    ),
    tick: () => read<Tick>(machine.next_tick()),
  };
};
