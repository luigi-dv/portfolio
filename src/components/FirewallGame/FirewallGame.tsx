'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

import type { Decision, Round, Score } from './api';

import { Lane } from './Lane';
import { dealRound, scoreRound } from './api';

/** Time to decide: the first request is slow, the last one is not */
const FIRST_LIMIT_MS = 7000;
const FASTER_BY_MS = 250;
const LEAVE_MS = 450;

type State =
  | { name: 'idle' }
  | { name: 'loading' }
  | { name: 'playing'; round: Round; decisions: Decision[] }
  | { name: 'scoring'; round: Round; decisions: Decision[] }
  | { name: 'done'; round: Round; decisions: Decision[]; score: Score }
  /** `round` is set when only the scoring failed, so nothing is lost */
  | { name: 'failed'; round?: Round; decisions: Decision[] };

const isMotionOff = () =>
  document.documentElement.dataset.motion === 'off' ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const button =
  'inline-flex min-h-12 items-center justify-center gap-3 rounded-full border px-6 font-mono text-sm uppercase tracking-[0.06em] transition-colors disabled:opacity-40';
const primary = cn(
  button,
  'border-primary bg-primary text-primary-foreground hover:bg-primary/85'
);
const secondary = cn(button, 'border-foreground/40 hover:bg-foreground/10');

const summary = ({ attacks, stopped, visitors, welcomed }: Score) => {
  if (stopped === attacks && welcomed === visitors)
    return 'A perfect round. Nothing bad got in, and nobody was turned away.';
  if (stopped === 0)
    return 'Everything that wanted to get in got in. A gate that never closes is only decoration.';
  if (welcomed === 0)
    return 'Nothing got in, customers included. A shop that blocks everyone is also down.';
  if (stopped === attacks)
    return 'Every attack was stopped, but some real visitors were turned away too.';
  if (welcomed === visitors)
    return 'Every visitor got in, and so did some of the attacks.';
  return 'Some attacks got in and some visitors were turned away. Real firewalls live with the same trade.';
};

const outcome = (decision: Decision, isCorrect: boolean, isAttack: boolean) => {
  const kind = isAttack ? 'an attack' : 'a real visitor';
  if (decision === 'missed')
    return `${isCorrect ? 'Lucky' : 'Wrong'}. You ran out of time and it got in. It was ${kind}.`;
  const action = decision === 'block' ? 'blocked' : 'allowed';
  return `${isCorrect ? 'Right' : 'Wrong'}. You ${action} it, and it was ${kind}.`;
};

/**
 * A round of twelve requests on their way to a server: allow or block each
 * one before it arrives. The Rust API deals the round and scores it, and the
 * reasons only come back with the score.
 */
export const FirewallGame = () => {
  const [state, setState] = useState<State>({ name: 'idle' });
  const [isTimed, setIsTimed] = useState(true);
  const [isAway, setIsAway] = useState(false);
  const [leaving, setLeaving] = useState<{
    decision: Decision;
    progress: number;
  }>();
  const startedAt = useRef(0);
  const panelRef = useRef<HTMLDivElement>(null);

  const isPlaying = state.name === 'playing';
  const index = isPlaying ? state.decisions.length : 0;
  const card = isPlaying ? state.round.cards[index] : undefined;
  const limit = isTimed ? FIRST_LIMIT_MS - index * FASTER_BY_MS : null;

  const finish = useCallback(async (round: Round, decisions: Decision[]) => {
    setState({ decisions, name: 'scoring', round });
    try {
      const score = await scoreRound(round.seed, decisions);
      setState({ decisions, name: 'done', round, score });
      panelRef.current?.focus();
    } catch {
      setState({ decisions, name: 'failed', round });
    }
  }, []);

  const start = async (timed: boolean) => {
    // Without motion there is no way to see the time running out
    setIsTimed(timed && !isMotionOff());
    setLeaving(undefined);
    setState({ name: 'loading' });
    try {
      const round = await dealRound();
      setState({ decisions: [], name: 'playing', round });
      panelRef.current?.focus();
    } catch {
      setState({ decisions: [], name: 'failed' });
    }
  };

  const decide = useCallback(
    (decision: Decision) => {
      if (!isPlaying || leaving) return;
      const elapsed = performance.now() - startedAt.current;
      const progress = limit === null ? 1 : Math.min(1, elapsed / limit);
      setLeaving({ decision, progress });
    },
    [isPlaying, leaving, limit]
  );

  // The clock of one request. Leaving the tab stops it; coming back restarts it
  useEffect(() => {
    if (!isPlaying || leaving || isAway) return;
    startedAt.current = performance.now();
    if (limit === null) return;
    const timer = setTimeout(() => decide('missed'), limit);
    return () => clearTimeout(timer);
  }, [decide, index, isAway, isPlaying, leaving, limit]);

  // Lets the request leave the lane before the next one enters
  useEffect(() => {
    if (state.name !== 'playing' || !leaving) return;
    const timer = setTimeout(() => {
      const decisions = [...state.decisions, leaving.decision];
      setLeaving(undefined);
      if (decisions.length < state.round.cards.length)
        setState({ ...state, decisions });
      else finish(state.round, decisions);
    }, LEAVE_MS);
    return () => clearTimeout(timer);
  }, [finish, leaving, state]);

  useEffect(() => {
    if (!isPlaying) return;
    const visibility = () => setIsAway(document.hidden);
    const press = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey)
        return;
      if (event.key === 'ArrowLeft') decide('block');
      else if (event.key === 'ArrowRight') decide('allow');
      else return;
      event.preventDefault();
    };
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('keydown', press);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('keydown', press);
    };
  }, [decide, isPlaying]);

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      role='group'
      aria-label='Be the firewall, a small game'
      className='panel not-prose my-10 focus-visible:ring-0 focus-visible:ring-offset-0 overflow-hidden p-5 font-normal text-foreground sm:p-8'
    >
      <div className='flex items-baseline justify-between gap-4'>
        <p className='subtitle'>Be the firewall</p>
        {isPlaying && (
          <p className='label text-muted-foreground'>
            {index + 1} / {state.round.cards.length}
          </p>
        )}
      </div>

      {state.name !== 'done' && (
        <Lane
          isEmpty={!isPlaying || isAway}
          leaving={leaving}
          limit={limit}
          packetKey={index}
        />
      )}

      {state.name === 'idle' && (
        <>
          <p className='text-[17px] text-pretty text-soft'>
            You are guarding a small online shop. Twelve requests are on their
            way to the server. Let the customers in, keep the attacks out, and
            decide before each one arrives.
          </p>
          <div className='mt-6 flex flex-wrap gap-3'>
            <button className={primary} onClick={() => start(true)}>
              Start
            </button>
            <button className={secondary} onClick={() => start(false)}>
              Play without a timer
            </button>
          </div>
        </>
      )}

      {(state.name === 'loading' || state.name === 'scoring') && (
        <p className='text-[17px] text-soft' role='status'>
          {state.name === 'loading'
            ? 'Opening the shop…'
            : 'Checking what got through…'}
        </p>
      )}

      {card && (
        <>
          <div className='min-h-[8.5rem] sm:min-h-[6.5rem]' aria-live='polite'>
            <p className='break-words font-mono text-base text-waiting sm:text-lg'>
              {card.request}
            </p>
            <p className='mt-2 text-[17px] text-pretty text-soft'>
              {card.clue}
            </p>
          </div>
          <div className='mt-4 grid grid-cols-2 gap-3'>
            <button
              className={secondary}
              onClick={() => decide('block')}
              aria-disabled={Boolean(leaving)}
            >
              <span className='max-sm:hidden' aria-hidden='true'>
                ←
              </span>
              Block
            </button>
            <button
              className={primary}
              onClick={() => decide('allow')}
              aria-disabled={Boolean(leaving)}
            >
              Allow
              <span className='max-sm:hidden' aria-hidden='true'>
                →
              </span>
            </button>
          </div>
        </>
      )}

      {state.name === 'failed' && (
        <div role='alert'>
          <p className='text-[17px] text-pretty text-soft'>
            {state.round
              ? 'The server could not score your round. Your answers are still here.'
              : 'The game server did not answer. The rest of the page works without it.'}
          </p>
          <button
            className={cn(primary, 'mt-6')}
            onClick={() =>
              state.round
                ? finish(state.round, state.decisions)
                : start(isTimed)
            }
          >
            Try again
          </button>
        </div>
      )}

      {state.name === 'done' && (
        <>
          <dl className='mt-6 flex flex-wrap gap-x-10 gap-y-4'>
            {[
              [
                `${state.score.stopped} of ${state.score.attacks}`,
                'attacks stopped',
              ],
              [
                `${state.score.welcomed} of ${state.score.visitors}`,
                'visitors let in',
              ],
            ].map(([value, label]) => (
              <div key={label} className='flex flex-col-reverse gap-0.5'>
                <dt className='text-sm text-muted-foreground'>{label}</dt>
                <dd className='font-display text-3xl font-light tracking-tight'>
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <p className='mt-5 text-[17px] text-pretty text-soft'>
            {summary(state.score)}
          </p>
          <button
            className={cn(primary, 'mt-6')}
            onClick={() => start(isTimed)}
          >
            Play again
          </button>
          <ol className='mt-8'>
            {state.score.verdicts.map((verdict, i) => (
              <li key={i} className='border-t py-4'>
                <p className='break-words font-mono text-sm'>
                  {state.round.cards[i].request}
                </p>
                <p className='mt-1 text-sm text-muted-foreground'>
                  {state.round.cards[i].clue}
                </p>
                <p className='mt-2 text-base text-pretty text-soft'>
                  <span className='font-medium text-foreground'>
                    {outcome(
                      state.decisions[i],
                      verdict.isCorrect,
                      verdict.isAttack
                    )}
                  </span>{' '}
                  {verdict.reason}
                </p>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
};
