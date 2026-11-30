#!/usr/bin/env node
/*
 * Fabrique les données de la régie (onglet « Culte ») à partir du site et de la Bible :
 *   renderer/data/cantiques.js  ← src/content/cantiques.ts (recueils lingala et kikongo)
 *   renderer/data/paroles.js    ← src/content/paroles-prophete.ts (Paroles du Prophète)
 *   renderer/data/bible.js      ← Bible Augustin Crampon 1923 (domaine public), fichier JSON
 *                                 de scrollmapper/bible_databases (passer son chemin en argument)
 * Usage : node tools/donnees.cjs [chemin/FreCrampon.json]
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const OUT = path.join(__dirname, '..', 'renderer', 'data');
fs.mkdirSync(OUT, { recursive: true });

// cantiques : le tableau JSON qui suit « export const hymns: Hymn[] = »
const c = fs.readFileSync(path.join(ROOT, 'src/content/cantiques.ts'), 'utf8');
const a = c.indexOf('[', c.indexOf('=', c.indexOf('export const hymns')));
const hymns = JSON.parse(c.slice(a, c.indexOf('\n];', a) + 2));
fs.writeFileSync(path.join(OUT, 'cantiques.js'), '/* Fabriqué par tools/donnees.cjs depuis src/content/cantiques.ts : ne pas modifier à la main. */\nconst CANTIQUES = ' + JSON.stringify(hymns.map((h) => [h.n, h.lang === 'Kikongo' ? 'K' : 'L', h.title, h.lines])) + ';\n');

// paroles du Prophète
const p = fs.readFileSync(path.join(ROOT, 'src/content/paroles-prophete.ts'), 'utf8');
const words = [...p.matchAll(/\{ n: (\d+), kind: '(\w+)', text: "((?:[^"\\]|\\.)*)", source: "((?:[^"\\]|\\.)*)"/g)].map((m) => [Number(m[1]), JSON.parse('"' + m[3] + '"'), JSON.parse('"' + m[4] + '"')]);
fs.writeFileSync(path.join(OUT, 'paroles.js'), '/* Fabriqué par tools/donnees.cjs depuis src/content/paroles-prophete.ts : ne pas modifier à la main. */\nconst PAROLES = ' + JSON.stringify(words) + ';\n');

// Bible (facultatif : seulement si le fichier JSON est donné)
const src = process.argv[2];
if (src) {
  const NOMS = [['Genèse', 'Gn Gen'], ['Exode', 'Ex'], ['Lévitique', 'Lv Lev'], ['Nombres', 'Nb Nomb'], ['Deutéronome', 'Dt Deut'], ['Josué', 'Jos'], ['Juges', 'Jg Jug'], ['Ruth', 'Rt Ru'], ['1 Samuel', '1S 1Sam'], ['2 Samuel', '2S 2Sam'], ['1 Rois', '1R 1Rois'], ['2 Rois', '2R 2Rois'], ['1 Chroniques', '1Ch 1Chr'], ['2 Chroniques', '2Ch 2Chr'], ['Esdras', 'Esd'], ['Néhémie', 'Ne Neh'], ['Tobie', 'Tb Tob'], ['Judith', 'Jdt'], ['Esther', 'Est'], ['1 Maccabées', '1M 1Mac'], ['2 Maccabées', '2M 2Mac'], ['Job', 'Jb'], ['Psaumes', 'Ps Psaume'], ['Proverbes', 'Pr Prov'], ['Ecclésiaste', 'Ec Qo Eccl Qohelet'], ['Cantique des cantiques', 'Ct Cant Cantique'], ['Sagesse', 'Sg Sag'], ['Siracide', 'Si Sir Ecclésiastique'], ['Ésaïe', 'Es Is Esa Isaïe Isaie Esaie'], ['Jérémie', 'Jr Jer'], ['Lamentations', 'Lm Lam'], ['Baruch', 'Ba Bar'], ['Ézéchiel', 'Ez Ezek Ezechiel'], ['Daniel', 'Dn Dan'], ['Osée', 'Os'], ['Joël', 'Jl Joel'], ['Amos', 'Am'], ['Abdias', 'Ab Abd'], ['Jonas', 'Jon'], ['Michée', 'Mi Mich'], ['Nahum', 'Na Nah'], ['Habacuc', 'Ha Hab'], ['Sophonie', 'So Soph'], ['Aggée', 'Ag Agg'], ['Zacharie', 'Za Zach'], ['Malachie', 'Ml Mal'], ['Matthieu', 'Mt Matt'], ['Marc', 'Mc Mr'], ['Luc', 'Lc Lu'], ['Jean', 'Jn'], ['Actes', 'Ac Act'], ['Romains', 'Rm Ro Rom'], ['1 Corinthiens', '1Co 1Cor'], ['2 Corinthiens', '2Co 2Cor'], ['Galates', 'Ga Gal'], ['Éphésiens', 'Ep Eph'], ['Philippiens', 'Ph Phil'], ['Colossiens', 'Col'], ['1 Thessaloniciens', '1Th 1Thes'], ['2 Thessaloniciens', '2Th 2Thes'], ['1 Timothée', '1Tm 1Tim'], ['2 Timothée', '2Tm 2Tim'], ['Tite', 'Tt Tit'], ['Philémon', 'Phm Phil'], ['Hébreux', 'He Heb'], ['Jacques', 'Jc Jac'], ['1 Pierre', '1P 1Pi'], ['2 Pierre', '2P 2Pi'], ['1 Jean', '1Jn'], ['2 Jean', '2Jn'], ['3 Jean', '3Jn'], ['Jude', 'Jud'], ['Apocalypse', 'Ap Apoc']];
  const d = JSON.parse(fs.readFileSync(src, 'utf8'));
  if (d.books.length !== NOMS.length) throw new Error('livres : ' + d.books.length);
  const books = d.books.map((b, i) => [NOMS[i][0], NOMS[i][1], b.chapters.map((ch) => ch.verses.map((v) => String(v.text).trim()))]);
  fs.writeFileSync(path.join(OUT, 'bible.js'), '/* Bible Augustin Crampon 1923 (domaine public), d\'après scrollmapper/bible_databases. Fabriqué par tools/donnees.cjs. */\nconst BIBLE = ' + JSON.stringify(books) + ';\n');
}
console.log('cantiques', hymns.length, '· paroles', words.length, src ? '· bible ok' : '');
