# Checklist de déploiement, compatibilité et répétition démo — NeoMinitel

Ce document couvre la vérification manuelle du jalon **J11** (`neominitel-app` tâche 15, `design.md` section *Testing*) sur deux appareils réels, sur chaque navigateur cible, ainsi que le minutage exact de la vidéo jury de 3 minutes (**Kiroween 2026 — catégorie Resurrection**).

---

## 1. Déploiement statique HTTPS et budget de taille

NeoMinitel est un site 100 % statique (`dist/`), sans serveur ni API externe. L'accès au microphone (`getUserMedia` + `AudioWorklet`) exige une origine sécurisée **HTTPS** (ou `localhost` en développement).

- [x] `npm run build` compile sans erreur TypeScript ni avertissement Vite.
- [x] `npx tsx scripts/check-bundle-size.ts` confirme que le poids total JavaScript compressé (`gzip`) hors fichiers `.wav` est strictement **< 1 Mo** (145 Ko constatés le 29/11, avec neominitel-plus).
- [x] `npm test` passe à 100 % (incluant la non-divulgation `H4` des codes de `3615 FANTOME` dans `public/` et `dist/`) : 250/250 le 29/11.
- [x] Hébergement HTTPS déployé sur GitHub Pages : **https://noisyx.github.io/neominitel/** (workflow `.github/workflows/deploy-pages.yml`, redéployé à chaque push sur `main`) :
  - [ ] L'URL HTTPS charge l'écran d'accueil en moins de 2 s sur réseau mobile. *(29/11 : environ 128 Ko à télécharger, HTML en 0,3 s et JS en 0,1 s en wifi ; reste à mesurer en 4G sur un téléphone.)*
  - [x] Les archives `transmissions/L1.wav` à `L5.wav` et `data/ber-curve3.json` répondent en `200 OK` avec le bon type MIME (`audio/wav`, `application/json`).
  - [ ] Aucun appel réseau externe n'apparaît dans l'onglet *Network* lors de la saisie clavier, de la capture micro ou de la navigation 3615. *(29/11 : vérifié pour la saisie clavier et la navigation SOMMAIRE, MATHS, FANTOME et HUD, où tout vient de `noisyx.github.io` ; reste la capture micro.)*

---

## 2. Réglages acoustiques avant essai à deux appareils

Pour transmettre les pages Vidéotex par l'air entre le haut-parleur d'un téléphone (**mode `Serveur`**) et le microphone d'un ordinateur (**mode `Écoute`**) :

- [ ] **Volume du téléphone émetteur** : régler entre **70 % et 85 %** (assez fort pour dominer le bruit ambiant sans faire saturer le petit haut-parleur du téléphone).
- [ ] **Distance haut-parleur → microphone** : placer le bas du téléphone à **10 – 25 cm** du micro de l'ordinateur portable.
- [ ] **Désactiver les filtres vocaux système** :
  - **macOS** : dans la barre des menus (icône micro orange pendant la capture), vérifier que le mode micro est sur **Standard** et **non** sur *Isolement de la voix* (*Voice Isolation*, qui coupe les porteuses continues à 1300 / 2100 Hz).
  - **iOS** : Centre de contrôle → Mode micro → **Standard**.
  - **Windows** : Paramètres → Système → Son → Entrée → *Améliorations audio* → **Désactivé**.
- [ ] Vérifier l'absence du bandeau d'avertissement de traitement audio forcé (`rawOk === true` dans le mode `Écoute`).

---

## 3. Matrice à deux appareils (Acoustique temps réel)

### Couple A : iPhone (Safari, mode `Serveur`) → MacBook (Chrome / Safari, mode `Écoute`)
- [ ] Sur l'iPhone : passer en **`Serveur`**, toucher **Connexion (Diffuser)** → la séquence d'appel (2100 Hz puis porteuse 1300 Hz) et `3615 SOMMAIRE` sortent clairement du haut-parleur.
- [ ] Sur le MacBook : passer en **`Écoute`**, autoriser le microphone → le voyant porteuse passe au vert, le spectrogramme affiche les deux raies FSK (1300 / 2100 Hz) et la page se dessine à **120 car/s**.
- [ ] Parler à voix haute ou taper dans les mains pendant la réception : des cases d'erreur apparaissent sur l'écran Vidéotex et le compteur d'erreurs de parité s'incrémente.
- [ ] Sur l'iPhone, toucher **Répétition** : le vote majoritaire sur le MacBook répare les cases endommagées (`Vote : 2 réceptions`).

### Couple B : Android (Chrome, mode `Serveur`) → PC Windows / MacBook (Chrome / Firefox, mode `Écoute`)
- [ ] Sur Android : mode **`Serveur`**, **Connexion (Diffuser)** puis sélection rapide **3615 FANTOME** ou **3615 SOMMAIRE**.
- [ ] Sur l'ordinateur : réception complète sans décrochage d'horloge bit ; diagramme de l'œil ouvert dans le HUD.
- [ ] Tester le bandeau d'aide après 10 s de silence : couper le son du téléphone pendant 10 s en mode `Écoute` → le conseil *« Aucune porteuse V.23 entendue depuis 10 s… »* apparaît puis disparaît dès la reprise d'émission.

### Rendu responsive du terminal

À vérifier dans Chrome, Firefox et Safari, en redimensionnant la fenêtre ou en faisant pivoter l'appareil. Pour chaque format, contrôler l'écran de veille, l'écran après **Connexion**, puis le terminal avec le HUD ouvert. La vitre et les commandes du terminal doivent rester dans la hauteur visible ; le HUD peut continuer sous le terminal et se consulter par défilement vertical.

- [ ] Bureau large : **1440 × 900** — HUD ouvert puis replié.
- [ ] Tablette paysage : **1024 × 600** — terminal et HUD côte à côte sans défilement de page ; le HUD défile dans son panneau et les commandes du menton restent accessibles dans le HUD.
- [ ] Tablette portrait : **768 × 1024** — terminal puis panneau HUD empilés, sans débordement horizontal.
- [ ] Téléphone portrait : **390 × 844** — commandes tactiles et écran après connexion.
- [ ] Téléphone paysage : **844 × 390** — vérifier qu'aucune hauteur minimale fixe ne pousse le terminal sous l'écran.
- [ ] Paysage très court : **844 × 320** — vérifier que la vitre se réduit et que la page ne saute pas lors de l'apparition des commandes.

---

## 4. Matrice des navigateurs (`tech.md`)

Tester sur chaque navigateur cible :
- [ ] **Chrome (Desktop)** : modes `Seul`, `Écoute`, `Serveur`, `Fichier`, son déverrouillé dès le premier clic.
- [ ] **Firefox (Desktop)** : `AudioWorklet` micro fonctionnel, rendu Canvas net (`image-rendering: crisp-edges`), raccourcis clavier (`Entrée`, `Ret.Arr`, `Échap`, `Pg.Bas`, `Pg.Haut`, `Début`, `Fin`, `Alt+G`, `Alt+R`).
- [ ] **Safari (macOS)** : reprise propre de l'`AudioContext` en basculant `Seul` → `Écoute` → `Seul`, lecture fluide des WAV `16 kHz` de `3615 FANTOME`.
- [ ] **Safari (iOS)** : déverrouillage audio au toucher sur **Connexion**, barre de saisie tactile (`InputOverlay`) et pavé de touches Minitel utilisables au pouce sans zoom intempestif.
- [ ] **Chrome (Android)** : diffusion haut-parleur en mode `Serveur` et saisie tactile fluides.

---

## 5. Modes, commandes et accessibilité (Tâches 12 & 14)

- [ ] **Bouton `Son : Activé / Muet`** : couper le son pendant qu'une page se dessine → le silence est immédiat mais la page continue de s'afficher à 120 car/s ; réactiver le son → le chant du modem reprend sans décalage.
- [ ] **Changements de mode sans rechargement** : basculer `Seul` → `Serveur` → `Écoute` → `Fichier` → `Seul` pendant une transmission → aucune émission ni capture micro précédente ne continue en arrière-plan.
- [ ] **Mode `Fichier` (Tâche 12)** :
  - [x] Glisser-déposer `public/transmissions/L1.wav` → décodage rapide instantané avec barre de progression à `100 %` et page affichée.
  - [ ] Cliquer sur **Écouter en temps réel** → le fichier est joué au haut-parleur et décodé à 120 car/s.
  - [x] Glisser-déposer `public/transmissions/L3.wav` sans puis avec **Accord automatique**, suivi de **Décoder rapidement** → la page décalée de `+380 Hz` devient parfaitement lisible (29/11 : 166 cases en erreur sans, 0 avec).
  - [x] Glisser-déposer un fichier invalide → le message d'erreur s'affiche clairement en français. Depuis neominitel-plus, le mode Fichier accepte tout fichier audio : un `.txt` renommé en `.wav` donne *« Ce fichier audio n'a pas pu être décodé par ce navigateur (format non pris en charge). »*, un WAV abîmé donne l'erreur typée du lecteur WAV (ex. *« En-tête de format audio (« fmt ») manquant dans le fichier WAV. »*).
- [ ] **Accessibilité (Tâche 14)** :
  - [x] Navigation **100 % au clavier** (`Tab` / `Shift+Tab`) : lien d'évitement en tête de page, anneau de focus ambre visible sur chaque bouton/curseur, aucune capture des touches `F1`..`F12`. *(29/11, Chrome : lien d'évitement en premier, focus visible ; raccourcis `Entrée`, `Fin`, `Début`, `Échap`, `Ret.Arr`, `Pg.Bas`, `Pg.Haut`, `Alt+G` et `Alt+R` OK. `Entrée` sur l'écran de veille connecte désormais, comme l'annonce « Touche Entrée ou Fin ».)*
  - [ ] Activer `prefers-reduced-motion: reduce` dans les préférences système → le clignotement Vidéotex et l'effet de balayage cathodique disparaissent immédiatement.
  - [x] Palette **Couleur** ↔ **N&B Minitel 1** (8 niveaux de luminance).

---

## 6. Minutage de la vidéo de démonstration (3 min 00 s max)

- [ ] **0:00 – 0:20** : Écran noir d'accueil (*« 30 juin 2012 : la France débranche le Minitel. »*). Clic sur **Connexion** : tonalité de réponse à 2100 Hz, silence, porteuse 1300 Hz.
- [ ] **0:20 – 0:50** : `3615 SOMMAIRE` s'écrit ligne par ligne à 120 car/s. Le HUD mathématique montre les deux fréquences (1300 / 2100 Hz), la trace du discriminateur et les fenêtres d'échantillonnage des bits.
- [ ] **0:50 – 1:30** : Démonstration à deux appareils : le téléphone diffuse la page en mode **`Serveur`**, l'ordinateur l'écoute par son micro en mode **`Écoute`**. Perturbation à la voix → erreurs de parité visibles → touche **Répétition** → le vote majoritaire reconstruit la page propre.
- [ ] **1:30 – 2:10** : `3615 MATHS` → page **Banc d'essai** : faire varier le curseur `Eb/N0` en direct ; les points BER mesurés (avec intervalles de Wilson à 95 %) viennent se poser sur la courbe théorique / Monte-Carlo.
- [ ] **2:10 – 2:40** : `3615 FANTOME` → niveau 3 (*L'émetteur déréglé*, `+380 Hz`) : la transmission se décode en charabia en seuil fixe ; activer **Accord automatique** dans le HUD → le message du fantôme et son code apparaissent clairement.
- [ ] **2:40 – 3:00** : Coulisses **Kiro** : architecture pilotée par les 4 specs (`.kiro/specs/`), tests de propriétés `fast-check` (`M1..M12`, `V1..V11`, `A1..A7`, `H1..H6`), et hooks de vérification automatique.

## neominitel-plus (manual checks)

- [ ] Postcard: *Préparer la carte postale* then *Partager* on a phone; send it as a **document** in WhatsApp; the friend opens it in Fichier mode and sees the page.
- [ ] Same postcard sent as a voice note: expected to fail (codec below 64 kbit/s, `docs/calibration.md`).
- [ ] Mode salle: laptop in Serveur with *Diffusion en boucle*, two phones in Écoute scan the QR code (published HTTPS site), the page improves at each pass.
- [ ] Gallery link and challenge link open from a phone; the QR code of a LIBRE page scans.
- [x] Challenge *Radio désaccordée*: unreadable without *Accord auto*, readable with it (checked in the browser on 29/11, plus Parasites, Murmure and Voix du retour).
