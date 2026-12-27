# Tanakh (application Android)

Copie de l'application « La Bible » (`bible/`), avec le Tanakh complet : la Torah, les Prophètes et les Écrits
(39 livres, 929 chapitres), texte de la Bible du Rabbinat (traduction Zadoc Kahn, 1899, domaine public).

- Texte : `android/app/src/main/assets/www/bible.js`, tiré de l'export public Sefaria
  (version « Bible du Rabbinat 1899 [fr] », source Wikisource), sans modification du texte.
- Identifiant Android : `com.jesuiskcciste.tanakh` (s'installe à côté de « La Bible »).
- Construction : workflow `.github/workflows/tanakh-android.yml` → version GitHub `tanakh-apk-N` (Tanakh.apk + .aab).

## Aide au prédicateur (onglet « Prêcher »)

- Données : `android/app/src/main/assets/www/predicateur.js` (`window.PREDIC`) : 48 prédications du Prophète
  DIZOLELE-MPUNGU WAFIDUSWA Isaac avec date, lieu, circonstance, texte prêché, thèmes et interprétation :
  rapports « visite son Éminence » 2005-2007 (texte récupéré, archives DIPARVIE), tournée au Bas-Congo 2012
  (`src/content/tournee-bas-congo-2012.ts`) et résumés de `/predications` (marqués « résumé »).
- Les passages polémiques envers d'autres confessions sont écartés. Les références lues par le Prophète (Segond)
  sont converties vers la numérotation de la Bible du Rabbinat quand elle diffère (Joël 3, Malachie 3, Michée 5, Deutéronome 29).
- Page « Comment prêcher » : 5 objectifs, citations sourcées (hors livre Le KCCisme, protégé par code), et un plan « à la manière du Prophète »
  présenté comme une aide.

## Outils du prédicateur (onglet « Prêcher »)

- **Mon carnet** : préparer sa prédication selon le plan (salutation « Na kombo na Nkolo Yawe... kimia ! », lecture, prière, histoire du verset, lien avec notre époque, interpellation, prière finale). Gardé sur le téléphone.
- **Plans prêts** (`plans.js`) : deuil, mariage, jeunes, néophytes, action de grâces, avec les prédications du Prophète sur le même sujet.
- **L'histoire du livre** (`histoire.js`) : qui, quand, à qui, pourquoi, pour les 39 livres (incertitudes signalées).
- **Versets liés** (`liens.js`) : renvois entre passages du Tanakh (liens publics de l'export Sefaria).
- **Mode chaire** : grand texte réglable, écran toujours allumé, chronomètre.
- **Avant de monter** : liste à vérifier (dans `plans.js`, `window.CHECK`).
