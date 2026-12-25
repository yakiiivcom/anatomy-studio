// First-visit hints. Each line disappears once the visitor has done it with the
// real controls. This file holds the rules, without any DOM or React state.
import { __, getLanguage } from './i18n/index.ts';

export type HintId = 'turn' | 'select' | 'inside' | 'back';
export const HINTS: HintId[] = ['turn', 'select', 'inside', 'back'];

export type HintState = {
  /** Increases when the visitor turns the body. */
  turns: number;
  /** The selected structure, if any. */
  chosen?: string;
  /** One system is showing by itself. */
  solo: boolean;
  /** The systems list applies: no region, diagram or CT skeleton is open. */
  whole: boolean;
  /** The systems list is open beside the body. */
  listOpen: boolean;
  /** A Show all button is on screen. */
  canShowAll: boolean;
};

export type HintProgress = { done: HintId[]; last?: Pick<HintState, 'turns' | 'chosen'> };
export const freshHints: HintProgress = { done: [] };

/** Records what the visitor has just done, in any order. */
export function followHints(now: HintProgress, state: HintState): HintProgress {
  const { turns, chosen } = state;
  const last = now.last ?? { turns, chosen };
  const did: Record<HintId, boolean> = {
    turn: turns > last.turns,
    select: !!chosen && chosen !== last.chosen,
    inside: state.solo,
    back: now.done.includes('inside') && !state.solo,
  };
  const done = HINTS.filter((id) => now.done.includes(id) || did[id]);
  if (now.last && done.length === now.done.length && turns === last.turns && chosen === last.chosen) return now;
  return { done, last: { turns, chosen } };
}

/** The hint to show, or undefined while its control is not on screen. */
export function currentHint({ done }: HintProgress, state: HintState): HintId | undefined {
  if (state.solo) return state.canShowAll ? 'back' : undefined;
  const next = HINTS.find((id) => !done.includes(id));
  return next === 'inside' && !state.whole ? undefined : next;
}

/** `keys` is the wording for someone using a keyboard. */
export function hintText(id: HintId, listOpen: boolean, lang: string = getLanguage()): { act: string; keys?: string } {
  switch (id) {
    case 'turn':
      return {
        act: __('Drag to turn the body', undefined, lang),
        keys: __('Press the arrow keys to turn the body', undefined, lang),
      };
    case 'select':
      return {
        act: __('Select any part to read about it', undefined, lang),
        keys: __('Press / to find a part by name', undefined, lang),
      };
    case 'inside':
      return listOpen
        ? { act: __('To look inside, choose Heart under Systems', undefined, lang) }
        : {
            act: __('To look inside, open Layers, then Heart', undefined, lang),
            keys: __('Press L for Layers, then choose Heart', undefined, lang),
          };
    case 'back':
      return { act: __('Choose Show all to bring the body back', undefined, lang) };
  }
}

/** Addresses that open something specific. They never start the hints. */
export const sharedParams = [
  'structure', 'spotter', 'region', 'practical', 'course', 'compare', 'model', 'layout',
  'lab', 'block', 'ear', 'track', 'practice', 'round', 'quiz', 'isolate',
];
export const plainVisit = (params: URLSearchParams) => !sharedParams.some((key) => params.has(key));
