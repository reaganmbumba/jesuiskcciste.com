// Copie le texte des versets utilisés par /versets depuis la Bible du Rabbinat
// de l'application Tanakh, et l'histoire de chaque livre.
// Usage : node --experimental-strip-types scripts/build-versets-textes.mjs <histoire.js>
// (histoire.js = histoire des 39 livres de l'application Tanakh, tanakh/android/.../www/histoire.js)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = fileURLToPath(new URL('..', import.meta.url));
const load = (file) => { const ctx = { window: {} }; vm.runInNewContext(readFileSync(file, 'utf8'), ctx); return ctx.window; };
const { BIBLE } = load(root + 'tanakh/android/app/src/main/assets/www/bible.js');
const histoirePath = process.argv[2];
const HISTOIRE = histoirePath ? load(histoirePath).HISTOIRE : null;
const { allRefs, parseRef } = await import(root + 'src/content/versets-themes.ts');

// Petites fautes de saisie du texte source (le sens n'est pas touché).
const FIXES = [[/[\u0590-\u05FF]/g, ''], [/\blsaac\b/g, 'Isaac'], [/adorateurs dé /g, 'adorateurs de '], [/I’Éternel/g, 'l’Éternel'], [/tu-es /g, 'tu es '], [/ {2,}/g, ' ']];
const clean = (t) => FIXES.reduce((s, [a, b]) => s.replace(a, b), t).trim();

const books = Object.fromEntries(BIBLE.books.map((b) => [b.id, b]));
const verses = {};
let errors = 0;
for (const ref of allRefs()) {
  const p = parseRef(ref);
  const book = books[p.book];
  const ch = book?.chapters[p.chapter - 1];
  if (!ch) { console.error('Introuvable :', ref); errors++; continue; }
  const out = [];
  for (let v = p.v1; v <= p.v2; v++) {
    if (!ch[v - 1]) { console.error('Verset manquant :', ref, v); errors++; continue; }
    out.push([v, clean(ch[v - 1])]);
  }
  verses[ref] = out;
}
const data = {
  source: 'Bible du Rabbinat (Zadoc Kahn), texte de l’application Tanakh',
  books: Object.fromEntries(BIBLE.books.map((b) => [b.id, { name: b.name, section: b.section }])),
  livres: HISTOIRE ? Object.fromEntries(Object.entries(HISTOIRE).map(([k, h]) => [k, { qui: h.qui, quand: h.quand, aQui: h.aQui, pourquoi: h.pourquoi }])) : undefined,
  verses,
};
writeFileSync(root + 'src/content/versets-textes.json', JSON.stringify(data));
console.log(Object.keys(verses).length, 'passages', errors, 'erreurs');
if (errors) process.exit(1);
