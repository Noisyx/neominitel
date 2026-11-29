// neominitel-plus requirement 2: classroom broadcast ("mode salle"). Pure rule, no DOM.
// In Serveur mode with the toggle on, the page on screen is sent again (Répétition, identical
// bytes) BROADCAST_GAP_MS after it has finished playing, so every phone in the room listening in
// Écoute mode can receive it and vote across passes.
import type { LineMode } from './screens/ModeBar';

/** Silence between two passes of the broadcast loop. */
export const BROADCAST_GAP_MS = 1500;

export interface BroadcastContext {
  readonly on: boolean;
  readonly mode: LineMode;
  readonly session: 'start' | 'connecting' | 'online';
  /** Id of the transmission currently playing (incremented by every new transmission or stop). */
  readonly currentTxId: number;
}

/**
 * True when the block that just finished playing should trigger the next pass: it is the final
 * block of the current transmission, in Serveur mode, online, with the broadcast toggle on.
 * The app checks the rule again when the gap timer fires, with the context of that moment, so a
 * key press, a new page, a mode switch or a disconnect in between cancels the repeat.
 */
export function shouldRepeatBroadcast(ctx: BroadcastContext, endedTxId: number, isFinalBlock: boolean): boolean {
  return ctx.on && ctx.mode === 'Serveur' && ctx.session === 'online' && isFinalBlock && endedTxId === ctx.currentTxId;
}
