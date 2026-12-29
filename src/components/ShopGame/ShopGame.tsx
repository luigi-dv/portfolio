'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

import type { Visit } from './Traffic';
import type { Machine, Status } from './machine';

import { Traffic } from './Traffic';
import { startMachine } from './machine';

const TICK_MS = 1200;
const MAX_LINES = 150;
const MAX_LINE_LENGTH = 200;

type LineKind = 'command' | 'output' | 'error' | 'notice';

interface Line {
  id: number;
  kind: LineKind;
  text: string;
}

const lineStyle: Record<LineKind, string> = {
  command: 'text-foreground',
  error: 'text-soft',
  notice: 'text-waiting',
  output: 'text-muted-foreground',
};

const WELCOME = [
  'You are on the server of a small shoe shop. Something is wrong.',
  "Type 'help', or start with 'cat notes.txt'.",
];

const isMotionOff = () =>
  document.documentElement.dataset.motion === 'off' ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const button =
  'inline-flex min-h-12 items-center justify-center rounded-full border border-primary bg-primary px-6 font-mono text-sm uppercase tracking-[0.06em] text-primary-foreground transition-colors hover:bg-primary/85 disabled:opacity-40';

const goals = (status: Status): [string, boolean, string][] => [
  [
    'Passwords',
    status.passwordsSafe,
    status.passwordsSafe ? 'Safe' : 'Someone is guessing them',
  ],
  [
    'Server',
    status.serverClean,
    status.serverClean ? 'Clean' : 'Something runs that should not',
  ],
  [
    'Customers',
    status.shopOpen,
    status.shopOpen ? 'Can shop' : 'Are being turned away',
  ],
];

const verdict = ({ totals }: Status) =>
  totals.turnedAway === 0
    ? 'The shop is safe, and no customer noticed a thing.'
    : `The shop is safe. ${totals.turnedAway} customer ${totals.turnedAway === 1 ? 'request was' : 'requests were'} turned away along the way.`;

/**
 * A simulated server with a terminal. The machine is written in Rust and runs
 * here in the browser as WebAssembly, so what is typed never leaves the page.
 */
export const ShopGame = () => {
  const [phase, setPhase] = useState<'idle' | 'loading' | 'failed' | 'on'>(
    'idle'
  );
  const [status, setStatus] = useState<Status>();
  const [lines, setLines] = useState<Line[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [folder, setFolder] = useState('~');
  const [input, setInput] = useState('');
  const machine = useRef<Machine>(null);
  const history = useRef<string[]>([]);
  /** Position in the history, counted back from the newest */
  const recalled = useRef(0);
  const nextId = useRef(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);

  const isOver = status?.isOver ?? false;
  const isRunning = phase === 'on' && !isOver;

  const print = useCallback((kind: LineKind, texts: string[]) => {
    if (texts.length === 0) return;
    const added = texts.map((text) => ({ id: nextId.current++, kind, text }));
    setLines((current) => [...current, ...added].slice(-MAX_LINES));
  }, []);

  const start = async () => {
    setPhase('loading');
    try {
      machine.current = await startMachine();
    } catch {
      setPhase('failed');
      return;
    }
    history.current = [];
    recalled.current = 0;
    setLines([]);
    setVisits([]);
    setInput('');
    setFolder('~');
    print('output', WELCOME);
    setStatus(machine.current.status);
    setPhase('on');
    panelRef.current?.focus({ preventScroll: true });
  };

  const run = (line: string) => {
    if (!machine.current || !isRunning) return;
    try {
      const reply = machine.current.run(line);
      if (reply.isClear) setLines([]);
      else {
        print('command', [`${folder} $ ${line}`]);
        print(reply.isError ? 'error' : 'output', reply.lines);
      }
      setFolder(reply.folder);
      setStatus(reply.status);
    } catch {
      setPhase('failed');
    }
    if (line.trim()) history.current.push(line);
    recalled.current = 0;
    setInput('');
  };

  // Time passes on the machine only while somebody can see it
  useEffect(() => {
    if (!isRunning) return;
    let isVisible = true;
    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
    });
    if (panelRef.current) observer.observe(panelRef.current);
    const timer = setInterval(() => {
      if (!machine.current || !isVisible || document.hidden) return;
      try {
        const tick = machine.current.tick();
        setStatus(tick.status);
        print('notice', tick.notices);
        if (isMotionOff()) {
          setVisits([]);
          return;
        }
        const gap = TICK_MS / tick.requests.length;
        const arrived = tick.requests.map((request, i) => ({
          ...request,
          delay: Math.round(i * gap),
          id: nextId.current++,
        }));
        setVisits((current) => [...current, ...arrived]);
      } catch {
        setPhase('failed');
      }
    }, TICK_MS);
    return () => {
      clearInterval(timer);
      observer.disconnect();
    };
  }, [isRunning, print]);

  useEffect(() => {
    const screen = screenRef.current;
    if (screen) screen.scrollTop = screen.scrollHeight;
  }, [lines]);

  useEffect(() => {
    if (isOver) panelRef.current?.focus({ preventScroll: true });
  }, [isOver]);

  const recall = (event: React.KeyboardEvent) => {
    const step = { ArrowDown: -1, ArrowUp: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const { length } = history.current;
    recalled.current = Math.min(length, Math.max(0, recalled.current + step));
    setInput(history.current[length - recalled.current] ?? '');
  };

  const leave = useCallback((id: number) => {
    setVisits((current) => current.filter((visit) => visit.id !== id));
  }, []);

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      role='group'
      aria-label='The shop is under attack, a game with a simulated server'
      className='panel not-prose my-10 overflow-hidden p-5 font-normal text-foreground focus-visible:ring-0 focus-visible:ring-offset-0 sm:p-8'
    >
      <p className='subtitle'>The shop is under attack</p>

      <div
        className={cn(
          phase === 'on' &&
            'sm:grid sm:grid-cols-[3fr_2fr] sm:items-center sm:gap-6'
        )}
      >
        <Traffic visits={visits} onLeave={leave} />
        {phase === 'on' && status && (
          <div>
            <p className='flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground'>
              <span className='flex items-center gap-2'>
                <span className='size-2.5 rounded-sm bg-waiting' />
                Attack
              </span>
              <span className='flex items-center gap-2'>
                <span className='size-2.5 rounded-sm bg-foreground' />
                Customer
              </span>
            </p>
            <dl className='mt-4 grid gap-3 border-y py-4 sm:gap-4'>
              {goals(status).map(([name, isGood, text]) => (
                <div
                  key={name}
                  className='flex items-baseline justify-between gap-4 sm:block'
                >
                  <dt className='text-sm text-muted-foreground'>{name}</dt>
                  <dd
                    className={cn(
                      'text-right text-base text-pretty sm:text-left',
                      isGood ? 'text-foreground' : 'text-waiting'
                    )}
                  >
                    {text}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      {phase !== 'on' && (
        <>
          <p className='text-[17px] text-pretty text-soft'>
            {phase === 'failed'
              ? 'The simulated server stopped working. The rest of the page is fine without it.'
              : 'The same shop, but now you are on its server. Find out what is wrong, stop it, and keep the shop open for customers while you do. You can type commands or use the buttons.'}
          </p>
          <button
            className={cn(button, 'mt-6')}
            disabled={phase === 'loading'}
            onClick={start}
          >
            {phase === 'loading'
              ? 'Starting…'
              : phase === 'failed'
                ? 'Try again'
                : 'Start the server'}
          </button>
        </>
      )}

      {phase === 'on' && status && (
        <>
          {isOver && (
            <div className='mt-6'>
              <p className='text-[17px] text-pretty' role='status'>
                {verdict(status)}
              </p>
              <p className='mt-3 text-[17px] text-pretty text-soft'>
                Both problems had a fix that looks right and doesn&apos;t last.
                Blocking the address works until the attacker takes another one.
                Stopping the strange program works until someone starts it again
                through the port that was left open.
              </p>
              <dl className='mt-5 flex flex-wrap gap-x-10 gap-y-4'>
                {(
                  [
                    [status.totals.guessesStopped, 'guesses stopped'],
                    [status.totals.guessesIn, 'guesses that got through'],
                    [status.totals.commands, 'commands'],
                  ] as const
                ).map(([value, label]) => (
                  <div key={label} className='flex flex-col-reverse gap-0.5'>
                    <dt className='text-sm text-muted-foreground'>{label}</dt>
                    <dd className='font-display text-3xl font-light tracking-tight'>
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
              <button className={cn(button, 'mt-6')} onClick={start}>
                Play again
              </button>
            </div>
          )}

          <div
            ref={screenRef}
            tabIndex={0}
            role='log'
            aria-label='Terminal'
            className='mt-6 h-72 overflow-y-auto overscroll-contain rounded-xl bg-background p-4 font-mono text-[13px] leading-relaxed'
          >
            {lines.map(({ id, kind, text }) => (
              <p
                key={id}
                className={cn(
                  'min-h-[1lh] whitespace-pre-wrap break-words',
                  lineStyle[kind]
                )}
              >
                {text}
              </p>
            ))}
          </div>

          {!isOver && (
            <>
              <form
                className='mt-3 flex items-center gap-3 rounded-xl border bg-background px-4 focus-within:border-primary'
                onSubmit={(event) => {
                  event.preventDefault();
                  run(input);
                }}
              >
                <span
                  className='shrink-0 font-mono text-sm text-muted-foreground'
                  aria-hidden='true'
                >
                  {folder} $
                </span>
                <input
                  aria-label='Command'
                  autoCapitalize='none'
                  autoComplete='off'
                  autoCorrect='off'
                  className='min-h-12 w-full min-w-0 bg-transparent font-mono text-base outline-none focus-visible:ring-0 focus-visible:ring-offset-0'
                  enterKeyHint='go'
                  maxLength={MAX_LINE_LENGTH}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={recall}
                  spellCheck={false}
                  value={input}
                />
              </form>
              <div
                className='mt-3 flex flex-wrap gap-2'
                role='group'
                aria-label='Suggested commands'
              >
                {status.suggestions.map((command) => (
                  <button
                    key={command}
                    className='min-h-11 rounded-full border border-foreground/40 px-4 font-mono text-[13px] transition-colors hover:bg-foreground/10'
                    onClick={() => run(command)}
                  >
                    {command}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};
