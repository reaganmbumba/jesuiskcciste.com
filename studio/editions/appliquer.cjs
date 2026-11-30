#!/usr/bin/env node
/*
 * Transforme le studio « Je suis KCCiste » en une autre édition (ex. : paroisse KCC de Pika Pende).
 * Usage (sur la machine de construction seulement, jamais pour commiter le résultat) :
 *   node studio/editions/appliquer.cjs pika-pende
 * Les fichiers du dossier studio/ sont modifiés SUR PLACE : la version Je suis KCCiste
 * reste celle du dépôt, l'édition n'existe que dans le dossier de construction.
 * Chaque remplacement doit être trouvé au moins une fois : si le code du studio change,
 * la construction s'arrête au lieu de produire une édition à moitié renommée.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const nom = process.argv[2];
const STUDIO = path.join(__dirname, '..');
const dir = path.join(__dirname, nom || '');
if (!nom || !fs.existsSync(path.join(dir, 'edition.json'))) {
  console.error('Édition inconnue : ' + nom + '. Éditions : ' + fs.readdirSync(__dirname).filter((d) => fs.existsSync(path.join(__dirname, d, 'edition.json'))).join(', '));
  process.exit(1);
}
const ed = JSON.parse(fs.readFileSync(path.join(dir, 'edition.json'), 'utf8'));
const erreurs = [];

// 1) textes
for (const r of ed.remplacements) {
  for (const f of r.fichiers) {
    const p = path.join(STUDIO, f);
    const txt = fs.readFileSync(p, 'utf8');
    const n = txt.split(r.de).length - 1;
    if (!n) { erreurs.push(`« ${r.de} » introuvable dans ${f}`); continue; }
    fs.writeFileSync(p, txt.split(r.de).join(r.vers));
    console.log(`  ${f} : ${n} × « ${r.de.slice(0, 50)} »`);
  }
}

// 2) package.json de la régie (clés « a.b.c »)
const pkgPath = path.join(STUDIO, 'desktop', 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
for (const [k, v] of Object.entries(ed.package || {})) {
  const parts = k.split('.'); let o = pkg;
  for (const p of parts.slice(0, -1)) { if (!o[p]) { erreurs.push('package.json : ' + k + ' introuvable'); o = null; break; } o = o[p]; }
  if (o) o[parts.at(-1)] = v;
}
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');

// 3) images (icônes)
for (const [cible, src] of Object.entries(ed.images || {})) {
  const p = path.join(STUDIO, cible);
  if (!fs.existsSync(p)) { erreurs.push('image cible introuvable : ' + cible); continue; }
  fs.copyFileSync(path.join(dir, src), p);
}

if (erreurs.length) { console.error('\nÉdition ' + nom + ' : ÉCHEC\n- ' + erreurs.join('\n- ')); process.exit(1); }
console.log(`\nÉdition « ${ed.nom} » appliquée.`);
