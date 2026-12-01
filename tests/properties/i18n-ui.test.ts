// neominitel i18n spec, property I10: the English interface has no French-only text.
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  classifyCaptureError,
  evaluateRawAudioSettings,
  startMicrophoneCapture,
} from '../../src/audio/capture';
import { audioFileToWav, DECODE_ANY_ERROR_EN, DECODE_ANY_ERROR_FR } from '../../src/audio/decode-any';
import { WAV_ERROR_REASONS } from '../../src/modem';
import { formatModemErrorFr, formatPageErrorFr, formatWavErrorReasonFr } from '../../src/ui/errors';
import { LangProvider, type Lang } from '../../src/ui/i18n';
import { BroadcastPanel } from '../../src/ui/screens/BroadcastPanel';
import { FileDrop, FileModeBar, INITIAL_FILE_MODE_STATE } from '../../src/ui/screens/FileDrop';
import { MicPermission } from '../../src/ui/screens/MicPermission';
import { ModeBar } from '../../src/ui/screens/ModeBar';
import { SimControls } from '../../src/ui/screens/SimControls';
import { StartScreen } from '../../src/ui/screens/StartScreen';
import { QualityReadout } from '../../src/ui/hud/QualityReadout';
import { VotePanel } from '../../src/ui/hud/VotePanel';
import { DEFAULT_SIM_PARAMS } from '../../src/workers/protocol';

const FRENCH_ACCENTS = /[éèêëàâçùûôîïü«»œ]/i;
const FRENCH_WORDS = [
  'le', 'la', 'les', 'des', 'du', 'une', 'est', 'pas', 'avec', 'pour', 'sur', 'sans', 'dans', 'votre',
  'vos', 'fichier', 'erreur', 'écoute', 'activé', 'désactivé', 'refusée',
  'aucun', 'impossible', 'ouvrir', 'navigateur', 'autorisation', 'réseau', 'échec',
];
const FRENCH_WORD_RE = new RegExp(`(^|[^\\p{L}])(${FRENCH_WORDS.join('|')})(?![\\p{L}])`, 'iu');

/** Text nodes plus the text attributes a user (or screen reader) can read. */
function visibleText(html: string): string {
  const attrs = [...html.matchAll(/\s(?:aria-label|title|placeholder|alt)="([^"]*)"/g)].map((m) => m[1]);
  const text = html.replace(/<[^>]*>/g, ' ');
  return `${text} ${attrs.join(' ')}`.replace(/&#x27;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
}

function expectEnglish(text: string): void {
  expect(text.length).toBeGreaterThan(0);
  expect(text, `accent in: ${text}`).not.toMatch(FRENCH_ACCENTS);
  const m = FRENCH_WORD_RE.exec(text);
  expect(m, `French word "${m?.[2]}" in: ${text}`).toBeNull();
}

function render(lang: Lang, el: ReactElement): string {
  return renderToStaticMarkup(createElement(LangProvider, { lang, children: el }));
}

const noop = (): void => undefined;

function screens(): Record<string, ReactElement> {
  const loaded = { ...INITIAL_FILE_MODE_STATE, status: 'done' as const, fileName: 'a.wav', progressPct: 100 };
  const failed = { ...INITIAL_FILE_MODE_STATE, status: 'error' as const, fileName: 'a.wav' };
  const fileProps = {
    hasLoadedBuffer: true,
    onSelectWavFile: noop,
    onToggleRealtime: noop,
    onReplayFast: noop,
    onReplayRealtime: noop,
    onStopPlayback: noop,
  };
  const out: Record<string, ReactElement> = {
    'ModeBar': createElement(ModeBar, { mode: 'Seul', onSelectMode: noop }),
    'StartScreen Seul': createElement(StartScreen, { onConnect: noop }),
    'StartScreen Serveur': createElement(StartScreen, { mode: 'Serveur', onConnect: noop }),
    'MicPermission off': createElement(MicPermission, { micState: 'off', onRequestMic: noop, onFallbackSeul: noop }),
    'MicPermission asking': createElement(MicPermission, { micState: 'asking', onRequestMic: noop, onFallbackSeul: noop }),
    'MicPermission denied': createElement(MicPermission, { micState: 'denied', onRequestMic: noop, onFallbackSeul: noop }),
    'FileDrop': createElement(FileDrop, { fileState: INITIAL_FILE_MODE_STATE, onSelectWavFile: noop, onToggleRealtime: noop }),
    'FileModeBar idle': createElement(FileModeBar, { ...fileProps, fileState: INITIAL_FILE_MODE_STATE }),
    'FileModeBar done': createElement(FileModeBar, { ...fileProps, fileState: loaded }),
    'FileModeBar error': createElement(FileModeBar, { ...fileProps, fileState: failed }),
    'SimControls': createElement(SimControls, { sim: DEFAULT_SIM_PARAMS, canReplay: true, onChangeSim: noop, onReplaySeeded: noop }),
    'QualityReadout': createElement(QualityReadout, { cps: 120, parityErrors: 0, framingErrors: 0 }),
    'VotePanel off': createElement(VotePanel, { voteOn: false, summary: null }),
    'VotePanel on': createElement(VotePanel, {
      voteOn: true,
      summary: { pageId: 'x', receptions: 3, unresolved: 1, lastReceptionErrors: 4 },
    }),
    'BroadcastPanel off': createElement(BroadcastPanel, { on: false, passes: 0, siteUrl: 'https://example.org/', onToggle: noop }),
    'BroadcastPanel on': createElement(BroadcastPanel, { on: true, passes: 2, siteUrl: 'https://example.org/', onToggle: noop }),
    'BroadcastPanel local': createElement(BroadcastPanel, { on: true, passes: 1, siteUrl: 'http://localhost:5173/', onToggle: noop }),
  };
  return out;
}

describe('I10 English interface: no French-only text', () => {
  it('I10 screens and components rendered with lang en contain no French text', () => {
    for (const [name, el] of Object.entries(screens())) {
      const text = visibleText(render('en', el));
      try {
        expectEnglish(text);
      } catch (e) {
        throw new Error(`${name}: ${(e as Error).message}`);
      }
    }
  });

  it('I10 the same components still render French by default and differ from English', () => {
    for (const [name, el] of Object.entries(screens())) {
      const fr = renderToStaticMarkup(el);
      const en = render('en', el);
      if (name === 'QualityReadout') continue; // mostly numbers and units; checked above
      expect(fr, name).not.toBe(en);
    }
    const fr = visibleText(renderToStaticMarkup(createElement(StartScreen, { onConnect: noop })));
    expect(fr).toContain('30 juin 2012 : la France débranche le Minitel.');
    expect(visibleText(render('en', createElement(StartScreen, { onConnect: noop })))).toContain(
      'June 30, 2012: France unplugs the Minitel.',
    );
  });

  it('I10 microphone errors and the raw-audio warning are English with lang en and unchanged in French', () => {
    const denied = Object.assign(new Error('x'), { name: 'NotAllowedError' });
    const missing = Object.assign(new Error('x'), { name: 'NotFoundError' });
    const other = new Error('boom');
    for (const err of [denied, missing, other, 'weird']) {
      expectEnglish(classifyCaptureError(err, 'en').message);
      expect(classifyCaptureError(err, 'fr').message).toBe(classifyCaptureError(err).message);
    }
    expect(classifyCaptureError(denied).message).toBe('L’autorisation d’utiliser le microphone a été refusée.');
    expect(classifyCaptureError(denied, 'en').message).toBe('Permission to use the microphone was denied.');
    expect(classifyCaptureError(missing).message).toBe('Aucun microphone n’a été détecté sur cet appareil.');
    expect(classifyCaptureError(other).message).toBe('Impossible d’ouvrir le microphone (boom).');
    expect(classifyCaptureError(other, 'en').message).toBe('Could not open the microphone (boom).');
    expect(classifyCaptureError('weird').message).toBe('Impossible d’ouvrir le microphone.');

    const ignored = { echoCancellation: true, noiseSuppression: true, autoGainControl: false };
    const warnFr = evaluateRawAudioSettings(ignored).warningMessage;
    expect(warnFr).toBe(
      'Attention : le navigateur applique un traitement audio qui peut dégrader le signal V.23 (annulation d’écho : activé, réduction de bruit : activé, gain automatique : désactivé).',
    );
    const warnEn = evaluateRawAudioSettings(ignored, 'en').warningMessage;
    expect(warnEn).toBe(
      'Warning: the browser applies audio processing that may degrade the V.23 signal (echo cancellation: on, noise suppression: on, auto gain: off).',
    );
    expectEnglish(warnEn ?? '');
    expectEnglish(evaluateRawAudioSettings({}, 'en').warningMessage ?? 'ok');
    expectEnglish(
      evaluateRawAudioSettings({ echoCancellation: true }, 'en').warningMessage ?? '',
    );
    expect(evaluateRawAudioSettings({ echoCancellation: false }, 'en').warningMessage).toBeNull();
  });

  it('I10 startMicrophoneCapture failures are English with lang en', async () => {
    vi.stubGlobal('window', { isSecureContext: false });
    try {
      const en = await startMicrophoneCapture('en');
      expect(en.ok).toBe(false);
      if (!en.ok) expectEnglish(en.error.message);
      const fr = await startMicrophoneCapture();
      if (!fr.ok) expect(fr.error.message).toBe('L’accès au microphone nécessite HTTPS (ou localhost en développement).');
    } finally {
      vi.unstubAllGlobals();
    }
    vi.stubGlobal('window', { isSecureContext: true });
    vi.stubGlobal('navigator', {});
    try {
      const en = await startMicrophoneCapture('en');
      expect(en.ok).toBe(false);
      if (!en.ok) expectEnglish(en.error.message);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('I10 file decoding errors are English with lang en and unchanged in French', async () => {
    expect(DECODE_ANY_ERROR_FR).toBe(
      "Ce fichier audio n'a pas pu être décodé par ce navigateur (format non pris en charge).",
    );
    expectEnglish(DECODE_ANY_ERROR_EN);
    // Node has no OfflineAudioContext: any non-WAV input takes the error path.
    const junk = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    const en = await audioFileToWav(junk, 'en');
    expect(en).toEqual({ ok: false, message: DECODE_ANY_ERROR_EN });
    const fr = await audioFileToWav(junk);
    expect(fr).toEqual({ ok: false, message: DECODE_ANY_ERROR_FR });
    for (const reason of WAV_ERROR_REASONS) expectEnglish(formatWavErrorReasonFr(reason, 'en'));
    expectEnglish(formatWavErrorReasonFr('whatever', 'en'));
    expectEnglish(formatModemErrorFr({ kind: 'bad-sample-rate', sampleRate: 4000 }, 'en'));
    expectEnglish(formatModemErrorFr({ kind: 'internal', message: 'boom' }, 'en'));
    expectEnglish(formatPageErrorFr({ kind: 'too-many-rows' }, 'en'));
    expectEnglish(formatPageErrorFr({ kind: 'row-too-long', row: 3, length: 45 }, 'en'));
  });
});
