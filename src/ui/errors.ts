import {
  SAMPLE_RATE_MAX_HZ,
  SAMPLE_RATE_MIN_HZ,
  type ModemError,
  type WavErrorReason,
} from '../modem';
import type { PageError } from '../videotex';
import { trFor, type Lang } from './i18n';

export type WorkerOrModemError =
  | ModemError
  | { readonly kind: 'internal'; readonly message: string };

/**
 * Translates every stable `WavErrorReason` from `readWav` into plain French (Requirement 10.4),
 * or English with `lang: 'en'`.
 */
export function formatWavErrorReasonFr(reason: string, lang?: Lang): string {
  const tr = trFor(lang);
  switch (reason as WavErrorReason) {
    case 'too-short':
      return tr(
        'Fichier WAV trop court (moins de 12 octets : en-tête RIFF/WAVE absent).',
        'WAV file too short (under 12 bytes: no RIFF/WAVE header).',
      );
    case 'not-riff':
      return tr(
        'Ce fichier n’est pas un conteneur audio RIFF/WAV valide.',
        'This file is not a valid RIFF/WAV audio container.',
      );
    case 'not-wave':
      return tr(
        'Ce conteneur RIFF n’est pas un fichier audio WAVE.',
        'This RIFF container is not a WAVE audio file.',
      );
    case 'missing-fmt':
      return tr(
        'En-tête de format audio (« fmt ») manquant dans le fichier WAV.',
        'The audio format header ("fmt") is missing from the WAV file.',
      );
    case 'bad-fmt':
      return tr(
        'Paramètres audio du bloc « fmt » incohérents ou corrompus.',
        'The audio parameters of the "fmt" block are inconsistent or corrupted.',
      );
    case 'unsupported-encoding':
      return tr(
        'Encodage WAV non pris en charge (utilisez du PCM 8/16/24 bits ou du flottant IEEE 32 bits non compressé).',
        'Unsupported WAV encoding (use uncompressed 8/16/24-bit PCM or 32-bit IEEE float).',
      );
    case 'missing-data':
      return tr(
        'Aucun bloc d’échantillons audio (« data ») trouvé dans le fichier WAV.',
        'No audio sample block ("data") found in the WAV file.',
      );
    case 'data-truncated':
      return tr(
        'Les données audio du fichier WAV sont tronquées ou incomplètes.',
        'The audio data of the WAV file is truncated or incomplete.',
      );
    case 'too-large':
      return tr(
        'Le fichier WAV est trop volumineux pour être chargé en mémoire.',
        'The WAV file is too large to load in memory.',
      );
    default:
      return tr(`Fichier WAV illisible (${reason}).`, `Unreadable WAV file (${reason}).`);
  }
}

/**
 * Translates every `ModemError` (and worker internal error) into plain French (`design.md` "Error handling"),
 * or English with `lang: 'en'`.
 */
export function formatModemErrorFr(error: WorkerOrModemError, lang?: Lang): string {
  const tr = trFor(lang);
  switch (error.kind) {
    case 'wav':
      return formatWavErrorReasonFr(error.reason, lang);
    case 'bad-sample-rate':
      return tr(
        `Fréquence d’échantillonnage non prise en charge (${error.sampleRate} Hz ; plage acceptée : ${SAMPLE_RATE_MIN_HZ} à ${SAMPLE_RATE_MAX_HZ} Hz).`,
        `Unsupported sample rate (${error.sampleRate} Hz; accepted range: ${SAMPLE_RATE_MIN_HZ} to ${SAMPLE_RATE_MAX_HZ} Hz).`,
      );
    case 'byte-out-of-range':
      return tr(
        `Octet Vidéotex hors plage 7 bits à l’indice ${error.index} (valeur ${error.value}).`,
        `Videotex byte outside the 7-bit range at index ${error.index} (value ${error.value}).`,
      );
    case 'bad-option':
      return tr(
        `Paramètre modem invalide (« ${error.option} » : ${error.reason}).`,
        `Invalid modem parameter ("${error.option}": ${error.reason}).`,
      );
    case 'internal':
      return tr(
        `Erreur interne du démodulateur (${error.message}).`,
        `Internal demodulator error (${error.message}).`,
      );
    default: {
      const exhaustiveCheck: never = error;
      return tr(
        `Erreur modem inattendue (${String(exhaustiveCheck)}).`,
        `Unexpected modem error (${String(exhaustiveCheck)}).`,
      );
    }
  }
}

/**
 * Translates every `PageError` from the Videotex encoder into plain French (`design.md` "Error handling"),
 * or English with `lang: 'en'`.
 */
export function formatPageErrorFr(error: PageError, lang?: Lang): string {
  const tr = trFor(lang);
  switch (error.kind) {
    case 'row-too-long':
      return tr(
        `La ligne ${error.row} dépasse 40 colonnes (${error.length} caractères).`,
        `Row ${error.row} is over 40 columns (${error.length} characters).`,
      );
    case 'too-many-rows':
      return tr(
        'La page dépasse la limite de 24 lignes Vidéotex affichables.',
        'The page is over the limit of 24 displayable Videotex rows.',
      );
    case 'bad-bitmap':
      return tr(`Motif mosaïque invalide (${error.reason}).`, `Invalid mosaic pattern (${error.reason}).`);
    default: {
      const exhaustiveCheck: never = error;
      return tr(
        `Erreur d’encodage Vidéotex (${String(exhaustiveCheck)}).`,
        `Videotex encoding error (${String(exhaustiveCheck)}).`,
      );
    }
  }
}
