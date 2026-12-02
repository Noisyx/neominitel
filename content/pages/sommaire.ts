import { COLOURS, type PageSource } from '../../src/videotex';

export const SOMMAIRE_INPUT_FIELD = {
  row: 22,
  col: 16,
  maxLength: 12,
} as const;

export const SOMMAIRE_ACCUEIL_PAGE: PageSource = {
  id: 'sommaire/accueil',
  status: '3615 SOMMAIRE             1200/75 V.23',
  mosaics: [
    {
      row: 2,
      col: 2,
      fg: COLOURS.YELLOW,
      bg: COLOURS.BLUE,
      bitmap: [
        '######..######....##....######',
        '....##..##.......###....##....',
        '..####..######....##....######',
        '....##..##..##....##........##',
        '....##..##..##....##....##..##',
        '######..######..######..######',
      ],
    },
  ],
  rows: [
    {
      row: 2,
      col: 18,
      segments: [
        { text: ' ANNUAIRE NEOMINITEL   ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
      ],
    },
    {
      row: 3,
      col: 18,
      segments: [
        { text: ' Le Vidéotex par le son', fg: COLOURS.WHITE, bg: COLOURS.BLUE },
      ],
    },
    {
      row: 4,
      col: 1,
      segments: [
        { text: '========================================', fg: COLOURS.BLUE },
      ],
    },
    {
      row: 5,
      col: 2,
      segments: [
        { text: 'Services Télétel ouverts sur la ligne :', fg: COLOURS.WHITE },
      ],
    },
    {
      row: 7,
      col: 2,
      segments: [
        { text: ' MATHS   ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' Modem FSK, bruit et courbes', fg: COLOURS.CYAN, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 8,
      col: 11,
      segments: [
        { text: 'Banc de mesure BER en direct', fg: COLOURS.WHITE },
      ],
    },
    {
      row: 10,
      col: 2,
      segments: [
        { text: ' FANTOME ', fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
        { text: ' Cinq appels hantés sur V.23', fg: COLOURS.MAGENTA, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 11,
      col: 11,
      segments: [
        { text: 'Décodez les spectres du réseau', fg: COLOURS.WHITE },
      ],
    },
    {
      row: 13,
      col: 2,
      segments: [
        { text: ' LIBRE   ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' Studio de création mosaïque', fg: COLOURS.GREEN, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 14,
      col: 11,
      segments: [
        { text: 'Composez et diffusez en audio', fg: COLOURS.WHITE },
      ],
    },
    {
      row: 16,
      col: 2,
      segments: [
        { text: ' GALERIE ', fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
        { text: ' Pages partagées par un ami', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 18,
      col: 2,
      segments: [
        { text: ' DEFI    ', fg: COLOURS.WHITE, bg: COLOURS.RED },
        { text: ' Page hantée, mot à trouver', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 20,
      col: 2,
      segments: [
        // GUIDE and SUITE are function keys, not service codes: say it, so nobody types them.
        { text: 'Touches :', fg: COLOURS.WHITE },
        { text: ' GUIDE ', fg: COLOURS.BLACK, bg: COLOURS.WHITE },
        { text: ' aide ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' SUITE ', fg: COLOURS.BLACK, bg: COLOURS.WHITE },
        { text: ' histoire', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 21,
      col: 1,
      segments: [
        { text: '----------------------------------------', fg: COLOURS.BLUE },
      ],
    },
    {
      row: 22,
      col: 2,
      segments: [
        { text: 'Code service : ', fg: COLOURS.YELLOW },
        { text: '............', fg: COLOURS.CYAN },
        { text: ' + ', fg: COLOURS.WHITE },
        { text: ' ENVOI ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
      ],
    },
  ],
};

export const SOMMAIRE_SUITE_PAGE: PageSource = {
  id: 'sommaire/histoire',
  status: '3615 SOMMAIRE - HISTOIRE       PAGE 2/2',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [
        { text: ' LA RESURRECTION DU RESEAU TELETEL      ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
      ],
    },
    {
      row: 3,
      col: 2,
      segments: [
        { text: 'Le 30 juin 2012, neuf millions de', fg: COLOURS.YELLOW },
      ],
    },
    {
      row: 4,
      col: 2,
      segments: [
        { text: 'terminaux Minitel se sont tus après', fg: COLOURS.YELLOW },
      ],
    },
    {
      row: 5,
      col: 2,
      segments: [
        { text: 'trente années de vie numérique.', fg: COLOURS.YELLOW },
      ],
    },
    {
      row: 7,
      col: 2,
      segments: [
        { text: 'NeoMinitel recrée la couche physique', fg: COLOURS.WHITE },
      ],
    },
    {
      row: 8,
      col: 2,
      segments: [
        { text: 'exacte de la norme ITU-T V.23 :', fg: COLOURS.WHITE },
      ],
    },
    {
      row: 10,
      col: 3,
      segments: [
        { text: '* Voie descendante : 1200 bauds FSK', fg: COLOURS.GREEN },
      ],
    },
    {
      row: 11,
      col: 3,
      segments: [
        { text: '* Fréquences : 1300 Hz et 2100 Hz', fg: COLOURS.GREEN },
      ],
    },
    {
      row: 12,
      col: 3,
      segments: [
        { text: '* Trame série : 7 bits, parité paire', fg: COLOURS.GREEN },
      ],
    },
    {
      row: 13,
      col: 3,
      segments: [
        { text: '* Débit écran : 120 caractères/sec', fg: COLOURS.GREEN },
      ],
    },
    {
      row: 15,
      col: 2,
      segments: [
        { text: 'Un téléphone posé près du micro suffit', fg: COLOURS.CYAN },
      ],
    },
    {
      row: 16,
      col: 2,
      segments: [
        { text: 'pour transmettre une page dans l air,', fg: COLOURS.CYAN },
      ],
    },
    {
      row: 17,
      col: 2,
      segments: [
        { text: 'sans serveur ni connexion réseau.', fg: COLOURS.CYAN },
      ],
    },
    {
      row: 20,
      col: 2,
      segments: [
        { text: ' RETOUR ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
        { text: ' ou ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' SOMMAIRE ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
        { text: ' vers l accueil', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 22,
      col: 2,
      segments: [
        { text: 'Code service : ', fg: COLOURS.YELLOW },
        { text: '............', fg: COLOURS.CYAN },
        { text: ' + ', fg: COLOURS.WHITE },
        { text: ' ENVOI ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
      ],
    },
  ],
};

export const SOMMAIRE_GUIDE_PAGE: PageSource = {
  id: 'sommaire/guide',
  status: '3615 SOMMAIRE - GUIDE          AIDE V.23',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [
        { text: ' GUIDE DES TOUCHES DU TERMINAL MINITEL  ', fg: COLOURS.WHITE, bg: COLOURS.BLUE },
      ],
    },
    {
      row: 3,
      col: 2,
      segments: [
        { text: 'ENVOI      (Entrée)   Valider le code', fg: COLOURS.YELLOW },
      ],
    },
    {
      row: 5,
      col: 2,
      segments: [
        { text: 'SUITE      (Pg.Bas)   Page suivante', fg: COLOURS.WHITE },
      ],
    },
    {
      row: 7,
      col: 2,
      segments: [
        { text: 'RETOUR     (Pg.Haut)  Page précédente', fg: COLOURS.WHITE },
      ],
    },
    {
      row: 9,
      col: 2,
      segments: [
        { text: 'SOMMAIRE   (Début)    Accueil service', fg: COLOURS.CYAN },
      ],
    },
    {
      row: 11,
      col: 2,
      segments: [
        { text: 'REPETITION (Alt+R)    Renvoyer la page', fg: COLOURS.GREEN },
      ],
    },
    {
      row: 13,
      col: 2,
      segments: [
        { text: 'CORRECTION (Ret.Arr)  Effacer 1 signe', fg: COLOURS.WHITE },
      ],
    },
    {
      row: 15,
      col: 2,
      segments: [
        { text: 'ANNULATION (Echap)    Vider la saisie', fg: COLOURS.WHITE },
      ],
    },
    {
      row: 17,
      col: 2,
      segments: [
        { text: 'GUIDE      (Alt+G)    Ouvrir cette aide', fg: COLOURS.MAGENTA },
      ],
    },
    {
      row: 19,
      col: 2,
      segments: [
        { text: 'CONNEX/FIN (Fin)      Couper la ligne', fg: COLOURS.RED },
      ],
    },
    {
      row: 21,
      col: 2,
      segments: [
        { text: ' SUITE ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' lire le HUD sous le capot', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 22,
      col: 2,
      segments: [
        { text: 'Appuyez sur ', fg: COLOURS.WHITE },
        { text: ' SOMMAIRE ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' pour revenir.', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
};

// Help page of the "Sous le capot" HUD: what each panel shows and why. The theory itself is in the
// 3615 MATHS course; this page only maps the panels to their meaning. Frequencies are prose here;
// the values come from CHANNELS.forward (src/modem/v23.ts).
export const SOMMAIRE_GUIDE_HUD_PAGE: PageSource = {
  id: 'sommaire/guide-hud',
  status: '3615 SOMMAIRE - GUIDE HUD  SOUS LE CAPOT',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [
        { text: ' LIRE LE HUD : SOUS LE CAPOT'.padEnd(40), fg: COLOURS.WHITE, bg: COLOURS.BLUE },
      ],
    },
    { row: 3, col: 2, segments: [{ text: 'SPECTROGRAMME : les deux tons', fg: COLOURS.CYAN }] },
    { row: 4, col: 2, segments: [{ text: '1300 Hz = bit 1, 2100 Hz = bit 0.', fg: COLOURS.WHITE }] },
    { row: 6, col: 2, segments: [{ text: 'DISCRIMINATEUR : fréquence mesurée', fg: COLOURS.YELLOW }] },
    { row: 7, col: 2, segments: [{ text: 'Sous le SEUIL (1700 Hz) = 1, sinon 0.', fg: COLOURS.WHITE }] },
    { row: 9, col: 2, segments: [{ text: 'OEIL : ouverture entre les deux tons.', fg: COLOURS.GREEN }] },
    { row: 10, col: 2, segments: [{ text: 'Fermé = bruit, bits incertains.', fg: COLOURS.WHITE }] },
    { row: 12, col: 2, segments: [{ text: 'PARITE : une erreur sur 1 bit se voit.', fg: COLOURS.MAGENTA }] },
    { row: 13, col: 2, segments: [{ text: 'CADRAGE : start ou stop mal placé.', fg: COLOURS.WHITE }] },
    { row: 15, col: 2, segments: [{ text: 'VOTE : REPETITION combine les copies', fg: COLOURS.CYAN }] },
    { row: 16, col: 2, segments: [{ text: 'pour réparer les cases fausses.', fg: COLOURS.WHITE }] },
    { row: 18, col: 2, segments: [{ text: 'ACCORD AUTO : recale le seuil quand', fg: COLOURS.YELLOW }] },
    { row: 19, col: 2, segments: [{ text: 'la ligne décale les fréquences.', fg: COLOURS.WHITE }] },
    {
      row: 21,
      col: 2,
      segments: [
        { text: ' RETOUR ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' touches  ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' SOMMAIRE ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' menu', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
};

export const SOMMAIRE_ERREUR_PAGE: PageSource = {
  id: 'sommaire/erreur',
  status: '3615 SOMMAIRE - CODE INCONNU     ERREUR',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [
        { text: ' CODE SERVICE INCONNU SUR CE RESEAU     ', fg: COLOURS.WHITE, bg: COLOURS.RED },
      ],
    },
    {
      row: 4,
      col: 2,
      segments: [
        { text: 'Le centre serveur Télétel ne reconnaît', fg: COLOURS.YELLOW },
      ],
    },
    {
      row: 5,
      col: 2,
      segments: [
        { text: 'pas le code que vous avez transmis.', fg: COLOURS.YELLOW },
      ],
    },
    {
      row: 8,
      col: 2,
      segments: [
        { text: 'Codes valides actuellement ouverts :', fg: COLOURS.WHITE },
      ],
    },
    {
      row: 10,
      col: 2,
      segments: [
        { text: ' -> MATHS    (laboratoire du signal)  ', fg: COLOURS.CYAN, bg: COLOURS.BLUE },
      ],
    },
    {
      row: 12,
      col: 2,
      segments: [
        { text: ' -> FANTOME  (énigmes acoustiques)    ', fg: COLOURS.YELLOW, bg: COLOURS.RED },
      ],
    },
    {
      row: 14,
      col: 2,
      segments: [
        { text: ' -> LIBRE    (atelier mosaïque)       ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
      ],
    },
    {
      row: 16,
      col: 2,
      segments: [
        { text: ' -> SOMMAIRE (annuaire principal)     ', fg: COLOURS.BLACK, bg: COLOURS.WHITE },
      ],
    },
    {
      row: 17,
      col: 2,
      segments: [
        { text: ' -> GALERIE, DEFI (partages d amis)   ', fg: COLOURS.WHITE, bg: COLOURS.MAGENTA },
      ],
    },
    {
      row: 19,
      col: 2,
      segments: [
        { text: 'Vérifiez l orthographe ou appuyez sur', fg: COLOURS.WHITE },
      ],
    },
    {
      row: 20,
      col: 2,
      segments: [
        { text: ' SOMMAIRE ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
        { text: ' pour revoir l annuaire.', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 22,
      col: 2,
      segments: [
        { text: 'Code service : ', fg: COLOURS.YELLOW },
        { text: '............', fg: COLOURS.CYAN },
        { text: ' + ', fg: COLOURS.WHITE },
        { text: ' ENVOI ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
      ],
    },
  ],
};

// Shown instead of the unknown-code page when the visitor types the name of a function key
// (GUIDE, SUITE...) as a service code: on a Minitel, keys are pressed, not typed.
export const SOMMAIRE_TOUCHE_PAGE: PageSource = {
  id: 'sommaire/touche',
  status: '3615 SOMMAIRE - TOUCHE          AIDE',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [
        { text: ' C EST UNE TOUCHE, PAS UN CODE'.padEnd(40), fg: COLOURS.WHITE, bg: COLOURS.BLUE },
      ],
    },
    { row: 4, col: 2, segments: [{ text: 'Vous avez tapé le nom d une touche.', fg: COLOURS.YELLOW }] },
    { row: 5, col: 2, segments: [{ text: 'Appuyez plutôt sur la touche elle-même,', fg: COLOURS.WHITE }] },
    { row: 6, col: 2, segments: [{ text: 'sous l écran ou au clavier :', fg: COLOURS.WHITE }] },
    { row: 8, col: 2, segments: [{ text: 'GUIDE      (Alt+G)   mode d emploi', fg: COLOURS.MAGENTA }] },
    { row: 10, col: 2, segments: [{ text: 'SUITE      (Pg.Bas)  page suivante', fg: COLOURS.CYAN }] },
    { row: 12, col: 2, segments: [{ text: 'RETOUR     (Pg.Haut) page précédente', fg: COLOURS.CYAN }] },
    { row: 14, col: 2, segments: [{ text: 'ENVOI      (Entrée)  valider le code', fg: COLOURS.GREEN }] },
    { row: 16, col: 2, segments: [{ text: 'Toutes les touches : appuyez sur GUIDE.', fg: COLOURS.WHITE }] },
    {
      row: 20,
      col: 2,
      segments: [
        { text: ' SOMMAIRE ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
        { text: ' pour revoir l annuaire.', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 22,
      col: 2,
      segments: [
        { text: 'Code service : ', fg: COLOURS.YELLOW },
        { text: '............', fg: COLOURS.CYAN },
        { text: ' + ', fg: COLOURS.WHITE },
        { text: ' ENVOI ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
      ],
    },
  ],
};

export const SOMMAIRE_PAGES: readonly PageSource[] = [
  SOMMAIRE_ACCUEIL_PAGE,
  SOMMAIRE_SUITE_PAGE,
  SOMMAIRE_GUIDE_PAGE,
  SOMMAIRE_GUIDE_HUD_PAGE,
  SOMMAIRE_ERREUR_PAGE,
  SOMMAIRE_TOUCHE_PAGE,
];
